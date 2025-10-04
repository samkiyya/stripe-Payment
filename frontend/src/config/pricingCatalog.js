export const plans = [
  {
    id: 'basic_plan',
    name: 'Starter SaaS',
    description: 'Validate your product market fit with a lightweight subscription tier.',
    price: 2000,
    badge: 'Launch ready',
    features: ['3 teammates', 'Usage insights', 'Email support'],
  },
  {
    id: 'pro_plan',
    name: 'Growth Subscription',
    description: 'Scale confidently with advanced collaboration tools and premium support.',
    price: 5000,
    badge: 'Most popular',
    features: ['Unlimited teammates', 'Priority support', 'Advanced analytics'],
  },
  {
    id: 'premium_kit',
    name: 'Commerce Kit',
    description: 'Power complex marketplace flows with multi-party payouts built-in.',
    price: 12999,
    badge: 'For platforms',
    features: ['Marketplace tooling', 'Dedicated CSM', 'Advanced compliance'],
  },
];

export const formatDisplayPrice = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount / 100);
