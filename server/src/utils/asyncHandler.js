/**
 * Wraps async route handlers/controllers and forwards any rejected promise
 * to Express error-handling middleware via next(err).
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
