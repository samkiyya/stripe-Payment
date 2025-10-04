import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { StatusMessage } from '../components/StatusMessage';
import { getCheckoutSession } from '../services/paymentApi';
import { describeApiError } from '../utils/httpError';

const statusConfig = {
  loading: {
    title: 'Confirming your payment',
    message: 'Checking Stripe for the latest Checkout Session details. This only takes a moment.',
    variant: 'info',
  },
  success: {
    title: 'Payment complete',
    message: 'Stripe marked this Checkout Session as paid. A receipt has been emailed to the customer.',
    variant: 'success',
  },
  processing: {
    title: 'Payment processing',
    message: 'The payment is still processing. You will receive a confirmation email once it completes.',
    variant: 'info',
  },
  missing: {
    title: 'Missing session identifier',
    message: 'No session reference was supplied. Return to checkout and create a new payment.',
    variant: 'warning',
  },
  error: {
    title: 'Unable to verify session',
    message: 'We could not retrieve the Checkout Session. Please retry or contact support.',
    variant: 'error',
  },
};

const formatCurrency = (amount, currency) => {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '—';
  }

  try {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: (currency || 'USD').toUpperCase(),
      minimumFractionDigits: 2,
    }).format(amount / 100);
  } catch (error) {
    console.warn('Unable to format currency for checkout success page', error);
    return `${(amount / 100).toFixed(2)} ${currency}`;
  }
};

function CheckoutSuccessPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading');
  const [sessionSummary, setSessionSummary] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    const sessionId = searchParams.get('session_id');

    if (!sessionId) {
      setStatus('missing');
      return;
    }

    let isMounted = true;
    const abortController = new AbortController();

    const fetchSession = async () => {
      setStatus('loading');
      try {
        const response = await getCheckoutSession(sessionId, { signal: abortController.signal });

        if (!isMounted) {
          return;
        }

        setSessionSummary(response);

        if (response?.paymentStatus === 'paid') {
          setStatus('success');
        } else if (response?.paymentStatus === 'unpaid' || response?.paymentStatus === 'no_payment_required') {
          setStatus('processing');
        } else {
          setStatus('error');
          setErrorMessage(`Unexpected payment status: ${response?.paymentStatus || 'unknown'}`);
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setStatus('error');
        setErrorMessage(describeApiError(error, 'Unable to retrieve the Checkout Session.'));
      }
    };

    fetchSession();

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [searchParams]);

  const presentation = useMemo(() => {
    if (status === 'error' && errorMessage) {
      return { ...statusConfig.error, message: errorMessage };
    }

    return statusConfig[status] ?? statusConfig.loading;
  }, [status, errorMessage]);

  const amountDisplay = formatCurrency(sessionSummary?.amountTotal, sessionSummary?.currency);
  const createdDate = sessionSummary?.createdAt ? new Date(sessionSummary.createdAt) : null;
  const expiresDate = sessionSummary?.expiresAt ? new Date(sessionSummary.expiresAt) : null;

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.22),_transparent_60%)]" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <header className="space-y-6">
          <div className="inline-flex items-center gap-3 text-sm font-semibold text-emerald-200">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-base font-bold text-white shadow-lg shadow-emerald-500/40">
              ✓
            </span>
            <span>Stripe Checkout · Confirmation</span>
          </div>
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-300">Payment successful</p>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">Thanks for your payment</h1>
            <p className="max-w-2xl text-base text-slate-300">
              We verified your Checkout Session directly with Stripe. Download this confirmation or return to the store to
              continue exploring other offerings.
            </p>
          </div>
        </header>

        <main className="mt-12 grid flex-1 gap-8 lg:grid-cols-[minmax(0,480px)_1fr]">
          <section className="space-y-8 rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-slate-100 backdrop-blur">
            <StatusMessage variant={presentation.variant} title={presentation.title} message={presentation.message} />

            <div className="grid gap-3 text-sm text-slate-600">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/40 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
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
              <a
                href="https://dashboard.stripe.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
              >
                View in Stripe Dashboard
              </a>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Next steps</h2>
              <ul className="mt-3 space-y-2">
                <li>Send fulfilment instructions to the relevant team or system.</li>
                <li>Reference the session identifier below when talking to customer support.</li>
                <li>
                  Subscribe to webhooks for production resilience—Stripe will notify you if the payment state changes.
                </li>
              </ul>
            </div>
          </section>

          <aside className="space-y-6 rounded-3xl bg-white/90 p-6 shadow-2xl shadow-slate-900/15 ring-1 ring-slate-100 backdrop-blur">
            <h2 className="text-lg font-semibold text-slate-900">Checkout session summary</h2>
            <dl className="space-y-4 text-sm text-slate-600">
              <div className="flex flex-col gap-1 rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Session ID</dt>
                <dd className="font-mono text-sm text-slate-800">{sessionSummary?.sessionId ?? '—'}</dd>
              </div>
              <div className="flex flex-col gap-1 rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Payment status</dt>
                <dd className="font-medium text-slate-800">{sessionSummary?.paymentStatus ?? '—'}</dd>
                <p className="text-xs text-slate-500">
                  Stripe reports this as the canonical payment status for the Checkout Session.
                </p>
              </div>
              <div className="flex flex-col gap-1 rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Amount</dt>
                <dd className="font-medium text-slate-800">{amountDisplay}</dd>
                {sessionSummary?.customerEmail ? (
                  <p className="text-xs text-slate-500">Receipt sent to {sessionSummary.customerEmail}.</p>
                ) : null}
              </div>
              {sessionSummary?.paymentIntent?.id ? (
                <div className="flex flex-col gap-1 rounded-2xl bg-slate-50 p-4">
                  <dt className="text-xs uppercase tracking-wide text-slate-500">PaymentIntent ID</dt>
                  <dd className="font-mono text-sm text-slate-800">{sessionSummary.paymentIntent.id}</dd>
                  <p className="text-xs text-slate-500">Status: {sessionSummary.paymentIntent.status ?? 'unknown'}.</p>
                </div>
              ) : null}
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <span className="block font-semibold uppercase tracking-wide text-slate-500">Created</span>
                  <span className="mt-1 block text-slate-700">
                    {createdDate ? createdDate.toLocaleString() : '—'}
                  </span>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <span className="block font-semibold uppercase tracking-wide text-slate-500">Expires</span>
                  <span className="mt-1 block text-slate-700">
                    {expiresDate ? expiresDate.toLocaleString() : '—'}
                  </span>
                </div>
              </div>
            </dl>

            <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
              Remember to store the session identifier in your own systems for reconciliation and audit trails.
            </div>
          </aside>
        </main>

        <footer className="mt-12 border-t border-white/10 pt-6 text-xs text-slate-400">
          Built for Stripe demos — customise this page with your own branding and fulfilment workflow.
        </footer>
      </div>
    </div>
  );
}

export default CheckoutSuccessPage;
