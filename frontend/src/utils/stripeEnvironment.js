const inferStripeMode = (publishableKey) => {
  if (typeof publishableKey !== 'string' || publishableKey.length === 0) {
    return 'unknown';
  }

  if (publishableKey.startsWith('pk_live_')) {
    return 'live';
  }

  if (publishableKey.startsWith('pk_test_')) {
    return 'test';
  }

  return 'unknown';
};

export const getStripeEnvironment = (publishableKey) => {
  const mode = inferStripeMode(publishableKey);

  const descriptors = {
    live: {
      mode,
      label: 'Live mode',
      description: 'Real customer payments are processed. Refunds and reversals follow production policies.',
      dashboardBaseUrl: 'https://dashboard.stripe.com',
      isLive: true,
      isTest: false,
    },
    test: {
      mode,
      label: 'Test mode',
      description: 'Use Stripe test cards so you can validate integrations without sending real charges.',
      dashboardBaseUrl: 'https://dashboard.stripe.com/test',
      isLive: false,
      isTest: true,
    },
    unknown: {
      mode,
      label: 'Stripe',
      description: 'Publishable key not recognised. Confirm environment variables before going live.',
      dashboardBaseUrl: 'https://dashboard.stripe.com',
      isLive: false,
      isTest: false,
    },
  };

  return descriptors[mode];
};
