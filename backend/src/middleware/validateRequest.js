const { ValidationError } = require('../utils/errors');

/**
 * Validates request payloads against the provided Joi schema.
 * Adds the sanitized payload to req.validatedBody for downstream consumers.
 * @param {import('joi').Schema} schema
 */
const validateRequest = (schema) => (req, _res, next) => {
  const { value, error } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const details = error.details.map((detail) => detail.message);
    next(new ValidationError('Invalid request payload.', details));
    return;
  }

  req.validatedBody = value;
  next();
};

module.exports = { validateRequest };
