import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.25),_transparent_60%)]" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-4 py-16 text-center sm:px-6 lg:px-8">
  <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-300">404</p>
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl">Page not found</h1>
        <p className="mt-4 text-base text-slate-300">
          We couldn&apos;t find the page you&apos;re looking for. Double-check the URL or head back to the checkout experience.
        </p>
        <div className="mt-10 flex justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/40 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
          >
            Back to checkout
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
