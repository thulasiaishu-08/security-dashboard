const express = require('express');
const cors = require('cors');
const auditLogRoutes = require('./routes/auditLog.routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
  // 10,000 log records in one request can run a few MB of JSON; the default 100kb body
  // limit would reject that outright, so it's raised generously for this endpoint's sake.
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/audit-logs', auditLogRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
