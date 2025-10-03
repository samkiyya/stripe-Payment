import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { StatusMessage } from './StatusMessage';

const headings = {
  idle: {
    title: 'No payment attempts yet',
    message: 'Submit the secure payment form to see live status updates here.',
    variant: 'info',
  },
  processing: {
    title: 'Payment is processing',
    message: 'Stripe is working with the issuing bank. This can take a few minutes for certain payment methods.',
    variant: 'info',
  },
  succeeded: {
    title: 'Payment confirmed',
    message: 'Funds have been captured successfully. Customers receive an email receipt automatically.',
    variant: 'success',
  },
  failed: {
    title: 'Payment failed',
    message: 'The issuing bank rejected the payment. Ask the customer to retry with another card or contact their bank.',
    variant: 'error',
  },
  action_required: {
    title: 'Additional authentication required',
    message: 'Stripe needs the card holder to complete 3D Secure or another verification step.',
    variant: 'warning',
  },
};

export const PaymentStatusPanel = ({ result }) => {
  const state = headings[result?.status] ?? headings.idle;
  const action = (() => {
    if (!result?.paymentIntentId) {
      return null;
    }

    if (result?.status === 'failed') {
      return (
        <Link
          to="/payment-error"
          state={{ errorMessage: result?.message }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 transition hover:text-indigo-400"
        >
          View failure page
          <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M12.293 3.293a1 1 0 011.414 0l4 4a1 1 0 01-.293 1.707l-4 4a1 1 0 01-1.414-1.414L14.586 9H4a1 1 0 010-2h10.586l-2.293-2.293a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
          </Link>
      );
    }

    return (
      <Link
        to={`/payment-complete?payment_intent=${result.paymentIntentId}`}
        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 transition hover:text-indigo-400"
      >
        View detailed timeline
        <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M12.293 3.293a1 1 0 011.414 0l4 4a1 1 0 01-.293 1.707l-4 4a1 1 0 01-1.414-1.414L14.586 9H4a1 1 0 010-2h10.586l-2.293-2.293a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </Link>
    );
  })();

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white/70 p-6 shadow-sm backdrop-blur">
      <h3 className="text-base font-semibold text-slate-900">Payment status</h3>
      <p className="text-sm text-slate-500">Live updates from Stripe as the PaymentIntent progresses.</p>
      <StatusMessage
        variant={state.variant}
        title={result?.heading ?? state.title}
        message={result?.message ?? state.message}
        action={action}
      />
      {result?.paymentIntentId ? (
        <dl className="grid gap-2 text-sm text-slate-600">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
            <dt className="font-medium text-slate-500">PaymentIntent ID</dt>
            <dd className="font-mono text-xs uppercase tracking-wide text-slate-700">{result.paymentIntentId}</dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
};

PaymentStatusPanel.propTypes = {
  result: PropTypes.shape({
    status: PropTypes.string,
    heading: PropTypes.string,
    message: PropTypes.string,
    paymentIntentId: PropTypes.string,
  }),
};
