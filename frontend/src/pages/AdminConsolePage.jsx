import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import HostedCheckoutPanel from '../components/HostedCheckoutPanel';
import { createCheckoutSession } from '../services/paymentApi';
import { describeApiError } from '../utils/httpError';
import { StatusMessage } from '../components/StatusMessage';

const SUPPORTED_CURRENCIES = [
  { code: 'USD', label: 'USD — United States Dollar' },
  { code: 'GBP', label: 'GBP — British Pound Sterling' },
  { code: 'EUR', label: 'EUR — Euro' },
];

const sanitizeMetadata = (metadata) => {
  if (!metadata || typeof metadata !== 'object') {
    return {};
  }

  return Object.entries(metadata).reduce((accumulator, [key, value]) => {
    if (value === undefined || value === null) {
      return accumulator;
    }

    const stringValue = String(value).trim();
    if (stringValue.length === 0) {
      return accumulator;
    }

    accumulator[key] = stringValue;
    return accumulator;
  }, {});
};

const parseAmountInput = (value) => {
  if (typeof value !== 'string') {
    return null;
  }

  const cleaned = value.replace(/,/g, '').trim();

  if (cleaned.length === 0) {
    return null;
  }

  const normalized = cleaned.startsWith('.') ? `0${cleaned}` : cleaned;

  if (!/^\d*(\.\d{0,2})?$/.test(normalized)) {
    return null;
  }

  const amount = Math.round(Number.parseFloat(normalized) * 100);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return amount;
};

const formatCurrency = (amount, currency) => {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '—';
  }

  try {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
    }).format(amount / 100);
  } catch (error) {
    console.warn('Unable to format currency', error);
    return `${(amount / 100).toFixed(2)} ${currency}`;
  }
};

