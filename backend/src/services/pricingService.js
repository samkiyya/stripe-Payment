const { AppError } = require('../utils/errors');
const { HTTP_STATUS } = require('../constants/httpStatus');
const config = require('../config/env');

const catalog = Object.freeze({
  basic_plan: { amount: 2000, currency: config.defaults.currency, description: 'Basic Subscription' },
  pro_plan: { amount: 5000, currency: config.defaults.currency, description: 'Pro Subscription' },
  premium_kit: { amount: 12999, currency: config.defaults.currency, description: 'Premium Starter Kit' },
});

/**
 * Calculates the total order amount for the provided items.
 * @param {{ id: string; quantity: number; }[]} items
 */
const calculateOrderAmount = (items) => {
  let amount = 0;
  let currency = config.defaults.currency;

  items.forEach(({ id, quantity }) => {
    const catalogEntry = catalog[id];
    if (!catalogEntry) {
      throw new AppError(`Unknown catalog item: ${id}`, HTTP_STATUS.BAD_REQUEST);
    }
    amount += catalogEntry.amount * quantity;
    currency = catalogEntry.currency;
  });

  if (amount <= 0) {
    throw new AppError('Calculated amount must be greater than zero.', HTTP_STATUS.BAD_REQUEST);
  }

  return { amount, currency };
};

module.exports = {
  calculateOrderAmount,
  catalog,
};
