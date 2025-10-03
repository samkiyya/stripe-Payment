import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { StatusMessage } from '../components/StatusMessage';
import { confirmPaymentIntent } from '../services/paymentApi';

const stateMap = {
  loading: {
    title: 'Checking payment status',
    message: 'Retrieving the latest status from Stripe. Thanks for your patience.',
    variant: 'info',
  },
  processing: {
    title: 'Payment is processing',
    message: 'The issuing bank is still processing the transaction. We will email you once it clears.',
    variant: 'info',
  },
  succeeded: {
    title: 'Payment confirmed',
    message: 'The PaymentIntent succeeded and funds have been captured. Stripe has emailed a receipt.',
    variant: 'success',
  },
  error: {
    title: 'Payment could not be completed',
    message: 'We were unable to verify the PaymentIntent. Please try again or contact support.',
    variant: 'error',
  },
  missing: {
    title: 'Missing payment details',
    message: 'No payment reference was supplied. Start a new checkout session to continue.',
    variant: 'warning',
  },
};

const statusDescriptions = {
  requires_payment_method: 'The payment needs another attempt with a different payment method.',
  requires_action: 'Additional authentication is needed. Prompt the customer to complete 3D Secure.',
  processing: 'Stripe is processing the payment. Poll again or wait for webhook confirmation.',
  succeeded: 'The payment is complete. Funds will settle per your Stripe payout schedule.',
  canceled: 'The payment was cancelled. A new checkout session is required for the customer to retry.',
};

const formatStatus = (status) => status?.replaceAll('_', ' ');

const formatAmount = (amount, currency = 'usd') => {
  if (typeof amount !== 'number') {
    return null;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount / 100);
};

function PaymentResultPage({ variant = 'auto' }) {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [status, setStatus] = useState(variant === 'error' ? 'error' : 'idle');
  const [details, setDetails] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    if (variant === 'error') {
      setStatus('error');
      setErrorMessage(location.state?.errorMessage || 'The payment was cancelled or rejected by the issuing bank.');
      return;
    }

    const paymentIntentId = searchParams.get('payment_intent');

    if (!paymentIntentId) {
      setStatus('missing');
      return;
    }

    let isMounted = true;
    const abortController = new AbortController();

    const verifyPayment = async () => {
      try {
        setStatus('loading');
        const response = await confirmPaymentIntent(paymentIntentId, abortController.signal);

        if (!isMounted) {
          return;
        }

        setDetails(response);
        const nextState = response?.status === 'succeeded' ? 'succeeded' : response?.status === 'processing' ? 'processing' : 'error';
        setStatus(nextState);

        if (nextState === 'error') {
          setErrorMessage(
            statusDescriptions[response?.status] || 'Stripe returned an unexpected status for this PaymentIntent.',
          );
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const fallback =
          error?.response?.data?.details?.message ||
          error?.response?.data?.message ||
          error.message ||
          'Unable to verify the PaymentIntent.';
        setErrorMessage(fallback);
        setStatus('error');
      }
    };

    verifyPayment();

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [location.state, searchParams, variant]);

  const presentation = useMemo(() => {
    const base = stateMap[status] ?? stateMap.loading;

    if (status === 'error' && errorMessage) {
      return { ...base, message: errorMessage };
    }

    return base;
  }, [status, errorMessage]);

  const paymentIntentId = details?.paymentIntentId ?? searchParams.get('payment_intent');
  const rawStatus = details?.status;
  const formattedAmount = formatAmount(details?.amount, details?.currency);
  const lastPaymentError = details?.lastPaymentError?.message || (status === 'error' ? errorMessage : null);

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.25),_transparent_60%)]" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <header className="space-y-6">
          <div className="inline-flex items-center gap-3 text-sm font-semibold text-slate-200">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500 text-base font-bold text-white shadow-lg shadow-indigo-500/40">
              S
            </span>
            <span>Samuel Aberra · Payments Lab</span>
          </div>
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-300">Payment status</p>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">PaymentIntent outcome</h1>
            <p className="max-w-2xl text-base text-slate-300">
              We use the PaymentIntent identifier returned by Stripe to verify the latest state directly from the backend.
              This keeps the UI aligned with the canonical source of truth after 3D Secure or other authentication flows.
            </p>
          </div>
        </header>

        <main className="mt-12 grid flex-1 gap-8 lg:grid-cols-[minmax(0,480px)_1fr]">
          <section className="space-y-8 rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-slate-100 backdrop-blur">
            <StatusMessage variant={presentation.variant} title={presentation.title} message={presentation.message} />

            <div className="grid gap-2 text-sm text-slate-600">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/40 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
              >
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 111.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z"
                    clipRule="evenodd"
                  />
                </svg>
                Return to checkout
              </Link>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Next steps</h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>Monitor webhooks to capture asynchronous payment state changes.</li>
                <li>
                  Sync this result back to your order system or CRM so downstream teams have real-time visibility.
                </li>
                <li>Trigger fulfilment workflows once the PaymentIntent succeeds.</li>
              </ul>
            </div>
          </section>

          <aside className="space-y-6 rounded-3xl bg-white/90 p-6 shadow-2xl shadow-slate-900/15 ring-1 ring-slate-100 backdrop-blur">
            <h2 className="text-lg font-semibold text-slate-900">Payment intent details</h2>
            <dl className="space-y-4 text-sm text-slate-600">
              <div className="flex flex-col gap-1 rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-500">PaymentIntent ID</dt>
                <dd className="font-mono text-sm text-slate-800">{paymentIntentId ?? 'N/A'}</dd>
              </div>
              <div className="flex flex-col gap-1 rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Stripe status</dt>
                <dd className="font-medium text-slate-800">{formatStatus(rawStatus ?? status)}</dd>
                <p className="text-xs text-slate-500">{statusDescriptions[rawStatus] ?? 'Review the Stripe Dashboard for the canonical source of truth.'}</p>
              </div>
              {formattedAmount ? (
                <div className="flex flex-col gap-1 rounded-2xl bg-slate-50 p-4">
                  <dt className="text-xs uppercase tracking-wide text-slate-500">Amount</dt>
                  <dd className="font-medium text-slate-800">{formattedAmount}</dd>
                  {details?.customerEmail ? (
                    <p className="text-xs text-slate-500">Receipt sent to {details.customerEmail}.</p>
                  ) : null}
                </div>
              ) : null}
              {lastPaymentError ? (
                <div className="flex flex-col gap-1 rounded-2xl bg-rose-50/80 p-4 text-rose-700">
                  <dt className="text-xs uppercase tracking-wide text-rose-600">Latest error message</dt>
                  <dd className="text-sm leading-5">{lastPaymentError}</dd>
                </div>
              ) : null}
            </dl>

            <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
              Tip: Add your webhook handler to keep internal systems aligned with the PaymentIntent lifecycle — the
              backend service already exposes a secure endpoint ready for production hardening.
            </div>
          </aside>
        </main>

        <footer className="mt-12 border-t border-white/10 pt-6 text-xs text-slate-400">
          Need to share this demo? Export the accompanying Postman collection or deploy the backend to your preferred
          hosting provider.
        </footer>
      </div>
    </div>
  );
}

PaymentResultPage.propTypes = {
  variant: PropTypes.oneOf(['auto', 'error']),
};

export default PaymentResultPage;
