/**
 * Centralized Express error handler.
 * Converts thrown errors and Mongoose/MongoDB errors into a clean, consistent JSON format
 * without exposing stack traces or credentials in production.
 */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let details = err.details || null;

  // Mongoose invalid ObjectId (e.g. /batches/invalid-id)
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid value for field '${err.path}'`;
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Database validation failed";
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB duplicate unique index error (e.g. duplicate shed name or batchCode)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || "field";
    message = `A record with this ${duplicateField} already exists`;
  }

  // Malformed JSON request body
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload in request body";
  }

  if (process.env.NODE_ENV !== "test" && statusCode >= 500) {
    console.error("[Server Error]", err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(process.env.NODE_ENV === "development" && statusCode >= 500
      ? { stack: err.stack }
      : {}),
  });
}

module.exports = errorHandler;
