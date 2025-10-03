const Joi = require('joi');

const paymentItemSchema = Joi.object({
  id: Joi.string().trim().max(64).required(),
  quantity: Joi.number().integer().min(1).default(1),
});

const metadataSchema = Joi.object()
  .pattern(/^[\w .:-]+$/i, Joi.alternatives(Joi.string().max(500), Joi.number().precision(2)))
  .max(20)
  .default({});

const createPaymentIntentSchema = Joi.object({
  items: Joi.array().items(paymentItemSchema).min(1).required(),
  customerEmail: Joi.string().email({ tlds: { allow: false } }).optional(),
  metadata: metadataSchema.optional(),
});

const confirmPaymentIntentSchema = Joi.object({
  paymentIntentId: Joi.string().pattern(/^pi_[^\s]+$/).required(),
});

module.exports = {
  createPaymentIntentSchema,
  confirmPaymentIntentSchema,
};
