const { FILTERABLE_FIELDS } = require('../validators/auditLog.validators');

// Escapes user input before dropping it into a RegExp so search/filter text can't be used
// to inject regex metacharacters (ReDoS or unintended matches).
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Fields the free-text search matches against. Implemented as a case-insensitive regex OR
// across a handful of high-signal columns rather than a Mongo $text index: $text requires a
// single fixed text index and awkward score-based sorting, which doesn't play well with the
// arbitrary user-chosen sortBy/sortOrder this API supports. Regex is fine at this data's scale
// (indexes exist on the equality-filter fields, not the regex-searched ones); a production system
// with far larger volumes would move this to Atlas Search / Elasticsearch instead.
const SEARCH_FIELDS = ['actor', 'action', 'resource', 'ipAddress'];

function buildFilter(query) {
  const filter = {};

  for (const field of FILTERABLE_FIELDS) {
    const value = query[field];
    if (value) {
      filter[field] = new RegExp(`^${escapeRegex(value)}$`, 'i');
    }
  }

  if (query.from || query.to) {
    filter.timestamp = {};
    if (query.from) filter.timestamp.$gte = new Date(query.from);
    if (query.to) filter.timestamp.$lte = new Date(query.to);
  }

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = SEARCH_FIELDS.map((field) => ({ [field]: pattern }));
  }

  return filter;
}

function buildSort(sortBy, sortOrder) {
  return { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
}

module.exports = { buildFilter, buildSort, escapeRegex };
