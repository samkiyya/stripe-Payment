const Joi = require('joi');
const config = require('../config/env');

const quantitySchema = Joi.number().integer().min(1).default(1);

const catalogLineItemSchema = Joi.object({
  id: Joi.string().trim().max(64).required(),
  quantity: quantitySchema,
});

const customLineItemSchema = Joi.object({
  customAmount: Joi.number().integer().min(1).required(),
  currency: Joi.string()
    .length(3)
    .uppercase()
    .default(config.defaults.currency.toUpperCase()),
  name: Joi.string().trim().min(1).max(120).default('Custom payment'),
  description: Joi.string().trim().allow('').max(300).default(''),
  quantity: quantitySchema,
});

const baseAdjustableSchema = Joi.object({
  enabled: Joi.boolean().default(false),
  minimum: Joi.number().integer().min(1).optional(),
  maximum: Joi.number().integer().min(Joi.ref('minimum')).optional(),
}).default({ enabled: false });

const metadataSchema = Joi.object()
  .pattern(/^[\w .:-]+$/i, Joi.alternatives(Joi.string().max(500), Joi.number().precision(2)))
  .max(20)
  .default({});

const adjustableQuantitySchema = baseAdjustableSchema;

const hostedAfterCompletionSchema = Joi.object({
  type: Joi.string().valid('redirect', 'hosted_confirmation').required(),
  redirectUrl: Joi.when('type', {
    is: 'redirect',
    then: Joi.string().uri({ allowRelative: false }).required(),
    otherwise: Joi.forbidden(),
  }),
  customMessage: Joi.when('type', {
    is: 'hosted_confirmation',
    then: Joi.string().trim().max(200).optional(),
    otherwise: Joi.forbidden(),
  }),
});

const countryCodeListSchema = Joi.array()
  .items(Joi.string().length(2).uppercase())
  .min(1)
  .max(50);

const billingAddressCollectionSchema = Joi.string().valid('auto', 'required');

const paymentItemSchema = Joi.alternatives().try(catalogLineItemSchema, customLineItemSchema);

const hostedPaymentItemSchema = Joi.alternatives().try(
  catalogLineItemSchema.keys({
    adjustableQuantity: adjustableQuantitySchema.optional(),
  }),
  customLineItemSchema.keys({
    adjustableQuantity: adjustableQuantitySchema.optional(),
  }),
);

const createPaymentIntentSchema = Joi.object({
  items: Joi.array().items(paymentItemSchema).min(1).required(),
  customerEmail: Joi.string().email({ tlds: { allow: false } }).optional(),
  metadata: metadataSchema.optional(),
});

const confirmPaymentIntentSchema = Joi.object({
  paymentIntentId: Joi.string().pattern(/^pi_[^\s]+$/).required(),
});

const createPaymentLinkSchema = Joi.object({
  items: Joi.array().items(hostedPaymentItemSchema).min(1).required(),
  customerEmail: Joi.string().email({ tlds: { allow: false } }).optional(),
  metadata: metadataSchema.optional(),
  allowPromotionCodes: Joi.boolean().default(false),
  automaticTax: Joi.boolean().default(false),
  collectPhoneNumber: Joi.boolean().default(false),
  shippingAddressCollection: countryCodeListSchema.optional(),
  billingAddressCollection: billingAddressCollectionSchema.optional(),
  afterCompletion: hostedAfterCompletionSchema.optional(),
});

const createCheckoutSessionSchema = Joi.object({
  items: Joi.array().items(hostedPaymentItemSchema).min(1).required(),
  customerEmail: Joi.string().email({ tlds: { allow: false } }).optional(),
  metadata: metadataSchema.optional(),
  successUrl: Joi.string().uri({ allowRelative: false }).optional(),
  cancelUrl: Joi.string().uri({ allowRelative: false }).optional(),
  mode: Joi.string().valid('payment').default('payment'),
  allowPromotionCodes: Joi.boolean().default(false),
  automaticTax: Joi.boolean().default(false),
  collectPhoneNumber: Joi.boolean().default(false),
  shippingAddressCollection: countryCodeListSchema.optional(),
  billingAddressCollection: billingAddressCollectionSchema.optional(),
});

const checkoutSessionLookupSchema = Joi.object({
  sessionId: Joi.string()
    .pattern(/^cs_(test|live)_[\w]+$/)
    .required(),
});

module.exports = {
  createPaymentIntentSchema,
  confirmPaymentIntentSchema,
  createPaymentLinkSchema,
  createCheckoutSessionSchema,
  checkoutSessionLookupSchema,
};
