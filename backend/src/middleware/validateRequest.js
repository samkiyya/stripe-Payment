const { ValidationError } = require('../utils/errors');

/**
 * Validates request payloads against the provided Joi schema.
 * Adds the sanitized payload to req.validatedBody for downstream consumers.
 * @param {import('joi').Schema} schema
 */
const validatePayload = (schema, sourceKey, targetKey) => (req, _res, next) => {
  const { value, error } = schema.validate(req[sourceKey], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const details = error.details.map((detail) => detail.message);
    next(new ValidationError('Invalid request payload.', details));
    return;
  }

  req[targetKey] = value;
  next();
};

const validateRequest = (schema) => validatePayload(schema, 'body', 'validatedBody');
const validateParams = (schema) => validatePayload(schema, 'params', 'validatedParams');
const validateQuery = (schema) => validatePayload(schema, 'query', 'validatedQuery');

module.exports = { validateRequest, validateParams, validateQuery };
