const ApiError = require('../utils/apiError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function validateRegister(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';
  const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';

  if (role === 'admin') {
    throw new ApiError(403, 'Admin accounts cannot be registered publicly');
  }
  if (!['student', 'recruiter'].includes(role)) {
    throw new ApiError(400, 'Choose an account type: student or recruiter');
  }
  if (name.length < 2 || name.length > 100) {
    throw new ApiError(400, 'Enter your full name (2-100 characters)');
  }
  if (!EMAIL_RE.test(email)) {
    throw new ApiError(400, 'Enter a valid email address');
  }
  if (password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }
  if (password.length > 128) {
    throw new ApiError(400, 'Password must be at most 128 characters');
  }
  return { name, email, password, role };
}

function validateLogin(body = {}) {
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!EMAIL_RE.test(email) || !password) {
    throw new ApiError(400, 'Enter your email and password');
  }
  return { email, password };
}

module.exports = { validateRegister, validateLogin, normalizeEmail };