function AdminConsolePage() {
  const [itemName, setItemName] = useState('Custom payment');
  const [itemDescription, setItemDescription] = useState('');
  const [currency, setCurrency] = useState(SUPPORTED_CURRENCIES[0].code);
  const [amountInput, setAmountInput] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customerEmail, setCustomerEmail] = useState('');
  const [orderId, setOrderId] = useState('');
  const [clientId, setClientId] = useState('');
  const [sessionState, setSessionState] = useState({ data: null, error: null, isLoading: false });
  const [clipboardNotice, setClipboardNotice] = useState(null);

  const customAmount = useMemo(() => parseAmountInput(amountInput), [amountInput]);
  const isAmountValid = customAmount !== null && customAmount > 0;

  const metadataOverrides = useMemo(
    () =>
      sanitizeMetadata({
        source: 'admin-console-manual',
        orderId,
        clientId,
      }),
    [clientId, orderId],
  );

  const checkoutMetadata = useMemo(() => {
    const enriched = {
      ...metadataOverrides,
      itemName: itemName.trim() || 'Custom payment',
      itemCurrency: currency.toUpperCase(),
    };

    if (itemDescription.trim()) {
      enriched.itemDescription = itemDescription.trim();
    }

    return sanitizeMetadata(enriched);
  }, [currency, itemDescription, itemName, metadataOverrides]);

  const lineItemConfig = useMemo(
    () => ({
      customAmount: customAmount ?? undefined,
      currency,
      quantity,
      name: itemName.trim() || 'Custom payment',
      description: itemDescription.trim(),
      adjustableQuantity: {
        enabled: true,
        minimum: 1,
        maximum: Math.max(quantity, 10),
      },
    }),
    [customAmount, currency, itemDescription, itemName, quantity],
  );

  const estimatedDisplayTotal = useMemo(() => {
    if (!isAmountValid) {
      return '—';
    }

    return formatCurrency(customAmount * quantity, currency);
  }, [customAmount, currency, isAmountValid, quantity]);

  const handleCopyToClipboard = async (value) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      setClipboardNotice('Clipboard access unavailable. Copy this link manually.');
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setClipboardNotice('Checkout URL copied to clipboard.');
      setTimeout(() => setClipboardNotice(null), 2500);
    } catch (error) {
      console.warn('Clipboard write failed', error);
      setClipboardNotice('Unable to copy automatically. Please copy manually.');
    }
  };

  const handleCreateCheckoutSession = async () => {
    setClipboardNotice(null);
    setSessionState({ data: null, error: null, isLoading: true });

    if (!isAmountValid) {
      setSessionState({ data: null, error: 'Enter a valid amount before creating a Checkout Session.', isLoading: false });
      return;
    }

    try {
      const payload = {
        items: [
          {
            customAmount,
            currency,
            quantity,
            name: lineItemConfig.name,
            description: lineItemConfig.description || undefined,
            adjustableQuantity: lineItemConfig.adjustableQuantity,
          },
        ],
        customerEmail: customerEmail.trim() || undefined,
        metadata: Object.keys(checkoutMetadata).length ? checkoutMetadata : undefined,
        shippingAddressCollection: ['GB'],
        billingAddressCollection: 'required',
      };

      const session = await createCheckoutSession(payload);
      setSessionState({ data: session, error: null, isLoading: false });
    } catch (error) {
      setSessionState({ data: null, error: describeApiError(error, 'Unable to create Checkout Session.'), isLoading: false });
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.18),_transparent_60%)]" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-6">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.3em] text-sky-200/80">
            <span>Stripe admin console</span>
            <Link to="/" className="font-semibold text-indigo-200 underline underline-offset-4 hover:text-white">
              Back to checkout playground
            </Link>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">Operate hosted payment flows</h1>
          <p className="max-w-3xl text-base text-slate-300">
            Generate Payment Links and one-off Checkout Sessions with production-ready defaults. Every action is backed by
            server-side pricing controls and Joi validation so marketing, support, and finance teams can move quickly without
            compromising compliance.
          </p>
        </header>

        <main className="mt-12 grid flex-1 gap-10 lg:grid-cols-[minmax(0,360px)_1fr]">
          <aside className="space-y-8 text-sm text-slate-200">
            <section className="rounded-3xl border border-slate-200/10 bg-white/5 p-6 shadow-xl shadow-slate-950/20 backdrop-blur">
              <h2 className="text-lg font-semibold text-white">Payment Link playbook</h2>
              <ol className="mt-4 space-y-3 text-slate-300">
                <li>1. Decide the product name, server-backed price, currency, quantity, and optional metadata.</li>
                <li>2. Log into the Stripe Dashboard with appropriate permissions for hosted links.</li>
                <li>
                  3. Use this console to generate the link, or create one manually in Stripe while aligning metadata (order ID,
                  client ID).
                </li>
                <li>4. Enable optional settings as needed: email collection, shipping/tax, adjustable quantity.</li>
                <li>5. Save the link URL and distribute it through your channel (email, chat, QR, etc.).</li>
                <li>6. Stripe hosts the payment page; monitor completion in the Dashboard and via receipts.</li>
                <li>7. Confirm payment in your system and trigger fulfilment or provisioning.</li>
                <li>8. If required, send refunds, manual receipts, or follow up on failed payments.</li>
              </ol>
            </section>

            <section className="rounded-3xl border border-slate-200/10 bg-white/5 p-6 shadow-xl shadow-slate-950/20 backdrop-blur">
              <h2 className="text-lg font-semibold text-white">Checkout Session checklist</h2>
              <ol className="mt-4 space-y-3 text-slate-300">
                <li>1. Capture deal context: amount, currency, email, description, success/cancel URLs.</li>
                <li>2. Create a session with our backend (`POST /payments/checkout-session`) to obtain the hosted URL.</li>
                <li>3. Send or redirect the client to the URL to collect payment on Stripe Checkout.</li>
                <li>4. Listen for `checkout.session.completed` via webhooks and verify the PaymentIntent status.</li>
                <li>5. Persist the outcome (order status, transaction ID, customer info) in your database.</li>
                <li>6. Deliver confirmations/receipts and kick off fulfilment workflows automatically.</li>
                <li>7. Re-issue sessions for expired/abandoned carts using this console or the API.</li>
                <li>8. Reconcile payouts and settlements regularly through Stripe reporting.</li>
              </ol>
            </section>
          </aside>

          <section className="space-y-8">
            <div className="rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-slate-100 backdrop-blur">
              <div className="space-y-2">
                <h2 className="text-lg font-semibold text-slate-900">Configure payment context</h2>
                <p className="text-sm text-slate-600">
                  Define the payment details, quantity, and optional customer identifiers. These values feed both Payment Links
                  and Checkout Sessions.
                </p>
              </div>

              <div className="mt-6 space-y-6">
                <fieldset className="space-y-4">
                  <legend className="text-sm font-medium text-slate-700">Payment details</legend>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700" htmlFor="admin-item-name">
                        Payment name
                      </label>
                      <input
                        id="admin-item-name"
                        type="text"
                        value={itemName}
                        onChange={(event) => setItemName(event.target.value)}
                        placeholder="Custom consultation"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700" htmlFor="admin-amount">
                        Amount
                      </label>
                      <input
                        id="admin-amount"
                        type="text"
                        inputMode="decimal"
                        placeholder="199.00"
                        value={amountInput}
                        onChange={(event) => setAmountInput(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      />
                      <p className="text-xs text-slate-500">Enter the total price per unit using major currency units (e.g. 199.00).</p>
                    </div>
                  </div>
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700" htmlFor="admin-currency">
                      Currency
                    </label>
                    <select
                      id="admin-currency"
                      value={currency}
                      onChange={(event) => setCurrency(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    >
                      {SUPPORTED_CURRENCIES.map((currencyOption) => (
                        <option key={currencyOption.code} value={currencyOption.code}>
                          {currencyOption.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700" htmlFor="admin-quantity">
                      Quantity
                    </label>
                    <div className="relative">
                      <input
                        id="admin-quantity"
                        type="number"
                        min={1}
                        step={1}
                        value={quantity}
                        onChange={(event) => setQuantity(Math.max(1, Number.parseInt(event.target.value, 10) || 1))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs uppercase tracking-wide text-slate-400">
                        units
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700" htmlFor="admin-email">
                      Customer email <span className="text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      inputMode="email"
                      value={customerEmail}
                      onChange={(event) => setCustomerEmail(event.target.value)}
                      placeholder="jenny.rosen@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700" htmlFor="admin-description">
                    Description <span className="text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    id="admin-description"
                    rows={3}
                    value={itemDescription}
                    onChange={(event) => setItemDescription(event.target.value)}
                    placeholder="Share context that should surface on the hosted payment page."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700" htmlFor="admin-order-id">
                      Order ID <span className="text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="admin-order-id"
                      type="text"
                      value={orderId}
                      onChange={(event) => setOrderId(event.target.value)}
                      placeholder="ORD-2025-1001"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700" htmlFor="admin-client-id">
                      Client ID <span className="text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="admin-client-id"
                      type="text"
                      value={clientId}
                      onChange={(event) => setClientId(event.target.value)}
                      placeholder="CUST-8891"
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
                    The backend enforces rounding and validation. Metadata travels with the link/session for downstream reconciliation.
                  </p>
                </div>
              </div>
            </div>

            <section className="space-y-8">
              <div className="rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-slate-100 backdrop-blur">
                <div className="flex flex-col gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">Secure</p>
                    <h3 className="text-lg font-semibold text-slate-900">Stripe Payment Link generator</h3>
                  </div>
                  <p className="text-sm text-slate-600">
                    Generate Payment Links with bespoke pricing, metadata, and redirect behaviour. Share manually or distribute via QR code for instant payments.
                  </p>
                </div>

                <div className="mt-4">
                  <HostedCheckoutPanel
                    item={lineItemConfig}
                    customerEmail={customerEmail.trim() || undefined}
                    metadataOverrides={metadataOverrides}
                  />
                </div>
              </div>

              <div className="rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-slate-100 backdrop-blur">
                <div className="flex flex-col gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-400">On-demand</p>
                    <h3 className="text-lg font-semibold text-slate-900">Checkout Session generator</h3>
                  </div>
                  <p className="text-sm text-slate-600">
                    Spin up a one-off hosted Checkout Session for manual deals. Share the URL with a client or test flows without touching the Dashboard.
                  </p>
                </div>

                <div className="mt-4 space-y-4">
                  <button
                    type="button"
                    onClick={handleCreateCheckoutSession}
                    disabled={sessionState.isLoading || !isAmountValid}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/40 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {sessionState.isLoading ? 'Creating Checkout Session…' : 'Create Checkout Session URL'}
                  </button>

                  {!isAmountValid ? (
                    <StatusMessage
                      variant="warning"
                      title="Amount required"
                      message="Enter a positive amount using the amount field above to generate a Checkout Session."
                    />
                  ) : null}

                  {sessionState.error ? (
                    <StatusMessage variant="error" title="Checkout Session error" message={sessionState.error} />
                  ) : null}

                  {sessionState.data?.checkoutUrl ? (
                    <StatusMessage
                      variant="success"
                      title="Checkout Session ready"
                      message="Share this URL with the client or open it in a new tab to test the hosted experience."
                      action={
                        <div className="flex flex-wrap gap-3">
                          <a
                            href={sessionState.data.checkoutUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-600 transition hover:border-emerald-300 hover:text-emerald-700"
                          >
                            Open checkout
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyToClipboard(sessionState.data.checkoutUrl)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-700"
                          >
                            Copy URL
                          </button>
                        </div>
                      }
                      footer={
                        checkoutMetadata && Object.keys(checkoutMetadata).length ? (
                          <div className="mt-3 text-left text-[11px] uppercase tracking-wide text-slate-400">
                            Metadata attached:
                            <ul className="mt-2 space-y-1 text-[11px] normal-case text-slate-500">
                              {Object.entries(checkoutMetadata).map(([key, value]) => (
                                <li key={key}>
                                  <span className="font-medium text-slate-600">{key}</span>: {String(value)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null
                      }
                    />
                  ) : null}

                  {clipboardNotice ? (
                    <StatusMessage variant="info" title={clipboardNotice} />
                  ) : null}
                </div>
              </div>
            </section>
          </section>
        </main>

        <footer className="mt-12 border-t border-white/10 pt-6 text-xs text-slate-400">
          Admin tooling built for Samuel Aberra&apos;s payments lab — see `docs/TECHNICAL_OVERVIEW.md` for the full integration.
        </footer>
      </div>
    </div>
  );
}

export default AdminConsolePage;
