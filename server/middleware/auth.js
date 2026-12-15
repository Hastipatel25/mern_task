const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { createHttpError } = require('../utils/httpError');

/**
 * Verify JWT token from Authorization header and attach req.user.
 */
async function protect(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw createHttpError(401, 'Authentication required. Please log in.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw createHttpError(401, 'Authentication token is missing.');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw createHttpError(500, 'JWT_SECRET is not configured on the server');
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id);
    if (!user) {
      throw createHttpError(401, 'User account no longer exists.');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(createHttpError(401, 'Session expired or invalid token. Please log in again.'));
    }
    return next(err);
  }
}

/**
 * Restrict access to specific user roles.
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(createHttpError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(createHttpError(403, 'Access denied. Insufficient permissions.'));
    }
    return next();
  };
}

module.exports = {
  protect,
  authorize,
};
