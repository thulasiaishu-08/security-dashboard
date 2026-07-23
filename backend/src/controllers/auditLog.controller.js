const AuditLog = require('../models/AuditLog');
const { logRecordSchema, FILTERABLE_FIELDS } = require('../validators/auditLog.validators');
const { buildFilter, buildSort } = require('../utils/queryBuilder');

// Bulk upload: validates each record independently and inserts the valid ones with
// insertMany({ ordered: false }) so one bad row (e.g. a malformed timestamp) doesn't abort
// the other 9,999 — the response reports both what succeeded and what was rejected, by index,
// so the caller can see exactly what to fix without re-uploading the whole file.
async function bulkUpload(req, res) {
  const rawLogs = req.body.logs;

  const validRecords = [];
  const errors = [];

  rawLogs.forEach((record, index) => {
    const result = logRecordSchema.safeParse(record);
    if (result.success) {
      validRecords.push({ ...result.data, timestamp: new Date(result.data.timestamp) });
    } else {
      errors.push({ index, message: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
    }
  });

  let insertedCount = 0;
  if (validRecords.length > 0) {
    const inserted = await AuditLog.insertMany(validRecords, { ordered: false });
    insertedCount = inserted.length;
  }

  res.status(201).json({
    receivedCount: rawLogs.length,
    insertedCount,
    failedCount: errors.length,
    errors: errors.slice(0, 100), // cap the echoed error list; failedCount still reflects the true total
  });
}

// List endpoint: every bit of filtering, free-text search, sorting, and pagination happens
// in the Mongo query itself (buildFilter/buildSort + skip/limit) — the server never loads
// more than one page of documents into memory to satisfy these operations.
async function listLogs(req, res) {
  const { page, limit, sortBy, sortOrder } = req.query;
  const filter = buildFilter(req.query);
  const sort = buildSort(sortBy, sortOrder);
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    AuditLog.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

async function getLogById(req, res) {
  const log = await AuditLog.findById(req.params.id).lean();
  if (!log) {
    return res.status(404).json({ message: 'Log not found' });
  }
  res.json(log);
}

// Powers the filter dropdowns in the UI with the distinct values that actually exist in the
// data, instead of a hardcoded list that would drift from reality as new logs are uploaded.
async function getFilterFacets(_req, res) {
  const facetFields = FILTERABLE_FIELDS;
  const results = await Promise.all(facetFields.map((field) => AuditLog.distinct(field)));
  const facets = {};
  facetFields.forEach((field, i) => {
    facets[field] = results[i].sort();
  });
  res.json(facets);
}

module.exports = { bulkUpload, listLogs, getLogById, getFilterFacets };
