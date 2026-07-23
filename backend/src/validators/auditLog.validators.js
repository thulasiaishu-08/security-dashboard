const { z } = require('zod');

const FILTERABLE_FIELDS = [
  'actor',
  'role',
  'action',
  'resourceType',
  'ipAddress',
  'region',
  'severity',
  'status',
];

const SORTABLE_FIELDS = [...FILTERABLE_FIELDS, 'resource', 'timestamp'];

// A single record as it arrives from the client. Individual-record failures during bulk
// insert are reported back by index rather than rejecting the whole batch (see controller).
const logRecordSchema = z.object({
  actor: z.string().min(1),
  role: z.string().min(1),
  action: z.string().min(1),
  resource: z.string().min(1),
  resourceType: z.string().min(1),
  ipAddress: z.string().min(1),
  region: z.string().min(1),
  severity: z.string().min(1),
  status: z.string().min(1),
  timestamp: z.string().or(z.date()).refine((v) => !isNaN(new Date(v).getTime()), {
    message: 'timestamp must be a valid date',
  }),
});

const bulkUploadSchema = z.object({
  logs: z.array(z.unknown()).min(1).max(10000),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(25),
  sortBy: z.enum(SORTABLE_FIELDS).default('timestamp'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().trim().min(1).optional(),
  actor: z.string().trim().min(1).optional(),
  role: z.string().trim().min(1).optional(),
  action: z.string().trim().min(1).optional(),
  resourceType: z.string().trim().min(1).optional(),
  ipAddress: z.string().trim().min(1).optional(),
  region: z.string().trim().min(1).optional(),
  severity: z.string().trim().min(1).optional(),
  status: z.string().trim().min(1).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

module.exports = {
  FILTERABLE_FIELDS,
  SORTABLE_FIELDS,
  logRecordSchema,
  bulkUploadSchema,
  listQuerySchema,
};
