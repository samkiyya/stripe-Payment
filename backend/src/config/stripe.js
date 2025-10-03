const Stripe = require('stripe');
const config = require('./env');

/** @type {import('stripe').Stripe} */
const stripeClient = new Stripe(config.stripe.apiKey, {
  appInfo: {
    name: 'stripe-backend',
    version: '1.0.0',
  },
});

module.exports = stripeClient;
