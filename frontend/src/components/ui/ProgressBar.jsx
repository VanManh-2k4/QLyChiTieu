import { motion } from 'framer-motion';
import { cn } from '../../utils/cn.js';
import { MOTION_EASE } from './Motion.jsx';

const BAR_GRADIENTS = {
  primary: 'var(--app-gradient-primary)',
  income: 'var(--app-gradient-income)',
  expense: 'var(--app-gradient-expense)',
  savings: 'var(--app-gradient-savings)',
  success: 'var(--app-gradient-income)',
  warning: 'linear-gradient(90deg, #f59e0b 0%, #ea580c 100%)',
  danger: 'var(--app-gradient-expense)',
};

const HEIGHT_CLASSES = {
  sm: 'h-1.5',
  md: 'h-2',
  lg: 'h-3',
};

function resolveAutoVariant(percent) {
  if (percent < 60) return 'success';
  if (percent < 90) return 'warning';
  return 'danger';
}

export function ProgressBar({
  value = 0,
  max = 100,
  variant = 'primary',
  size = 'md',
  label,
  showValue = false,
  animated = true,
  className = '',
}) {
  const safeMax = Number(max) > 0 ? Number(max) : 100;
  const rawPct = (Number(value) / safeMax) * 100;
  const safePct = Number.isFinite(rawPct) ? rawPct : 0;
  const clampedPct = Math.min(Math.max(safePct, 0), 100);
  const resolvedVariant =
    variant === 'auto' ? resolveAutoVariant(safePct) : variant;
  const gradient = BAR_GRADIENTS[resolvedVariant] || BAR_GRADIENTS.primary;

  return (
    <div data-ds="" className={cn('w-full space-y-1.5', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-app-text-secondary truncate">{label}</span>
          {showValue && (
            <span className="font-semibold ds-tabular text-app-text">
              {Math.round(safePct)}%
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clampedPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn(
          'w-full overflow-hidden rounded-full bg-app-soft border border-app-border',
          HEIGHT_CLASSES[size] || HEIGHT_CLASSES.md
        )}
      >
        {animated ? (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${clampedPct}%` }}
            transition={{ duration: 0.65, ease: MOTION_EASE }}
            className="h-full rounded-full"
            style={{ backgroundImage: gradient }}
          />
        ) : (
          <div
            className="h-full rounded-full transition-all duration-300 ease-ds-spring"
            style={{ width: `${clampedPct}%`, backgroundImage: gradient }}
          />
        )}
      </div>
    </div>
  );
}
