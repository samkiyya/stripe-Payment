const path = require('node:path');
const dotenv = require('dotenv');
const Joi = require('joi');

const envFile = process.env.BACKEND_ENV_PATH || path.resolve(process.cwd(), '.env');
dotenv.config({ path: envFile });

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().port().default(5000),
  CLIENT_ORIGIN: Joi.string()
    .trim()
    .default('http://localhost:5173')
    .messages({
      'any.required': 'CLIENT_ORIGIN is required to configure allowed browser origins.',
    }),
  SERVER_URL: Joi.string()
    .uri({ allowRelative: false })
    .default('http://localhost:5000')
    .messages({
      'string.uri': 'SERVER_URL must be a valid absolute URL.',
    }),
  LOG_LEVEL: Joi.string()
    .valid('trace', 'debug', 'info', 'warn', 'error', 'fatal')
    .default('info'),
  STRIPE_SECRET_KEY: Joi.string()
    .pattern(/^sk_(test|live)_[a-zA-Z0-9]+$/)
    .required()
    .messages({
      'string.pattern.base': 'STRIPE_SECRET_KEY must follow the format sk_test_xxx or sk_live_xxx.',
      'any.required': 'STRIPE_SECRET_KEY is required to initialise the Stripe SDK.',
    }),
  STRIPE_WEBHOOK_SECRET: Joi.string()
    .pattern(/^whsec_[a-zA-Z0-9]+$/)
    .required()
    .messages({
      'string.pattern.base': 'STRIPE_WEBHOOK_SECRET must start with whsec_.',
      'any.required': 'STRIPE_WEBHOOK_SECRET is required to verify incoming webhook signatures.',
    }),
  STRIPE_DEFAULT_CURRENCY: Joi.string()
    .trim()
    .length(3)
    .default('usd')
    .messages({
      'string.length': 'STRIPE_DEFAULT_CURRENCY must be a three-letter ISO currency code (e.g. usd).',
    }),
}).unknown(true);

const { value: envVars, error } = envSchema.validate(process.env, { abortEarly: false });

if (error) {
  const message = error.details.map((detail) => detail.message).join('; ');
  throw new Error(`Environment validation error: ${message}`);
}

const parseOrigins = (originList) =>
  originList
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const config = {
  env: envVars.NODE_ENV,
  port: envVars.PORT,
  clientOrigins: parseOrigins(envVars.CLIENT_ORIGIN),
  serverUrl: envVars.SERVER_URL,
  logLevel: envVars.LOG_LEVEL,
  stripe: {
    apiKey: envVars.STRIPE_SECRET_KEY,
    webhookSecret: envVars.STRIPE_WEBHOOK_SECRET,
  },
  defaults: {
    currency: envVars.STRIPE_DEFAULT_CURRENCY.toLowerCase(),
  },
};

module.exports = config;
