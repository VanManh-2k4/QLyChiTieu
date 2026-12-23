import { cn } from '../../utils/cn.js';

const BADGE_STYLES = {
  neutral: {
    backgroundColor: 'var(--app-surface-soft)',
    borderColor: 'var(--app-border)',
    color: 'var(--app-text-secondary)',
    dot: 'var(--app-text-subtle)',
  },
  primary: {
    backgroundColor: 'var(--app-primary-soft)',
    borderColor: 'var(--app-primary-border)',
    color: 'var(--app-primary)',
    dot: 'var(--app-primary)',
  },
  income: {
    backgroundColor: 'var(--app-income-soft)',
    borderColor: 'var(--app-income-border)',
    color: 'var(--app-income-text)',
    dot: 'var(--app-income)',
  },
  expense: {
    backgroundColor: 'var(--app-expense-soft)',
    borderColor: 'var(--app-expense-border)',
    color: 'var(--app-expense-text)',
    dot: 'var(--app-expense)',
  },
  savings: {
    backgroundColor: 'var(--app-savings-soft)',
    borderColor: 'var(--app-savings-border)',
    color: 'var(--app-savings-text)',
    dot: 'var(--app-savings)',
  },
  success: {
    backgroundColor: 'var(--app-success-soft)',
    borderColor: 'var(--app-success-border)',
    color: 'var(--app-success-text)',
    dot: 'var(--app-success)',
  },
  warning: {
    backgroundColor: 'var(--app-warning-soft)',
    borderColor: 'var(--app-warning-border)',
    color: 'var(--app-warning-text)',
    dot: 'var(--app-warning)',
  },
  danger: {
    backgroundColor: 'var(--app-danger-soft)',
    borderColor: 'var(--app-danger-border)',
    color: 'var(--app-danger-text)',
    dot: 'var(--app-danger)',
  },
  info: {
    backgroundColor: 'var(--app-info-soft)',
    borderColor: 'var(--app-info-border)',
    color: 'var(--app-info-text)',
    dot: 'var(--app-info)',
  },
};

const SIZE_CLASSES = {
  sm: 'px-2 py-0.5 text-[11px] gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
};

export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  icon: Icon,
  className = '',
  style,
  ...props
}) {
  const palette = BADGE_STYLES[variant] || BADGE_STYLES.neutral;

  return (
    <span
      data-ds=""
      style={{
        backgroundColor: palette.backgroundColor,
        borderColor: palette.borderColor,
        color: palette.color,
        ...style,
      }}
      className={cn(
        'inline-flex items-center rounded-full border font-semibold leading-none whitespace-nowrap',
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: palette.dot }}
          aria-hidden="true"
        />
      )}
      {Icon && (
        <Icon
          className={size === 'sm' ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'}
        />
      )}
      {children}
    </span>
  );
}
