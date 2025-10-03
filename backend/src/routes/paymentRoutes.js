const express = require('express');
const paymentController = require('../controllers/paymentController');
const { validateRequest } = require('../middleware/validateRequest');
const {
  createPaymentIntentSchema,
  confirmPaymentIntentSchema,
} = require('../validations/paymentValidation');

const router = express.Router();

router.post('/create-intent', validateRequest(createPaymentIntentSchema), paymentController.createIntent);
router.post('/confirm-intent', validateRequest(confirmPaymentIntentSchema), paymentController.confirmIntent);

module.exports = router;
