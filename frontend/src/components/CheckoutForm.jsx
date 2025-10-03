import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import PropTypes from 'prop-types';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatusMessage } from './StatusMessage';

const formatAmount = (amount, currency) => {
  if (typeof amount !== 'number') {
    return null;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: (currency || 'usd').toUpperCase(),
  }).format(amount / 100);
};

const CheckoutForm = ({ paymentIntentMeta, onPaymentResult }) => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [status, setStatus] = useState('idle');
  const [statusMessage, setStatusMessage] = useState(null);

  const amount = useMemo(
    () => formatAmount(paymentIntentMeta?.amount, paymentIntentMeta?.currency),
    [paymentIntentMeta?.amount, paymentIntentMeta?.currency],
  );

  const emitResult = (payload) => {
    if (typeof onPaymentResult === 'function') {
      onPaymentResult(payload);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setStatus('processing');
    setStatusMessage('Processing payment with Stripe…');

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: {
        return_url: `${window.location.origin}/payment-complete`,
      },
    });

    if (error) {
      const message = error.message || 'The payment could not be completed.';
      setStatus('error');
      setStatusMessage(message);
      emitResult({ status: 'failed', heading: 'Payment failed', message });
      navigate('/payment-error', { replace: true, state: { errorMessage: message } });
      return;
    }

    if (paymentIntent?.status === 'succeeded') {
      const message = 'Payment succeeded. A receipt will be emailed shortly.';
      setStatus('succeeded');
      setStatusMessage(message);
      emitResult({
        status: 'succeeded',
        heading: 'Payment confirmed',
        message,
        paymentIntentId: paymentIntent.id,
      });
      navigate(`/payment-complete?payment_intent=${paymentIntent.id}`, { replace: true });
      return;
    }

    if (paymentIntent?.status === 'processing') {
      const message = 'Payment is processing. We will update you once it completes.';
      setStatus('info');
      setStatusMessage(message);
      emitResult({ status: 'processing', heading: 'Payment processing', message });
      navigate(`/payment-complete?payment_intent=${paymentIntent.id}`, { replace: true });
      return;
    }

    const fallbackMessage = 'Payment requires additional action. Please follow any prompts from your bank.';
    setStatus('info');
    setStatusMessage(fallbackMessage);
    emitResult({ status: 'action_required', heading: 'Action required', message: fallbackMessage });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Enter payment details</h2>
          {amount ? <span className="text-sm font-medium text-slate-500">Total due · {amount}</span> : null}
        </div>
        {paymentIntentMeta?.paymentIntentId ? (
          <p className="text-xs uppercase tracking-wide text-slate-400">PaymentIntent ID · {paymentIntentMeta.paymentIntentId}</p>
        ) : (
          <p className="text-sm text-slate-600">Your card details are encrypted and sent directly to Stripe.</p>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
        <PaymentElement id="payment-element" options={{ layout: 'tabs' }} />
      </div>

      <button
        type="submit"
        disabled={!stripe || status === 'processing'}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
      >
        {status === 'processing' ? 'Processing…' : 'Confirm secure payment'}
      </button>

      {statusMessage ? (
        <StatusMessage
          variant={status === 'succeeded' ? 'success' : status === 'error' ? 'error' : 'info'}
          title={status === 'succeeded' ? 'Payment succeeded' : status === 'error' ? 'Payment failed' : 'Payment update'}
          message={statusMessage}
        />
      ) : null}
    </form>
  );
};

CheckoutForm.propTypes = {
  paymentIntentMeta: PropTypes.shape({
    paymentIntentId: PropTypes.string,
    amount: PropTypes.number,
    currency: PropTypes.string,
  }),
  onPaymentResult: PropTypes.func,
};

export default CheckoutForm;
