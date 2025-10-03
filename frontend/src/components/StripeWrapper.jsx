import axios from 'axios';
import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { appConfig } from '../config/appConfig';
import { createPaymentIntent } from '../services/paymentApi';
import CheckoutForm from './CheckoutForm';
import { StatusMessage } from './StatusMessage';
import { PaymentStatusPanel } from './PaymentStatusPanel';

let stripePromise;
if (appConfig.stripePublishableKey) {
  stripePromise = loadStripe(appConfig.stripePublishableKey);
}

const appearance = {
  theme: 'flat',
  variables: {
    colorPrimary: '#6366f1',
    colorBackground: '#ffffff',
    colorText: '#0f172a',
    colorTextSecondary: '#475569',
    colorDanger: '#f43f5e',
    borderRadius: '12px',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
};

const describeBootstrapError = (err) => {
  if (axios.isAxiosError(err)) {
    if (err.code === 'ERR_NETWORK') {
      let configuredPort = 'the configured backend port';
      try {
        const { port } = new URL(appConfig.apiBaseUrl);
        configuredPort = port || '443';
      } catch {
        // Ignore parsing issues and fall back to descriptive copy.
      }

      return `Network error: unable to reach the payments API at ${appConfig.apiBaseUrl}. Confirm the backend is running on port ${configuredPort}, that HTTPS is used where required, and that CORS allows ${window.location.origin}.`;
    }

    if (err.response) {
      const responseMessage = err.response.data?.message ?? err.message;
      const details = Array.isArray(err.response.data?.details)
        ? err.response.data.details.join(' ')
        : undefined;
      return [responseMessage, details].filter(Boolean).join(' ');
    }
  }

  return err?.message || 'Unable to initialise payment.';
};

const StripeWrapper = ({ purchase }) => {
  const [clientSecret, setClientSecret] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [paymentIntentMeta, setPaymentIntentMeta] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!purchase) {
      setClientSecret(null);
      setPaymentIntentMeta(null);
      setResult(null);
      setError(null);
      return;
    }

    let isMounted = true;
    const abortController = new AbortController();

    const loadPaymentIntent = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await createPaymentIntent(purchase, abortController.signal);
        if (!isMounted) {
          return;
        }
        setClientSecret(response?.clientSecret);
        setPaymentIntentMeta({
          paymentIntentId: response?.paymentIntentId,
          amount: response?.amount,
          currency: response?.currency,
        });
        setResult({
          status: 'processing',
          heading: 'PaymentIntent initialised',
          message: 'Client secret retrieved. Present the payment form to your customer to collect payment.',
          paymentIntentId: response?.paymentIntentId,
        });
      } catch (err) {
        if (!abortController.signal.aborted) {
          const described = describeBootstrapError(err);
          setError(described);
          setClientSecret(null);
          setResult({
            status: 'failed',
            heading: 'Unable to load checkout',
            message: described,
          });
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadPaymentIntent();

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [purchase]);

  const options = useMemo(() => {
    if (!clientSecret) {
      return null;
    }
    return {
      clientSecret,
      appearance,
    };
  }, [clientSecret]);

  if (!appConfig.stripePublishableKey) {
    return (
      <StatusMessage
        variant="error"
        title="Stripe publishable key missing"
        message="Set VITE_STRIPE_PUBLISHABLE_KEY in your frontend environment file to load the Stripe elements."
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        {!purchase ? (
          <StatusMessage
            variant="info"
            title="Awaiting order configuration"
            message="Submit the order form to generate a PaymentIntent and unlock the secure payment form."
          />
        ) : null}

        {paymentIntentMeta ? (
          <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 text-sm shadow-sm backdrop-blur">
            <p className="font-medium text-slate-700">Payment session initialised</p>
            <p className="mt-1 text-slate-500">
              PaymentIntent{' '}
              <span className="font-mono text-xs uppercase tracking-wider text-slate-600">
                {paymentIntentMeta.paymentIntentId}
              </span>{' '}
              for {(paymentIntentMeta.amount / 100).toFixed(2)} {paymentIntentMeta.currency?.toUpperCase()}.
            </p>
          </div>
        ) : null}

        {error ? <StatusMessage variant="error" title="Unable to load checkout" message={error} /> : null}

        {isLoading && !error ? (
          <StatusMessage
            variant="info"
            title="Preparing checkout"
            message="Fetching the client secret from the backend and configuring Stripe Elements."
          />
        ) : null}

        {purchase && options && stripePromise ? (
          <Elements key={clientSecret} stripe={stripePromise} options={options}>
            <CheckoutForm paymentIntentMeta={paymentIntentMeta} onPaymentResult={setResult} />
          </Elements>
        ) : null}

        {purchase && !options && !isLoading && !error ? (
          <StatusMessage
            variant="info"
            title="Generating PaymentIntent"
            message="Creating the PaymentIntent with Stripe. This only takes a moment."
          />
        ) : null}
      </div>

      <PaymentStatusPanel result={result} />
    </div>
  );
};

StripeWrapper.propTypes = {
  purchase: PropTypes.shape({
    items: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.string.isRequired,
        quantity: PropTypes.number.isRequired,
      }),
    ).isRequired,
    customerEmail: PropTypes.string,
    metadata: PropTypes.object,
  }),
};

export default StripeWrapper;
