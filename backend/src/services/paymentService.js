const stripe = require('../config/stripe');
const { calculateOrderAmount } = require('./pricingService');
const { AppError } = require('../utils/errors');
const { ERROR_CODES } = require('../constants/errorCodes');
const { HTTP_STATUS } = require('../constants/httpStatus');
const { logger } = require('../utils/logger');

/**
 * Creates a new Stripe PaymentIntent in test mode.
 * @param {{ items: { id: string, quantity: number }[], customerEmail?: string, metadata?: Record<string, string | number> }} payload
 */
const createPaymentIntent = async ({ items, customerEmail, metadata }) => {
  try {
    const { amount, currency } = calculateOrderAmount(items);

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      receipt_email: customerEmail,
      metadata: {
        integration_check: 'accept_a_payment',
        ...Object.fromEntries(
          Object.entries(metadata || {}).map(([key, value]) => [key, String(value)]),
        ),
      },
      automatic_payment_methods: { enabled: true },
    });

    return paymentIntent;
  } catch (error) {
    logger.error({ err: error }, 'Failed to create PaymentIntent');
    const statusCode = error.statusCode || HTTP_STATUS.BAD_GATEWAY;
    throw new AppError(
      'Stripe failed to create the payment intent.',
      statusCode,
      {
        type: error.type,
        message: error.message,
      },
      ERROR_CODES.STRIPE_ERROR,
    );
  }
};

/**
 * Confirms an existing PaymentIntent manually if required.
 * @param {string} paymentIntentId
 */
const confirmPaymentIntent = async (paymentIntentId) => {
  try {
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (intent.status === 'requires_confirmation' || intent.status === 'requires_action') {
      return await stripe.paymentIntents.confirm(paymentIntentId);
    }

    return intent;
  } catch (error) {
    if (error?.code === 'payment_intent_unexpected_state') {
      try {
        const freshIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        return freshIntent;
      } catch (retrieveError) {
        logger.error({ err: retrieveError, paymentIntentId }, 'Failed to retrieve PaymentIntent after unexpected state');
      }
    }

    logger.error({ err: error, paymentIntentId }, 'Failed to confirm PaymentIntent');
    const statusCode = error.statusCode || HTTP_STATUS.BAD_GATEWAY;
    throw new AppError(
      'Stripe failed to confirm the payment intent.',
      statusCode,
      {
        type: error.type,
        message: error.message,
      },
      ERROR_CODES.STRIPE_ERROR,
    );
  }
};

module.exports = {
  createPaymentIntent,
  confirmPaymentIntent,
};
