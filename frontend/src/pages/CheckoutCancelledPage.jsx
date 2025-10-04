import { Link, useSearchParams } from 'react-router-dom';
import { StatusMessage } from '../components/StatusMessage';

function CheckoutCancelledPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(248,113,113,0.22),_transparent_60%)]" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <header className="space-y-6">
          <div className="inline-flex items-center gap-3 text-sm font-semibold text-rose-200">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-rose-500 text-base font-bold text-white shadow-lg shadow-rose-500/40">
              !
            </span>
            <span>Stripe Checkout · Cancelled</span>
          </div>
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-rose-300">Payment cancelled</p>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">Payment not completed</h1>
            <p className="max-w-2xl text-base text-slate-300">
              Your Checkout Session was cancelled before the payment could be processed. You can restart the checkout flow
              below or contact support if this was unexpected.
            </p>
          </div>
        </header>

        <main className="mt-12 grid flex-1 gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
          <section className="space-y-6 rounded-3xl bg-white/95 p-6 shadow-2xl shadow-slate-900/20 ring-1 ring-slate-100 backdrop-blur">
            <StatusMessage
              variant="warning"
              title="No charges were created"
              message="Because the session was cancelled, the customer was not charged. Restart checkout when they are ready to pay."
            />

            <div className="grid gap-3 text-sm text-slate-600">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/40 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
              >
                Return to checkout
              </Link>
              <a
                href="mailto:support@example.com"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
              >
                Contact support
              </a>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Why it happens</h2>
              <ul className="mt-3 space-y-2">
                <li>The customer closed the tab or clicked the cancel button.</li>
                <li>The payment method could not be authorised in time.</li>
                <li>A network interruption prevented the hosted page from completing.</li>
              </ul>
            </div>
          </section>

          <aside className="space-y-6 rounded-3xl bg-white/90 p-6 shadow-2xl shadow-slate-900/15 ring-1 ring-slate-100 backdrop-blur">
            <h2 className="text-lg font-semibold text-slate-900">Session reference</h2>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-500">Session ID</p>
              <p className="mt-1 font-mono text-sm text-slate-800">{sessionId ?? 'Not supplied'}</p>
              <p className="mt-3 text-xs text-slate-500">
                Share this identifier with your support or sales team so they can help the customer resume the checkout.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
              When you restart the payment, Stripe will automatically expire this session and create a new one. The customer
              can reuse their previous payment method where applicable.
            </div>
          </aside>
        </main>

        <footer className="mt-12 border-t border-white/10 pt-6 text-xs text-slate-400">
          Need different messaging here? Customise this page to align with your brand voice.
        </footer>
      </div>
    </div>
  );
}

export default CheckoutCancelledPage;
