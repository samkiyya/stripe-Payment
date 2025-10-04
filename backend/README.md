# Payments API (Stripe test mode)

Prepared By **Samuel Aberra**. This Express 5 service exposes a secure, modular integration with Stripe PaymentIntents and webhooks. It is built for reuse across SaaS, marketplace, and ecommerce scenarios.

## Prerequisites

- Node.js 18.20+
- Stripe account with test mode enabled
- (Optional) [Stripe CLI](https://stripe.com/docs/stripe-cli) for webhook testing

## Environment setup

1. Copy the example environment file and update the placeholders:

```bash
cp .env.example .env
```

2. Provide the following values (Joi validation will fail fast with descriptive errors if any are missing or malformed):

- `STRIPE_SECRET_KEY`: Your Stripe **test** secret key (`sk_test_...`)
- `STRIPE_WEBHOOK_SECRET`: The signing secret from the Stripe webhook endpoint
- `CLIENT_ORIGIN`: Comma-separated list of frontend origins allowed for CORS (default `http://localhost:5173`)
- `SERVER_URL`: Public URL where this API is reachable (used for webhook callbacks — default `http://localhost:5000`)
- `STRIPE_CHECKOUT_SUCCESS_URL` (optional): Absolute URL for Stripe Checkout success redirect (defaults to `<CLIENT_ORIGIN>/payment-complete`)
- `STRIPE_CHECKOUT_CANCEL_URL` (optional): Absolute URL for Stripe Checkout cancel redirect (defaults to `<CLIENT_ORIGIN>/payment-error`)
- `PAYMENTS_ADMIN_API_KEY`: Shared secret required to call privileged admin routes (see Payment Link creation)

## Install & run

```bash
npm install
npm run dev
```

The API listens on the port defined in `PORT` (default `5000`).

## API surface

| Method | Endpoint                      | Description                                              |
|--------|-------------------------------|----------------------------------------------------------|
| POST   | `/api/payments/create-intent` | Validates items, creates a PaymentIntent, returns secret |
| POST   | `/api/payments/confirm-intent`| Optional manual confirmation flow                        |
| POST   | `/api/payments/payment-link`  | Creates a hosted Payment Link with adjustable quantities (requires `x-admin-secret` header) |
| POST   | `/api/payments/checkout-session` | Spins up a one-off hosted Checkout Session             |
| GET    | `/api/payments/checkout-session/:sessionId` | Retrieves hosted Checkout Session & PaymentIntent details |
| POST   | `/api/payments/webhook`       | Receives Stripe events with signature verification       |
| GET    | `/health`                     | Liveness probe                                           |

All JSON payloads are validated with Joi. Validation errors return HTTP 400 with structured details.

## Webhook testing with Stripe CLI

Start the local server, then in a separate terminal run:

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

Use `stripe trigger payment_intent.succeeded` to emit a test event. The service logs processed events via Pino.

## Project layout

```
src/
  app.js               # Express app wiring
  server.js            # HTTP server + graceful shutdown
  config/              # Environment & Stripe client setup
  constants/           # HTTP status and error codes
  controllers/         # Route handlers delegating to services
  services/            # Stripe + pricing logic
  validations/         # Joi schemas per endpoint
  middleware/          # Request ID, validation, error handlers
  utils/               # Logger, response builders, helpers
```

## Switching to live mode later

1. Update `.env` with live keys (`sk_live_*`, webhook secret from live endpoint).
2. Adjust `CLIENT_ORIGIN`/`SERVER_URL` to production domains.
3. Provide production redirect URLs (`STRIPE_CHECKOUT_SUCCESS_URL`/`STRIPE_CHECKOUT_CANCEL_URL`) that point to HTTPS pages on your live domain.
4. Rotate and securely distribute `PAYMENTS_ADMIN_API_KEY`; Stripe Payment Link creation requires clients to send it via the `x-admin-secret` header.
5. Ensure catalog pricing in `services/pricingService.js` matches live products or replace with database-backed logic.
6. Redeploy. No code changes are required—the integration is environment-driven.

## Security notes

- Uses `helmet`, strict input validation, and centralised error handling.
- Accepts only catalog IDs defined in `pricingService` to prevent client-side tampering.
- Webhook signature enforced via `stripe.webhooks.constructEvent`.
- Request IDs are propagated via the `x-request-id` header for traceability.
