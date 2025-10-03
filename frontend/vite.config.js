import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import Joi from 'joi';
import tailwindcss from '@tailwindcss/vite';
import process from 'node:process';

const validateEnv = (mode) => {
  const env = loadEnv(mode, process.cwd(), '');

  if (!env.VITE_API_BASE_URL && env.VITE_API_URL) {
    env.VITE_API_BASE_URL = env.VITE_API_URL;
    process.env.VITE_API_BASE_URL = env.VITE_API_URL;
  }

  const schema = Joi.object({
    VITE_API_BASE_URL: Joi.string()
      .uri({ scheme: [/https?/] })
      .required()
      .messages({
        'any.required': 'VITE_API_BASE_URL is required so the frontend can reach the backend API.',
        'string.uri': 'VITE_API_BASE_URL must be a fully qualified URL such as http://localhost:5000.',
      }),
    VITE_STRIPE_PUBLISHABLE_KEY: Joi.string()
      .pattern(/^pk_(test|live)_[a-zA-Z0-9]+$/)
      .required()
      .messages({
        'any.required': 'VITE_STRIPE_PUBLISHABLE_KEY is required to initialise Stripe.js.',
        'string.pattern.base': 'VITE_STRIPE_PUBLISHABLE_KEY must start with pk_test_ or pk_live_.',
      }),
  }).unknown(true);

  const { error } = schema.validate(env, { abortEarly: false });

  if (error) {
    const message = error.details.map((detail) => detail.message).join('; ');
    throw new Error(`Vite environment validation error: ${message}`);
  }

  return env;
};

export default defineConfig(({ mode }) => {
  validateEnv(mode);

  return {
    plugins: [react(), tailwindcss()],
  };
});
