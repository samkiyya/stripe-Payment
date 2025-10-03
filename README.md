# Stripe Payments Monorepo — By Samuel Aberra

This workspace houses a reusable Stripe PaymentIntent integration with a React (Vite) frontend and an Express 5 backend. It is curated By Samuel Aberra to deliver production-ready payment experiences across SaaS, marketplace, and ecommerce products.

## Repository layout

```
backend/   # Express 5 + Stripe service with webhooks and modular architecture
frontend/  # React 18 + Vite checkout experience powered by Stripe PaymentElement
docs/      # Technical overview, Postman scripts, and onboarding guidance
```

## Quick start

1. Duplicate `.env.example` inside both `backend/` and `frontend/`, then populate the values. Joi validation will refuse to start if any required key is missing or malformed.
2. Install dependencies in each project (`npm install`).
3. Start the backend (`npm run dev` inside `backend/`) — it listens on port **5000**.
4. Start the frontend (`npm run dev` inside `frontend/`) — it listens on port **5173** and reads `VITE_API_BASE_URL` to locate the backend.
5. Use Stripe CLI for webhook testing: `stripe listen --forward-to localhost:5000/api/payments/webhook`.

Refer to `docs/TECHNICAL_OVERVIEW.md` for deep architectural notes and `docs/postman/README.md` for the Postman workflow.
