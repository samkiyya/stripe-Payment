const config = require('../config/env');
const stripe = require('../config/stripe');
const { StripeWebhookError } = require('../utils/errors');
const { logger } = require('../utils/logger');

const verifyStripeSignature = (signature, payloadBuffer) => {
  if (!config.stripe.webhookSecret) {
    throw new StripeWebhookError('Stripe webhook secret is not configured.');
  }

  try {
    const event = stripe.webhooks.constructEvent(
      payloadBuffer,
      signature,
      config.stripe.webhookSecret,
    );
    return event;
  } catch (error) {
    logger.warn({ err: error }, 'Stripe webhook signature verification failed');
    throw new StripeWebhookError('Invalid Stripe webhook signature.');
  }
};

/**
 * Handles the business logic for incoming Stripe webhook events.
 * @param {import('stripe').Stripe.Event} event
 */
const handleStripeEvent = async (event) => {
  switch (event.type) {
    case 'payment_intent.succeeded':
      logger.info(
        {
          paymentIntentId: event.data.object.id,
          amountReceived: event.data.object.amount_received,
        },
        'PaymentIntent succeeded',
      );
      break;
    case 'payment_intent.payment_failed':
      logger.warn(
        {
          paymentIntentId: event.data.object.id,
          lastPaymentError: event.data.object.last_payment_error?.message,
        },
        'PaymentIntent failed',
      );
      break;
    case 'payment_intent.processing':
      logger.info({ paymentIntentId: event.data.object.id }, 'PaymentIntent is processing');
      break;
    default:
      logger.info({ eventType: event.type }, 'Unhandled Stripe webhook event type');
  }
};

module.exports = {
  verifyStripeSignature,
  handleStripeEvent,
};
