# Stripe PaymentElement demo (React + Vite)

Curated By **Samuel Aberra**. A production-grade, test-mode Stripe PaymentIntent integration built with React 18, Vite, and Tailwind CSS v4. The frontend pairs with the Express backend located in `../backend`.

## Prerequisites

- Node.js 18.20+
- Stripe test publishable key (`pk_test_...`)
- Backend API running from this monorepo

## Environment setup

1. Copy the example env file and supply your publishable key:

```bash
cp .env.example .env
```

2. Update the following variables (validated with Joi at build/start time):

- `VITE_API_BASE_URL`: URL for the backend (default `http://localhost:5000`)
- `VITE_STRIPE_PUBLISHABLE_KEY`: Stripe **test** publishable key (`pk_test_...`)

## Install & run

```bash
npm install
npm run dev
```

The dev server runs at `http://localhost:5173`. It automatically proxies calls to the backend using the configured base URL.

## Build for production

```bash
npm run build
npm run preview
```

## Key components

- `src/components/StripeWrapper.jsx`: Fetches the PaymentIntent client secret from the backend and initialises Stripe Elements.
- `src/components/CheckoutForm.jsx`: Renders the PaymentElement and handles Stripe confirmation results.
- `src/services/paymentApi.js`: Minimal Axios client for backend interaction.
- `src/config/appConfig.js`: Centralised configuration sourced from Vite environment variables.

All payment amounts and metadata originate from backend validation; the frontend only passes catalog identifiers.

## Test mode instructions

- Use Stripe’s [test cards](https://stripe.com/docs/testing) such as `4242 4242 4242 4242` (Visa) with any valid future expiry and CVC.
- For 3D Secure flows, try `4000 0027 6000 3184` to trigger an authentication challenge.
- Webhooks can be exercised via the Stripe CLI: `stripe trigger payment_intent.succeeded`.

## Switching to live mode later

1. Update `.env` with live publishable key (`pk_live_*`).
2. Point `VITE_API_BASE_URL` to the production backend domain with HTTPS.
3. Ensure the backend is configured with live secret keys and webhook signing secret.

Tailwind can be customised via `tailwind.config.js`. Styling relies on utility classes for clarity and consistency.
Tailwind v4 ships without a project-level config; extend design tokens through CSS via `@import 'tailwindcss/theme'` if needed.
