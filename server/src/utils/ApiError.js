/**
 * Custom error class for predictable HTTP API errors.
 * Controllers and services throw ApiError(statusCode, message, details)
 * so the global error handler can format every error consistently.
 */
class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
