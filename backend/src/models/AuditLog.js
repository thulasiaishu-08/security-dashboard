const mongoose = require('mongoose');

// Fields deliberately typed as free-form strings (not enums) rather than a fixed whitelist
// for role/action/resourceType/region/severity/status: the spec doesn't give an exhaustive
// value set, and rejecting valid uploaded rows because a new action/region shows up would be
// worse than allowing it through and letting the UI facets pick up whatever exists in the data.
const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    action: { type: String, required: true, trim: true },
    resource: { type: String, required: true, trim: true },
    resourceType: { type: String, required: true, trim: true },
    ipAddress: { type: String, required: true, trim: true },
    region: { type: String, required: true, trim: true },
    severity: { type: String, required: true, trim: true },
    status: { type: String, required: true, trim: true },
    timestamp: { type: Date, required: true },
  },
  {
    timestamps: { createdAt: 'ingestedAt', updatedAt: false },
    versionKey: false,
  }
);

// One index per field that's independently filterable/sortable, since the query builder
// combines an arbitrary subset of these per request (see utils/queryBuilder.js).
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ actor: 1 });
auditLogSchema.index({ role: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ resourceType: 1 });
auditLogSchema.index({ ipAddress: 1 });
auditLogSchema.index({ region: 1 });
auditLogSchema.index({ severity: 1 });
auditLogSchema.index({ status: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
