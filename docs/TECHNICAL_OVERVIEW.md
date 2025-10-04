# Technical Overview — Stripe Integration By Samuel Aberra

This document is written by Samuel Aberra which gives fellow engineers a deep dive into the architecture, patterns, and operational guarantees of the Stripe integration delivered in this monorepo.

## System architecture

- **Frontend (`frontend/`)**: React 18 + Vite + Tailwind CSS v4 application that orchestrates the checkout user experience via Stripe PaymentElement. Vite validates environment configuration with Joi at boot time to fail fast when keys are missing.
- **Backend (`backend/`)**: Express 5 service with layered architecture (routes → controllers → services) that owns all pricing, validation, and PaymentIntent orchestration. Every environment variable is validated using Joi before the HTTP server starts.
- **Stripe SDKs**: Latest `stripe` Node SDK (auto-negotiates the newest API version provisioned on the account) and the most recent `@stripe/react-stripe-js` / `@stripe/stripe-js` packages for the browser.
- **Observability**: Pino structured logging piped through Morgan for HTTP access logs. Request-scoped correlation IDs propagate via the `x-request-id` header.

## Data flow

1. **Checkout preparation**
   - React form collects catalog identifiers and optional customer email.
   - The browser calls `POST /api/payments/create-intent` with validated payload.
   - Backend service maps catalog items to authoritative pricing (see `pricingService.js`) and creates a PaymentIntent with automatic payment methods enabled.
   - Response returns `clientSecret`, `paymentIntentId`, and pricing metadata to the frontend.
2. **Payment confirmation**
   - `StripeWrapper` hydrates Stripe Elements using the fresh client secret and renders `CheckoutForm` (PaymentElement).
   - `CheckoutForm` calls `stripe.confirmPayment` (client-side) and surfaces status updates. Optional `/api/payments/confirm-intent` is available for server-side confirmation flows.
3. **Webhook processing**
   - Stripe sends lifecycle events to `/api/payments/webhook`.
   - Express uses `express.raw()` exclusively for the webhook route so signature verification via `stripe.webhooks.constructEvent` is trustworthy.
   - `webhookService.js` logs key event types; extend this service to plug in domain-specific business logic.

### Hosted payment experiences

- **Payment Links**: `POST /api/payments/payment-link` generates a reusable Stripe-hosted checkout URL with adjustable quantity controls, optional shipping collection, and metadata mirroring the order. The dedicated admin console at `/admin/payments` surfaces this capability via `HostedCheckoutPanel`, persisting the admin API key locally and providing copy/open shortcuts.
- **Checkout Sessions**: `POST /api/payments/checkout-session` creates a one-off hosted Checkout Session. Success and cancel URLs default to the first configured `CLIENT_ORIGIN` but can be overridden with `STRIPE_CHECKOUT_SUCCESS_URL` / `STRIPE_CHECKOUT_CANCEL_URL`. The admin console can generate a URL for manual distribution, while the customer-facing checkout page redirects clients automatically.
- Both flows share catalog validation with PaymentIntents, ensuring consistent pricing across embedded and hosted experiences.

### Operator run-throughs

The admin console documents and executes the Stripe-recommended sequences end-to-end:

1. **Payment Links**
   - Decide product/service, price (via catalog), currency, quantity, and optional metadata (order/client IDs).
   - Authenticate in the Stripe Dashboard, then use the console to create the link against the backend for server-validated pricing.
   - Configure optional settings (collect email, enable shipping/tax, adjustable quantity) baked into the service defaults.
   - Distribute the generated URL, let Stripe host the checkout, and monitor receipts from the Dashboard.
   - Mark orders paid in your system, trigger fulfilment, and manage refunds/follow-ups when required.
2. **Checkout Sessions**
   - Gather dynamic values (amount via catalog entry, currency, email, description, success/cancel URLs).
   - Trigger `POST /payments/checkout-session` through either the client redirect flow or the admin generator.
   - Deliver or redirect the hosted URL to the customer.
   - Confirm the payment via `checkout.session.completed` webhooks, verify the PaymentIntent, and update domain records (order status, transaction ID, customer info).
   - Send confirmations, start fulfilment, and recreate sessions for failed/expired attempts while logging and reconciling payments regularly.

## Configuration & validation

- **Backend**: `config/env.js` loads `.env`, validates with Joi, and reports actionable errors (e.g., malformed `STRIPE_SECRET_KEY`). Multiple CORS origins are supported via comma-delimited `CLIENT_ORIGIN`.
- **Frontend**: `vite.config.js` leverages Joi to enforce `VITE_API_BASE_URL` and `VITE_STRIPE_PUBLISHABLE_KEY` prior to dev server startup or production builds. Normalised URLs prevent trailing-slash inconsistencies.
- **Defaults**: Local development runs backend on port `5000` and frontend on `5173`. Ensure `VITE_API_BASE_URL` matches the backend host to avoid the "Network error" experienced previously.

## Error handling strategy

- **Backend**: Unified `AppError` hierarchy with dedicated `ValidationError` and `StripeWebhookError`. Errors bubble to the global handler which emits structured JSON via `buildErrorResponse`.
- **Frontend**: Axios calls are wrapped, and Stripe bootstrap errors translate into friendly user messaging (network diagnostics, missing CORS, etc.).
- **HTTP status discipline**: Controllers return 201 for PaymentIntent creation, 200 for confirmation, and propagate 4xx/5xx codes for validation or Stripe errors respectively.

## Security posture

- Helmet for hardened HTTP headers.
- Strict Joi validation of payloads and environment variables.
- Server-owned catalog to prevent client-side price tampering.
- Webhook signature verification plus graceful failure messages to avoid silent drops.
- Request correlation ID for traceability.

## Extensibility checkpoints

- Swap `pricingService.js` with a data-store-backed catalog without touching controllers.
- Add subscription or SetupIntent flows by creating new services/controller pairs following the existing pattern.
- Expand Postman scripts (located in `docs/postman/`) to automate regression testing of new endpoints.
- Integrate with CI by running `npm run lint` (backend) and `npm run build` (frontend) as quality gates.

## Operational runbook

1. Ensure `.env` files exist in both backend and frontend directories.
2. Start backend (`npm run dev` on port 5000) and frontend (`npm run dev` on port 5173).
3. Use Stripe CLI to forward webhooks: `stripe listen --forward-to localhost:5000/api/payments/webhook`.
4. Execute Postman collection (see `docs/postman/README.md`) for smoke verification.
5. Observe logs for request IDs to correlate frontend/backed events swiftly.

This toolkit balances security, resilience, and developer ergonomics so Samuel Aberra can ship payment experiences confidently.
