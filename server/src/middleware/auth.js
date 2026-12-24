const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { COOKIE_NAME } = require('../utils/token');

// Requires a valid JWT cookie and an active user. Attaches req.user.
async function protect(req, res, next) {
  try {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (!token || !process.env.JWT_SECRET) {
      throw new ApiError(401, 'Sign in to continue');
    }
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      throw new ApiError(401, 'Your session has expired. Sign in again');
    }
    const user = await User.findById(decoded.sub);
    if (!user || user.isActive === false) {
      throw new ApiError(401, 'Sign in to continue');
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

// Role-based access control: requireRole('admin') etc. Use after protect.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, 'Sign in to continue'));
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have access to this area'));
    }
    return next();
  };
}

module.exports = { protect, requireRole };
