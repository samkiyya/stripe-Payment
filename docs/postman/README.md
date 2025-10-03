# Postman guide — Samuel Aberra

This folder contains helper scripts and guidance for exercising the Stripe Payments API via Postman.

## Collection structure

| Request | Method | Endpoint | Notes |
|---------|--------|----------|-------|
| Create PaymentIntent | POST | `/api/payments/create-intent` | Creates a PaymentIntent from catalog IDs |
| Confirm PaymentIntent | POST | `/api/payments/confirm-intent` | Optional manual confirmation when not using Stripe Elements |

To keep things modular, pre-request and post-response scripts are stored as standalone JavaScript files that you can paste into Postman.

## Usage steps

1. Add a collection named **Stripe Payments — Samuel Aberra**.
2. Create the two requests listed above, pointing at your backend base URL (e.g. `http://localhost:5000`).
3. Paste the matching scripts into the "Pre-request Script" and "Tests" tabs:
   - `create-payment-intent-pre-c-pm-script.js`
   - `create-payment-intent-post-c-pm-tests.js`
   - `confirm-payment-intent-pre-c-pm-script.js`
   - `confirm-payment-intent-post-c-pm-tests.js`
4. Set the following Postman variables:
   - `api_base_url`: e.g. `http://localhost:5000`
   - `catalog_item_id`: e.g. `basic_plan`
5. Send the **Create PaymentIntent** request. The post-response script captures `payment_intent_id` and `client_secret` for reuse.
6. Optional: trigger **Confirm PaymentIntent**. The pre-request script reads persisted variables so no manual copy/paste is needed.

Each script follows the linting conventions mandated by the Postman scripting instructions and uses robust assertions for Samuel Aberra's production workflows.
