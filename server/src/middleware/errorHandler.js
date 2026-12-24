function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Route not found' });
}

// Central error handler: never leak stack traces or internal details to clients.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('[error]', err.message);
  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: Object.values(err.errors).map((e) => e.message) });
  }
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: 'Duplicate record: this resource already exists' });
  }
  const status = err.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? 'Internal server error' : err.message,
  });
}

module.exports = { notFound, errorHandler };
