const ApiError = require("../utils/ApiError");

/**
 * Validates request body, query, and/or route params using Zod schemas.
 * Note for Express 5: req.query is a read-only getter, so validated query values
 * are saved to res.locals.validatedQuery instead of mutating req.query.
 */
function validateRequest(schemas = {}) {
  return (req, res, next) => {
    const validationErrors = [];

    if (schemas.body) {
      const parsedBody = schemas.body.safeParse(req.body ?? {});
      if (!parsedBody.success) {
        validationErrors.push(
          ...parsedBody.error.issues.map((issue) => ({
            location: "body",
            field: issue.path.join(".") || "body",
            message: issue.message,
          }))
        );
      } else {
        req.body = parsedBody.data;
      }
    }

    if (schemas.query) {
      const parsedQuery = schemas.query.safeParse(req.query ?? {});
      if (!parsedQuery.success) {
        validationErrors.push(
          ...parsedQuery.error.issues.map((issue) => ({
            location: "query",
            field: issue.path.join(".") || "query",
            message: issue.message,
          }))
        );
      } else {
        res.locals.validatedQuery = parsedQuery.data;
      }
    }

    if (schemas.params) {
      const parsedParams = schemas.params.safeParse(req.params ?? {});
      if (!parsedParams.success) {
        validationErrors.push(
          ...parsedParams.error.issues.map((issue) => ({
            location: "params",
            field: issue.path.join(".") || "params",
            message: issue.message,
          }))
        );
      } else {
        res.locals.validatedParams = parsedParams.data;
      }
    }

    if (validationErrors.length > 0) {
      return next(new ApiError(400, "Validation failed", validationErrors));
    }

    return next();
  };
}

module.exports = validateRequest;
