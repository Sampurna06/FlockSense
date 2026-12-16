const ApiError = require("../utils/ApiError");

/**
 * Catches requests to undefined API routes and forwards a clean 404 ApiError.
 */
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
