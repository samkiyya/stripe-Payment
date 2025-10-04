const express = require('express');
const paymentController = require('../controllers/paymentController');
const { validateRequest, validateParams } = require('../middleware/validateRequest');
const {
  createPaymentIntentSchema,
  confirmPaymentIntentSchema,
  createPaymentLinkSchema,
  createCheckoutSessionSchema,
  checkoutSessionLookupSchema,
} = require('../validations/paymentValidation');

const router = express.Router();

router.post('/create-intent', validateRequest(createPaymentIntentSchema), paymentController.createIntent);
router.post('/confirm-intent', validateRequest(confirmPaymentIntentSchema), paymentController.confirmIntent);
router.post('/payment-link', validateRequest(createPaymentLinkSchema), paymentController.createPaymentLink);
router.post('/checkout-session', validateRequest(createCheckoutSessionSchema), paymentController.createCheckoutSession);
router.get(
  '/checkout-session/:sessionId',
  validateParams(checkoutSessionLookupSchema),
  paymentController.getCheckoutSession,
);

module.exports = router;
