const { createPaymentIntent, confirmPaymentIntent } = require('../services/paymentService');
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
  handleWebhook,
};
