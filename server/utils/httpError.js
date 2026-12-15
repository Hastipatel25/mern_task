const mongoose = require('mongoose');

/**
 * Create an Error with an HTTP status code attached.
 */
function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Validate a MongoDB ObjectId parameter before querying.
 */
function assertValidObjectId(id, label = 'ID') {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, `Invalid ${label} format`);
  }
}

/**
 * Escape special regex characters so user search strings match literally.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  createHttpError,
  assertValidObjectId,
  escapeRegex,
};
