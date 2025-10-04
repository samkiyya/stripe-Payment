const { AppError } = require('../utils/errors');
const { HTTP_STATUS } = require('../constants/httpStatus');
const config = require('../config/env');

const catalog = Object.freeze({
  basic_plan: {
    name: 'Starter SaaS',
    amount: 2000,
    currency: config.defaults.currency,
    description: 'Validate product market fit with a lightweight subscription tier.',
  },
  pro_plan: {
    name: 'Growth Subscription',
    amount: 5000,
    currency: config.defaults.currency,
    description: 'Scale confidently with collaboration tools and premium support.',
  },
  premium_kit: {
    name: 'Commerce Kit',
    amount: 12999,
    currency: config.defaults.currency,
    description: 'Power marketplace flows with multi-party payouts built-in.',
  },
});

const normalizeCurrency = (currency) => (currency || config.defaults.currency).toLowerCase();

const getCatalogItem = (id) => {
  const item = catalog[id];
  if (!item) {
    throw new AppError(`Unknown catalog item: ${id}`, HTTP_STATUS.BAD_REQUEST);
  }
  return item;
};

const resolveItemPricing = (item) => {
  if (item && Object.prototype.hasOwnProperty.call(item, 'customAmount')) {
    const amount = Number(item.customAmount);

    if (!Number.isInteger(amount) || amount <= 0) {
      throw new AppError('Custom amount must be a positive integer representing the smallest currency unit.', HTTP_STATUS.BAD_REQUEST);
    }

    return {
      name: item.name || 'Custom payment',
      amount,
      currency: normalizeCurrency(item.currency),
      description: item.description || '',
    };
  }

  if (!item?.id) {
    throw new AppError('Each item must reference a catalog id or define a custom amount.', HTTP_STATUS.BAD_REQUEST);
  }

  const catalogEntry = getCatalogItem(item.id);

  return {
    name: catalogEntry.name,
    amount: catalogEntry.amount,
    currency: catalogEntry.currency,
    description: catalogEntry.description,
  };
};

/**
 * Calculates the total order amount for the provided items.
 * @param {( { id: string; quantity: number; } | { customAmount: number; currency?: string; name?: string; description?: string; quantity: number; } )[]} items
 */
const calculateOrderAmount = (items) => {
  let amount = 0;
  let currency = null;

  items.forEach((item) => {
    const resolved = resolveItemPricing(item);
    amount += resolved.amount * (item.quantity ?? 1);

    if (!currency) {
      currency = resolved.currency;
    } else if (currency !== resolved.currency) {
      throw new AppError('Mixed currencies are not supported within a single checkout payload.', HTTP_STATUS.BAD_REQUEST);
    }
  });

  if (amount <= 0) {
    throw new AppError('Calculated amount must be greater than zero.', HTTP_STATUS.BAD_REQUEST);
  }

  return { amount, currency: currency || config.defaults.currency };
};

module.exports = {
  calculateOrderAmount,
  getCatalogItem,
  resolveItemPricing,
  catalog,
};
