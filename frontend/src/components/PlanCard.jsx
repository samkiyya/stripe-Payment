import PropTypes from 'prop-types';
import clsx from 'clsx';
import { formatDisplayPrice } from '../config/pricingCatalog';

export const PlanCard = ({ plan, isSelected, onSelect }) => (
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
        {plan.badge ? (
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-400">{plan.badge}</p>
        ) : null}
        <p className="mt-1 text-lg font-semibold text-slate-900">{plan.name}</p>
      </div>
      <p className="text-base font-semibold text-slate-900">{formatDisplayPrice(plan.price)}</p>
    </div>
    <p className="text-sm text-slate-600">{plan.description}</p>
    <ul className="mt-2 space-y-2 text-sm text-slate-500">
      {plan.features.map((feature) => (
        <li key={feature} className="flex items-start gap-2">
          <svg className="mt-0.5 h-4 w-4 text-indigo-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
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

export default PlanCard;
