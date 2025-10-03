const normalizeBaseUrl = (url) => (url ? url.replace(/\/$/, '') : 'http://localhost:5000');

const resolvedApiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

export const appConfig = Object.freeze({
  apiBaseUrl: normalizeBaseUrl(resolvedApiBaseUrl),
  stripePublishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
});
