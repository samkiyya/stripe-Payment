const express = require('express');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

router.post('/', express.raw({ type: 'application/json' }), paymentController.handleWebhook);

module.exports = router;
