import PropTypes from 'prop-types';
import clsx from 'clsx';

const variants = {
  info: {
    container: 'bg-sky-50 text-sky-900 ring-sky-200',
    icon: (
      <svg className="h-5 w-5 text-sky-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm-.75-11.25a.75.75 0 111.5 0 .75.75 0 01-1.5 0zM9.25 9.5a.75.75 0 000 1.5h.25v3a.75.75 0 001.5 0v-3.75A.75.75 0 0010.25 9h-1z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  success: {
    container: 'bg-emerald-50 text-emerald-900 ring-emerald-200',
    icon: (
      <svg className="h-5 w-5 text-emerald-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.78-9.97a.75.75 0 00-1.06-1.06L9 10.69 7.28 8.97a.75.75 0 10-1.06 1.06l2.25 2.25a.75.75 0 001.06 0l4.25-4.25z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  warning: {
    container: 'bg-amber-50 text-amber-900 ring-amber-200',
    icon: (
      <svg className="h-5 w-5 text-amber-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M8.257 3.099c.76-1.36 2.722-1.36 3.482 0l6.518 11.664c.718 1.282-.206 2.887-1.741 2.887H3.48c-1.535 0-2.459-1.605-1.74-2.887L8.257 3.1zM11 14a1 1 0 10-2 0 1 1 0 002 0zm-.75-6.25a.75.75 0 00-1.5 0v3.5a.75.75 0 001.5 0v-3.5z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  error: {
    container: 'bg-rose-50 text-rose-900 ring-rose-200',
    icon: (
      <svg className="h-5 w-5 text-rose-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm2.28-10.03a.75.75 0 10-1.06-1.06L10 8.94 8.78 7.72a.75.75 0 10-1.06 1.06L8.94 10l-1.22 1.22a.75.75 0 101.06 1.06L10 11.06l1.22 1.22a.75.75 0 101.06-1.06L11.06 10l1.22-1.22z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
};

export const StatusMessage = ({ variant = 'info', title, message, action, footer }) => {
  const { container, icon } = variants[variant] ?? variants.info;

  return (
    <div className={clsx('flex items-start gap-3 rounded-xl px-4 py-4 shadow-sm ring-1 ring-inset', container)} role="status">
      <div className="mt-0.5 flex-shrink-0">{icon}</div>
      <div className="space-y-2 text-slate-800/90">
        <p className="text-sm font-semibold tracking-tight text-slate-900/95">{title}</p>
        {message ? <p className="text-sm leading-6 text-slate-700/80">{message}</p> : null}
        {action ? <div className="pt-1">{action}</div> : null}
        {footer ? <div className="border-t border-black/5 pt-2 text-xs text-slate-600/90">{footer}</div> : null}
      </div>
    </div>
  );
};

StatusMessage.propTypes = {
  variant: PropTypes.oneOf(['info', 'success', 'warning', 'error']),
  title: PropTypes.string.isRequired,
  message: PropTypes.string,
  action: PropTypes.node,
  footer: PropTypes.node,
};
