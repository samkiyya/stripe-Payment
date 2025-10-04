const stripe = require('../config/stripe');
const config = require('../config/env');
const { calculateOrderAmount, resolveItemPricing } = require('./pricingService');
const { AppError } = require('../utils/errors');
const { ERROR_CODES } = require('../constants/errorCodes');
const { HTTP_STATUS } = require('../constants/httpStatus');
const { logger } = require('../utils/logger');

const sanitizeMetadata = (metadata = {}) =>
  Object.entries(metadata || {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .reduce((accumulator, [key, value]) => {
      accumulator[key] = String(value);
      return accumulator;
    }, {});

const buildStripeLineItems = (items, { enableAdjustableQuantity = false } = {}) =>
  items.map((item) => {
    const { adjustableQuantity } = item;
    const { name, description, amount, currency } = resolveItemPricing(item);
    const quantity = item.quantity ?? 1;

    const lineItem = {
      quantity,
      price_data: {
        currency,
        product_data: {
          name,
          ...(description ? { description } : {}),
        },
        unit_amount: amount,
      },
    };

    if (enableAdjustableQuantity && adjustableQuantity?.enabled) {
      lineItem.adjustable_quantity = {
        enabled: true,
        minimum: adjustableQuantity.minimum ?? 1,
        maximum:
          adjustableQuantity.maximum ?? Math.max(adjustableQuantity.minimum ?? 1, quantity ?? 1),
      };
    }

    return lineItem;
  });

const buildShippingAddressCollection = (countries = []) => {
  if (!Array.isArray(countries) || countries.length === 0) {
    return undefined;
  }

  return {
    allowed_countries: countries.map((country) => country.toUpperCase()),
  };
};

const buildAfterCompletionPayload = (afterCompletion) => {
  if (!afterCompletion) {
    return undefined;
  }

  if (afterCompletion.type === 'redirect') {
    return {
      type: 'redirect',
      redirect: {
        url: afterCompletion.redirectUrl,
      },
    };
  }

  if (afterCompletion.type === 'hosted_confirmation') {
    return {
      type: 'hosted_confirmation',
      hosted_confirmation: {
        custom_message: afterCompletion.customMessage || undefined,
      },
    };
  }

  return undefined;
};

/**
 * Creates a new Stripe PaymentIntent in test mode.
 * @param {{ items: { id: string, quantity: number }[], customerEmail?: string, metadata?: Record<string, string | number> }} payload
 */
const createPaymentIntent = async ({ items, customerEmail, metadata }) => {
  try {
    const { amount, currency } = calculateOrderAmount(items);
    const userSuppliedMetadata = sanitizeMetadata(metadata);
    const metadataPayload = {
      integration_check: 'accept_a_payment',
      integration_flow: 'payment_element',
      ...userSuppliedMetadata,
    };

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      receipt_email: customerEmail,
      metadata: metadataPayload,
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

const createPaymentLink = async ({
  items,
  customerEmail,
  metadata,
  allowPromotionCodes = false,
  automaticTax = false,
  collectPhoneNumber = false,
  shippingAddressCollection,
  billingAddressCollection,
  afterCompletion,
}) => {
  try {
    const { amount, currency } = calculateOrderAmount(items);
    const lineItems = buildStripeLineItems(items, { enableAdjustableQuantity: true });
    const metadataPayload = sanitizeMetadata({
      integration_flow: 'payment_link',
      ...metadata,
    });

    const requestPayload = {
      line_items: lineItems,
    };

    if (allowPromotionCodes) {
      requestPayload.allow_promotion_codes = true;
    }

    if (automaticTax) {
      requestPayload.automatic_tax = { enabled: true };
    }

    const shippingAddress = buildShippingAddressCollection(shippingAddressCollection);
    if (shippingAddress) {
      requestPayload.shipping_address_collection = shippingAddress;
    }

    if (billingAddressCollection) {
      requestPayload.billing_address_collection = billingAddressCollection;
    }

    if (collectPhoneNumber) {
      requestPayload.phone_number_collection = { enabled: true };
    }

    const afterCompletionPayload = buildAfterCompletionPayload(afterCompletion);
    if (afterCompletionPayload) {
      requestPayload.after_completion = afterCompletionPayload;
    }

    if (Object.keys(metadataPayload).length > 0) {
      requestPayload.metadata = metadataPayload;
    }

    if (customerEmail || Object.keys(metadataPayload).length > 0) {
      requestPayload.payment_intent_data = {
        ...(customerEmail ? { receipt_email: customerEmail } : {}),
        ...(Object.keys(metadataPayload).length > 0 ? { metadata: metadataPayload } : {}),
      };
    }

    const paymentLink = await stripe.paymentLinks.create(requestPayload);

    return {
      paymentLink,
      summary: {
        amount,
        currency,
      },
    };
  } catch (error) {
    logger.error({ err: error }, 'Failed to create Payment Link');
    const statusCode = error.statusCode || HTTP_STATUS.BAD_GATEWAY;
    throw new AppError(
      'Stripe failed to create the payment link.',
      statusCode,
      {
        type: error.type,
        message: error.message,
      },
      ERROR_CODES.STRIPE_ERROR,
    );
  }
};

const createCheckoutSession = async ({
  items,
  customerEmail,
  metadata,
  successUrl,
  cancelUrl,
  mode = 'payment',
  allowPromotionCodes = false,
  automaticTax = false,
  collectPhoneNumber = false,
  shippingAddressCollection,
  billingAddressCollection,
}) => {
  try {
    const { amount, currency } = calculateOrderAmount(items);
    const lineItems = buildStripeLineItems(items, { enableAdjustableQuantity: true });
    const metadataPayload = sanitizeMetadata({
      integration_flow: 'checkout_session',
      ...metadata,
    });

    const sessionPayload = {
      mode,
      success_url: successUrl || config.checkout.successUrl,
      cancel_url: cancelUrl || config.checkout.cancelUrl,
      line_items: lineItems,
      customer_email: customerEmail || undefined,
      metadata: Object.keys(metadataPayload).length > 0 ? metadataPayload : undefined,
      allow_promotion_codes: allowPromotionCodes || undefined,
      automatic_tax: automaticTax ? { enabled: true } : undefined,
      phone_number_collection: collectPhoneNumber ? { enabled: true } : undefined,
    };

    const shippingAddress = buildShippingAddressCollection(shippingAddressCollection);
    if (shippingAddress) {
      sessionPayload.shipping_address_collection = shippingAddress;
    }

    if (billingAddressCollection) {
      sessionPayload.billing_address_collection = billingAddressCollection;
    }

    const session = await stripe.checkout.sessions.create(sessionPayload);

    return {
      session,
      summary: {
        amount,
        currency,
      },
    };
  } catch (error) {
    logger.error({ err: error }, 'Failed to create Checkout Session');
    const statusCode = error.statusCode || HTTP_STATUS.BAD_GATEWAY;
    throw new AppError(
      'Stripe failed to create the checkout session.',
      statusCode,
      {
        type: error.type,
        message: error.message,
      },
      ERROR_CODES.STRIPE_ERROR,
    );
  }
};

const getCheckoutSession = async (sessionId) => {
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent', 'line_items'],
    });

    let paymentIntent = null;

    if (session.payment_intent && typeof session.payment_intent === 'object') {
      paymentIntent = session.payment_intent;
    } else if (session.payment_intent) {
      paymentIntent = await stripe.paymentIntents.retrieve(session.payment_intent);
    }

    return { session, paymentIntent };
  } catch (error) {
    logger.error({ err: error, sessionId }, 'Failed to retrieve Checkout Session');
    const statusCode = error.statusCode || HTTP_STATUS.BAD_GATEWAY;
    throw new AppError(
      'Stripe failed to retrieve the checkout session.',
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
  createPaymentLink,
  createCheckoutSession,
  getCheckoutSession,
};
