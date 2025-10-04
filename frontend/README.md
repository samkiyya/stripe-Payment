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
- `src/components/HostedCheckoutPanel.jsx`: Creates Payment Links pointing to your production domain (now consumed inside the admin console).
- `src/components/PlanCard.jsx` & `src/config/pricingCatalog.js`: Shared catalog definitions for both client checkout and admin tooling.
- `src/components/CheckoutForm.jsx`: Renders the PaymentElement and handles Stripe confirmation results.
- `src/services/paymentApi.js`: Minimal Axios client for backend interaction.
- `src/config/appConfig.js`: Centralised configuration sourced from Vite environment variables.

## Dedicated admin console

Navigate to [`/admin/payments`](http://localhost:5173/admin/payments) for a focused operator experience. The console is split into two panels that map directly to the hosted Stripe workflows required in production:

### Payment Links

1. Decide the product (choose a catalog entry or adjust metadata for custom runs) and desired quantity/options.
2. Log into the Stripe Dashboard with a user who can create Payment Links.
3. Enter optional metadata (Order ID, Client ID) and your admin API key; the key is kept in browser storage only.
4. Click **Create Payment Link** — the backend validates pricing and returns a hosted URL.
5. Distribute the URL (email, chat, QR). Stripe hosts the payment page and handles payment compliance.
6. Monitor completion in the Dashboard or via email receipts, then mark the order paid in your system.
7. Follow up with receipts/refunds or failed payments as needed.

### Checkout Sessions

1. Capture the payment details (amount via catalog item, currency, customer email, metadata, success/cancel URLs provided by the backend defaults).
2. Use the **Checkout Session generator** to call `POST /payments/checkout-session` and obtain a hosted session URL.
3. Send the link to the customer or let the frontend redirect them automatically from the standard checkout page.
4. Process the `checkout.session.completed` webhook on the backend and verify the attached PaymentIntent before fulfilment.
5. Record transaction IDs, order status, and customer details in your database.
6. Issue confirmations/receipts, trigger fulfilment, and re-create sessions for any failed or expired checkouts.
7. Reconcile payouts on a regular cadence using Stripe reporting tools.

All payment amounts and metadata originate from backend validation; the frontend only passes catalog identifiers.

## Test mode instructions

- Use Stripe’s [test cards](https://stripe.com/docs/testing) such as `4242 4242 4242 4242` (Visa) with any valid future expiry and CVC.
- For 3D Secure flows, try `4000 0027 6000 3184` to trigger an authentication challenge.
- Webhooks can be exercised via the Stripe CLI: `stripe trigger payment_intent.succeeded`.
- Hosted flows (Payment Links & Checkout Sessions) open in a new tab. Update `STRIPE_CHECKOUT_SUCCESS_URL`/`STRIPE_CHECKOUT_CANCEL_URL` on the backend to match your deployed domain.

## Switching to live mode later

1. Update `.env` with live publishable key (`pk_live_*`).
2. Point `VITE_API_BASE_URL` to the production backend domain with HTTPS.
3. Ensure the backend is configured with live secret keys and webhook signing secret.

Tailwind can be customised via `tailwind.config.js`. Styling relies on utility classes for clarity and consistency.
Tailwind v4 ships without a project-level config; extend design tokens through CSS via `@import 'tailwindcss/theme'` if needed.
