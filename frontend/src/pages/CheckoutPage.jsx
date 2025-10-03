import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import StripeWrapper from '../components/StripeWrapper';
import { StatusMessage } from '../components/StatusMessage';
import { appConfig } from '../config/appConfig';
import { getStripeEnvironment } from '../utils/stripeEnvironment';

const plans = [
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

const formatDisplayPrice = (amount) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(amount / 100);

const PlanCard = ({ plan, isSelected, onSelect }) => (
  <label
    key={plan.id}
    className={clsx(
      'group relative flex cursor-pointer flex-col gap-3 rounded-2xl border bg-white/90 p-4 shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400',
      isSelected
        ? 'border-indigo-400/70 shadow-lg shadow-indigo-500/30'
        : 'border-slate-200 hover:border-indigo-400/60 hover:shadow-md hover:shadow-indigo-500/15',
    )}
  >
    <input
      type="radio"
      name="plan"
      value={plan.id}
      checked={isSelected}
      onChange={() => onSelect(plan.id)}
      className="sr-only"
    />
    <div className="flex items-center justify-between">
      <div>
  <p className="text-sm font-semibold uppercase tracking-wide text-indigo-400">{plan.badge}</p>
        <p className="mt-1 text-lg font-semibold text-slate-900">{plan.name}</p>
      </div>
      <p className="text-base font-semibold text-slate-900">{formatDisplayPrice(plan.price)}</p>
    </div>
    <p className="text-sm text-slate-600">{plan.description}</p>
    <ul className="mt-2 space-y-2 text-sm text-slate-500">
      {plan.features.map((feature) => (
        <li key={feature} className="flex items-start gap-2">
          <svg
            className="mt-0.5 h-4 w-4 text-indigo-400"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.78-9.97a.75.75 0 00-1.06-1.06L9 10.69 7.28 8.97a.75.75 0 10-1.06 1.06l2.25 2.25a.75.75 0 001.06 0l4.25-4.25z"
              clipRule="evenodd"
            />
          </svg>
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  </label>
);

PlanCard.propTypes = {
  plan: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    price: PropTypes.number.isRequired,
    badge: PropTypes.string,
    features: PropTypes.arrayOf(PropTypes.string).isRequired,
  }).isRequired,
  isSelected: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
};

function CheckoutPage() {
  const [selectedPlanId, setSelectedPlanId] = useState(plans[1].id);
  const [quantity, setQuantity] = useState(1);
  const [customerEmail, setCustomerEmail] = useState('');
  const [purchase, setPurchase] = useState(null);

  const stripeEnvironment = useMemo(() => getStripeEnvironment(appConfig.stripePublishableKey), []);
  const hasValidStripeKey = appConfig.stripePublishableKey && stripeEnvironment.mode !== 'unknown';

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.id === selectedPlanId) ?? plans[0],
    [selectedPlanId],
  );

  const estimatedDisplayTotal = formatDisplayPrice(selectedPlan.price * quantity);

  const handleSubmit = (event) => {
    event.preventDefault();
    setPurchase({
      items: [{ id: selectedPlanId, quantity }],
      customerEmail: customerEmail.trim() || undefined,
    });
  };

  const handleResetCheckout = () => {
    setPurchase(null);
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.25),_transparent_60%)]" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex items-center gap-3 text-sm font-semibold text-slate-200">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500 text-base font-bold text-white shadow-lg shadow-indigo-500/40">
                  S
                </span>
                <span>Samuel Aberra · Payments Lab</span>
              </div>
              <p className="text-xs text-slate-400 sm:text-right">
                End-to-end payments with SCA, automatic receipt delivery, and webhook-ready status tracking.
              </p>
            </div>
          <div className="space-y-5">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-300">Stripe payments</p>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">Production-ready checkout sandbox</h1>
            <p className="max-w-3xl text-base text-slate-300">
              Configure an order, generate a PaymentIntent from the backend, and finalise the payment securely with
              Stripe&apos;s PaymentElement. Pricing logic is validated server-side to prevent tampering, and status updates
              stream in real time.
            </p>
            {purchase ? (
              <button
                type="button"
                onClick={handleResetCheckout}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 transition hover:text-white"
              >
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M3.172 7.172a4 4 0 015.656-5.656l.707.707a4.002 4.002 0 015.657 5.657l-1.76 1.758a.75.75 0 01-1.244-.27 1.5 1.5 0 00-2.058-.918l-.003.002-3.075 1.281 1.28-3.075.003-.005a1.5 1.5 0 00-.918-2.058.75.75 0 01-.27-1.244l1.76-1.76a2.5 2.5 0 10-3.536 3.536l.008.006.533.533a.75.75 0 11-1.06 1.06l-.534-.534-.005-.004z"
                    clipRule="evenodd"
                  />
                  <path d="M15.536 10.464a.75.75 0 011.06 0l.707.708a4 4 0 01-5.656 5.656l-.707-.707a4.002 4.002 0 01-5.657-5.657l1.76-1.758a.75.75 0 011.243.27 1.5 1.5 0 002.059.918l.003-.002 3.075-1.281-1.28 3.075-.003.005a1.5 1.5 0 00.918 2.058.75.75 0 01.27 1.244l-1.76 1.76a2.5 2.5 0 103.536-3.536l-.008-.006-.533-.533a.75.75 0 111.06-1.06l.534.534.005.004z" />
                </svg>
                Start a new configuration
              </button>
            ) : null}
          </div>
        </header>

        <main className="mt-12 grid flex-1 gap-8 xl:grid-cols-[minmax(0,420px)_1fr]">
          <section className="space-y-8 rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-slate-100 backdrop-blur">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">Configure order</h2>
              <p className="text-sm text-slate-600">
                Select a plan, adjust seat counts, and include an optional customer email for receipts.
              </p>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              <fieldset className="space-y-4">
                <legend className="text-sm font-medium text-slate-700">Plan</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  {plans.map((plan) => (
                    <PlanCard key={plan.id} plan={plan} isSelected={plan.id === selectedPlanId} onSelect={setSelectedPlanId} />
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700" htmlFor="quantity">
                    Quantity
                  </label>
                  <div className="relative">
                    <input
                      id="quantity"
                      type="number"
                      min={1}
                      step={1}
                      value={quantity}
                      onChange={(event) =>
                        setQuantity(Math.max(1, Number.parseInt(event.target.value, 10) || 1))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs uppercase tracking-wide text-slate-400">
                      seats
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700" htmlFor="email">
                    Customer email <span className="text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    inputMode="email"
                    value={customerEmail}
                    onChange={(event) => setCustomerEmail(event.target.value)}
                    placeholder="jenny.rosen@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900">Estimated total</span>
                  <span className="text-base font-semibold text-indigo-500">{estimatedDisplayTotal}</span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Final pricing is computed on the backend to guard against client-side tampering.
                </p>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/40 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
              >
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M2.293 5.293a1 1 0 011.414 0L9 10.586l4.293-4.293a1 1 0 111.414 1.414L10.414 12l4.293 4.293a1 1 0 01-1.414 1.414L9 13.414l-4.293 4.293a1 1 0 01-1.414-1.414L7.586 12 3.293 7.707a1 1 0 010-1.414z" />
                </svg>
                Initialise secure checkout
              </button>
            </form>

            {hasValidStripeKey ? null : (
              <StatusMessage
                variant="warning"
                title="Stripe credentials required"
                message="Provide a valid publishable key via VITE_STRIPE_PUBLISHABLE_KEY to activate the payment form and complete checkout."
              />
            )}
          </section>

          <section className="rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/15 ring-1 ring-slate-100 backdrop-blur">
            <StripeWrapper purchase={purchase} />
          </section>
        </main>

        <footer className="mt-12 border-t border-white/10 pt-6 text-xs text-slate-400">
          Stripe integration demo crafted by Samuel Aberra — inspect the backend services for pricing logic, env
          validation, and webhook handlers.
        </footer>
      </div>
    </div>
  );
}

export default CheckoutPage;
