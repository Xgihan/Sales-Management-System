const ApiError = require('../utils/ApiError');

/**
 * Validate request body/query/params using a Zod schema.
 * @param {Object} schema - Zod schema object with optional body, query, params keys,
 *                          or a single schema applied to req.body.
 */
const validate = (schema) => {
  return (req, _res, next) => {
    try {
      // If the schema has body/query/params keys, validate each separately
      if (schema.body || schema.query || schema.params) {
        if (schema.body) {
          req.body = schema.body.parse(req.body);
        }
        if (schema.query) {
          req.query = schema.query.parse(req.query);
        }
        if (schema.params) {
          req.params = schema.params.parse(req.params);
        }
      } else {
        // Single schema applied to request body
        req.body = schema.parse(req.body);
      }
      next();
    } catch (error) {
      if (error.name === 'ZodError') {
        const errors = error.errors.map((e) => {
          const path = e.path.join('.');
          return path ? `${path}: ${e.message}` : e.message;
        });
        return next(new ApiError(400, 'Validation error', errors));
      }
      next(error);
    }
  };
};

module.exports = validate;
