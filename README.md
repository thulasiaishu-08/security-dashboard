# Security Audit Log Dashboard

A dashboard for security engineers to bulk-upload, browse, filter, search, sort, and
investigate system audit logs.

**Stack:** React (Vite) · Node.js + Express · MongoDB (Mongoose)

## Live app

- **Dashboard:** https://security-dashboard-wheat.vercel.app
- **API:** https://security-dashboard-api-m752.onrender.com/api (e.g. `/api/health`, `/api/audit-logs`)

Frontend is deployed on Vercel; backend is deployed on Render (free tier) against a MongoDB
Atlas cluster, pre-loaded with 10,000 sample audit log records. Note: the Render free tier
spins the API down after ~15 minutes of inactivity, so the first request after a while can
take 30-50s to respond while it wakes back up — subsequent requests are fast.

## 1. Overview

- `POST /api/audit-logs/bulk` accepts up to 10,000 log records in a single request and stores
  them, reporting per-record validation failures without aborting the whole batch.
- The dashboard lists logs in a paginated table with server-side filtering, free-text search,
  and sortable columns.
- **Filtering, searching, sorting, and pagination are all performed server-side** — the
  frontend never fetches more than one page of rows or does any of that work client-side.

## 2. Project layout

```
security-dashboard/
├── backend/           Express API + Mongoose models
│   ├── src/
│   │   ├── config/        Mongo connection
│   │   ├── models/         AuditLog schema
│   │   ├── validators/     zod schemas (request body/query validation)
│   │   ├── utils/           query builder (filter/sort), async handler
│   │   ├── controllers/    route handlers
│   │   ├── middleware/     validation + centralized error handling
│   │   └── routes/
│   ├── scripts/generateSampleLogs.js   generates a sample N-record JSON file for testing
│   └── tests/              Jest + Supertest + mongodb-memory-server
├── frontend/           Vite + React dashboard (plain JS, no TypeScript)
│   └── src/
│       ├── api/client.js       fetch wrapper for the backend
│       ├── components/         UploadPanel, FiltersBar, LogsTable, Pagination, LogDetailModal
│       └── hooks/useDebouncedValue.js
└── docker-compose.yml   mongo + backend + frontend, for a one-command local stack
```

## 3. Setup — local development

Requires Node.js 20+ and a local MongoDB instance.

### Start MongoDB

Easiest via Docker:
```bash
docker run -d --name security-dashboard-mongo -p 27017:27017 mongo:7
```
Or install MongoDB Community Edition locally and start `mongod`.

### Backend

```bash
cd backend
cp .env.example .env       # defaults already point at mongodb://127.0.0.1:27017/security_dashboard
npm install
npm run dev                # starts on http://localhost:4000
```

Generate sample data and upload it to try the app out:
```bash
npm run seed                 # writes scripts/sample-logs.json (10,000 records by default)
curl -X POST http://localhost:4000/api/audit-logs/bulk \
  -H "Content-Type: application/json" \
  -d @scripts/sample-logs.json
```

Run backend tests (spins up an in-memory MongoDB, no external DB needed):
```bash
npm test
```

### Frontend

```bash
cd frontend
cp .env.example .env       # points VITE_API_BASE_URL at the local backend
npm install
npm run dev                # http://localhost:5173
```

### Or: everything via Docker Compose

```bash
docker compose up --build
```
Frontend on `http://localhost:5173`, API on `http://localhost:4000`.

## 4. API reference

| Method | Path                        | Purpose                                              |
|--------|-----------------------------|-------------------------------------------------------|
| POST   | `/api/audit-logs/bulk`      | Body `{ "logs": [ ... up to 10000 ] }`. Validates each record independently; returns `{ receivedCount, insertedCount, failedCount, errors }`. |
| GET    | `/api/audit-logs`           | List with filtering/search/sort/pagination — see query params below. |
| GET    | `/api/audit-logs/:id`       | Single record by id. |
| GET    | `/api/audit-logs/facets`    | Distinct values per filterable field, to populate the UI's filter dropdowns. |

**`GET /api/audit-logs` query params:**

