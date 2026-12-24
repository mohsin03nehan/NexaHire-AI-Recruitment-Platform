const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const publicUser = require('../utils/publicUser');
const { setAuthCookie, clearAuthCookie } = require('../utils/token');
const { validateRegister, validateLogin } = require('../validators/authValidators');

const BCRYPT_COST = 12;

async function register(req, res, next) {
  try {
    const { name, email, password, role } = validateRegister(req.body);
    const existing = await User.findOne({ email });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists. Sign in instead');
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    let user;
    try {
      user = await User.create({ name, email, passwordHash, role });
    } catch (err) {
      if (err.code === 11000) {
        throw new ApiError(409, 'An account with this email already exists. Sign in instead');
      }
      throw err;
    }
    setAuthCookie(res, user);
    return res.status(201).json({ success: true, user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = validateLogin(req.body);
    const user = await User.findOne({ email }).select('+passwordHash');
    // Generic message either way: never reveal whether the email exists.
    const invalid = new ApiError(401, 'Invalid email or password');
    if (!user || user.isActive === false || !user.passwordHash) throw invalid;
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) throw invalid;
    setAuthCookie(res, user);
    return res.json({ success: true, user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
}

function logout(req, res) {
  clearAuthCookie(res);
  return res.json({ success: true, message: 'Signed out' });
}

function me(req, res) {
  return res.json({ success: true, user: publicUser(req.user) });
}

module.exports = { register, login, logout, me };
