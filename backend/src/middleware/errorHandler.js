function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Centralized so route handlers can stay async and simply throw/reject — Express 4 doesn't
// auto-catch async errors, so routes are wrapped with asyncHandler (see routes file) which
// funnels any thrown error here instead of every handler needing its own try/catch.
function errorHandler(err, req, res, _next) {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ message: err.message || 'Internal server error' });
}

module.exports = { notFoundHandler, errorHandler };
