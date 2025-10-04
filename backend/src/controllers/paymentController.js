const {
  createPaymentIntent,
  confirmPaymentIntent,
  createPaymentLink,
  createCheckoutSession,
  getCheckoutSession,
} = require('../services/paymentService');
const { verifyStripeSignature, handleStripeEvent } = require('../services/webhookService');
const { buildSuccessResponse } = require('../utils/apiResponse');
const { HTTP_STATUS } = require('../constants/httpStatus');
const { asyncHandler } = require('../utils/asyncHandler');
const { ERROR_CODES } = require('../constants/errorCodes');
const { AppError } = require('../utils/errors');

const createIntent = asyncHandler(async (req, res) => {
  const payload = req.validatedBody;
  const paymentIntent = await createPaymentIntent(payload);

  res.status(HTTP_STATUS.CREATED).json(
    buildSuccessResponse('Payment intent created successfully.', {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    }),
  );
});

const confirmIntent = asyncHandler(async (req, res) => {
  const { paymentIntentId } = req.validatedBody;
  const paymentIntent = await confirmPaymentIntent(paymentIntentId);

  res.status(HTTP_STATUS.OK).json(
    buildSuccessResponse('Payment intent confirmed successfully.', {
      paymentIntentId: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      customerEmail: paymentIntent.receipt_email,
      lastPaymentError: paymentIntent.last_payment_error,
    }),
  );
});

const createLink = asyncHandler(async (req, res) => {
  const payload = req.validatedBody;
  const { paymentLink, summary } = await createPaymentLink(payload);

  res.status(HTTP_STATUS.CREATED).json(
    buildSuccessResponse('Payment link created successfully.', {
      paymentLinkId: paymentLink.id,
      url: paymentLink.url,
      amount: summary.amount,
      currency: summary.currency,
      active: paymentLink.active,
      metadata: paymentLink.metadata,
      expiresAt: paymentLink.expires_at ? new Date(paymentLink.expires_at * 1000).toISOString() : null,
    }),
  );
});

const createHostedCheckout = asyncHandler(async (req, res) => {
  const payload = req.validatedBody;
  const { session, summary } = await createCheckoutSession(payload);

  res.status(HTTP_STATUS.CREATED).json(
    buildSuccessResponse('Checkout session created successfully.', {
      sessionId: session.id,
      checkoutUrl: session.url,
      amount: summary.amount,
      currency: summary.currency,
      expiresAt: session.expires_at ? new Date(session.expires_at * 1000).toISOString() : null,
      customerEmail: session.customer_email,
    }),
  );
});

const getCheckoutSessionHandler = asyncHandler(async (req, res) => {
  const { sessionId } = req.validatedParams;
  const { session, paymentIntent } = await getCheckoutSession(sessionId);

  res.status(HTTP_STATUS.OK).json(
    buildSuccessResponse('Checkout session retrieved successfully.', {
      sessionId: session.id,
      status: session.status,
      paymentStatus: session.payment_status,
      amountTotal: session.amount_total,
      currency: session.currency,
      customerEmail: session.customer_details?.email || session.customer_email,
      createdAt: session.created ? new Date(session.created * 1000).toISOString() : null,
      expiresAt: session.expires_at ? new Date(session.expires_at * 1000).toISOString() : null,
      paymentIntent: paymentIntent
        ? {
            id: paymentIntent.id,
            status: paymentIntent.status,
            amount: paymentIntent.amount,
            currency: paymentIntent.currency,
            latestChargeId: paymentIntent.latest_charge,
            receiptEmail: paymentIntent.receipt_email,
          }
        : null,
    }),
  );
});

const handleWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['stripe-signature'];

    if (!signature) {
      throw new AppError('Missing Stripe-Signature header.', HTTP_STATUS.BAD_REQUEST, null, ERROR_CODES.SIGNATURE_VERIFICATION_FAILED);
    }

    const event = verifyStripeSignature(signature, req.body);
    await handleStripeEvent(event);

    res.status(HTTP_STATUS.OK).json({ received: true });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createIntent,
  confirmIntent,
  createPaymentLink: createLink,
  createCheckoutSession: createHostedCheckout,
  getCheckoutSession: getCheckoutSessionHandler,
  handleWebhook,
};