- `page`, `limit` — pagination (limit capped at 200).
- `sortBy` — one of `actor, role, action, resource, resourceType, ipAddress, region, severity, status, timestamp` (default `timestamp`).
- `sortOrder` — `asc` | `desc` (default `desc`).
- `search` — free-text match across `actor`, `action`, `resource`, `ipAddress`.
- `actor, role, action, resourceType, ipAddress, region, severity, status` — exact-match filters (case-insensitive).
- `from`, `to` — ISO date bounds on `timestamp`.

## 5. Technical decisions

- **Bulk upload validates per-record, not per-request.** Records are checked with a zod
  schema individually; valid ones are inserted with `insertMany({ ordered: false })` and
  invalid ones are reported back by array index. A single malformed row (e.g. an unparseable
  timestamp) out of 10,000 no longer aborts the entire upload — the alternative (reject-all-or-
  accept-all) makes large uploads fragile in practice.
- **Role/action/resourceType/region/severity/status are free-form strings, not enums.** The
  spec doesn't give an exhaustive value set for these, and a hardcoded enum would silently
  reject valid but previously-unseen values (a new region, a new action type) on ingest. The
  UI's filter dropdowns are instead populated from `GET /audit-logs/facets`, which returns the
  distinct values that actually exist in the data — so filters never drift from reality.
- **Free-text search uses a case-insensitive regex `$or` across a few fields, not a Mongo
  `$text` index.** `$text` requires a single collection-wide text index and forces sorting by
  relevance score, which conflicts with this API's arbitrary user-chosen `sortBy`/`sortOrder`.
  Regex is adequate at this dataset's scale; a system needing to search far larger volumes
  would move this to Atlas Search or Elasticsearch instead.
- **Per-field indexes, not a single compound index.** Because the query builder combines an
  arbitrary subset of filters per request (any mix of role/action/severity/etc.), a single
  fixed-order compound index would only help a subset of query shapes. Individual indexes on
  each filterable/sortable field let Mongo's planner pick the most selective one per query.
- **Body size limit raised to 25 MB.** Express's default 100 KB JSON body limit would reject a
  10,000-record payload outright; 25 MB leaves comfortable headroom over the ~1-3 MB a batch
  that size typically serializes to.
- **No auth/authorization layer.** The spec's `role` field describes the *actor in the log
  entry*, not the dashboard's own user accounts, and no auth requirement was specified. A real
  deployment would put an auth layer (e.g. JWT + role-based access) in front of this API before
  going further than an internal/demo tool.
- **Frontend is plain JavaScript, not TypeScript.** The task's stack list doesn't call for TS;
  keeping it plain JS kept the surface area smaller for review. The API's request/response
  shapes are still validated server-side via the zod schemas, so the contract is enforced at
  the boundary either way.
- **Search/filter inputs are debounced (350ms) client-side; everything else about filtering
  stays server-side.** This is the one deliberate piece of client-side timing logic — it exists
  to avoid firing a request per keystroke, not to do any of the actual filtering.
- **`insertMany` errors and per-record zod errors are surfaced by index, capped at 100 in the
  response.** For a 10,000-record upload with many failures, echoing every single error back
  would bloat the response; `failedCount` still reflects the true total even when `errors` is
  truncated.

## 6. Deployment

Deployed as described in [Live app](#live-app) above:

1. **Database:** MongoDB Atlas cluster (`security_dashboard` database).
2. **Backend:** `backend/` deployed to Render as a Node web service (root dir `backend`,
   build `npm install`, start `npm start`), with env vars `MONGODB_URI` (Atlas connection
   string) and `CORS_ORIGIN` locked to the deployed frontend's exact origin.
3. **Frontend:** `frontend/` deployed to Vercel, built with `VITE_API_BASE_URL` set at build
   time (Vite inlines `import.meta.env.*` values into the bundle at build, so this can't be
   changed post-build without a rebuild) to the Render backend's `/api` path.

To redeploy elsewhere (Railway, Fly.io, Netlify, etc.), both services still have their
`Dockerfile`s and the same env var contract — swap the host, keep the env vars.

## 7. Sample data

`backend/scripts/generateSampleLogs.js` generates realistic sample records matching the
schema (`actor`, `role`, `action`, `resource`, `resourceType`, `ipAddress`, `region`,
`severity`, `status`, `timestamp`). Run `npm run seed` in `backend/` to produce
`scripts/sample-logs.json`, which can be fed to `POST /audit-logs/bulk` directly or uploaded
through the dashboard's upload button.
