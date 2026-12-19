import { forwardRef, useCallback, useLayoutEffect, useRef } from 'react';
import { cn } from '../../utils/cn.js';
import { usePointerGlow } from '../../hooks/usePointerGlow.js';

const VARIANT_CLASSES = {
  default: 'bg-app-surface border border-app-border shadow-ds-sm',
  elevated: 'bg-app-surface-elevated border border-app-border shadow-ds-md',
  glass: 'ds-glass',
  'glass-strong': 'ds-glass-strong',
  soft: 'bg-app-soft border border-app-border',
  outline: 'bg-transparent border border-app-border',
  gradient: 'ds-bg-primary-gradient border border-white/15 shadow-ds-glow',
};

const PADDING_CLASSES = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export const Card = forwardRef(function Card(
  {
    children,
    variant = 'default',
    padding = 'md',
    hoverable = false,
    glow = true,
    tilt = false,
    className = '',
    onPointerMove,
    onPointerLeave,
    ...props
  },
  forwardedRef
) {
  const { ref: glowRef, pointerProps } = usePointerGlow({
    tilt: tilt || hoverable,
    maxTilt: 2.2,
    disabled: !glow,
  });

  const mergedRef = useCallback(
    (el) => {
      glowRef(el);
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    },
    [glowRef, forwardedRef]
  );

  return (
    <div
      ref={mergedRef}
      data-ds=""
      onPointerMove={(e) => {
        pointerProps.onPointerMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        pointerProps.onPointerLeave(e);
        onPointerLeave?.(e);
      }}
      className={cn(
        'rounded-2xl transition-all duration-200 ease-ds-spring',
        glow && 'ds-cursor-card',
        (tilt || hoverable) && 'ds-cursor-tilt',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.default,
        PADDING_CLASSES[padding] || PADDING_CLASSES.md,
        hoverable && 'ds-hover-lift cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

export function CardHeader({ children, className = '', bordered = false }) {
  return (
    <div
      data-ds=""
      className={cn(
        'flex flex-wrap items-center justify-between gap-3',
        bordered && 'border-b border-app-border pb-4 mb-4',
        !bordered && 'mb-4',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return (
    <h3
      data-ds=""
      className={cn('text-section-title text-app-text', className)}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '' }) {
  return (
    <p data-ds="" className={cn('mt-0.5 text-sm text-app-muted', className)}>
      {children}
    </p>
  );
}

export function CardContent({ children, className = '' }) {
  return (
    <div data-ds="" className={className}>
      {children}
    </div>
  );
}

export function CardFooter({ children, className = '' }) {
  return (
    <div
      data-ds=""
      className={cn(
        'mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-app-border pt-4',
        className
      )}
    >
      {children}
    </div>
  );
}

const KPI_TONE_STYLES = {
  primary: {
    bar: 'var(--app-gradient-primary)',
    iconBg: 'var(--app-primary-soft)',
    iconColor: 'var(--app-primary)',
    iconBorder: 'var(--app-primary-border)',
  },
  income: {
    bar: 'var(--app-gradient-income)',
    iconBg: 'var(--app-income-soft)',
    iconColor: 'var(--app-income)',
    iconBorder: 'var(--app-income-border)',
  },
  expense: {
    bar: 'var(--app-gradient-expense)',
    iconBg: 'var(--app-expense-soft)',
    iconColor: 'var(--app-expense)',
    iconBorder: 'var(--app-expense-border)',
  },
  savings: {
    bar: 'var(--app-gradient-savings)',
    iconBg: 'var(--app-savings-soft)',
    iconColor: 'var(--app-savings)',
    iconBorder: 'var(--app-savings-border)',
  },
  warning: {
    bar: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
    iconBg: 'var(--app-warning-soft)',
    iconColor: 'var(--app-warning)',
    iconBorder: 'var(--app-warning-border)',
  },
};

function AutoFitValue({ children, maxSize = 26, minSize = 14, className = '' }) {
  const textRef = useRef(null);

  const fitText = useCallback(() => {
    const el = textRef.current;
    if (!el) return;

    el.style.fontSize = `${maxSize}px`;
    const available = el.clientWidth;
    const needed = el.scrollWidth;

    if (available > 0 && needed > available) {
      let nextSize = Math.max(minSize, Math.floor((maxSize * available) / needed));
      el.style.fontSize = `${nextSize}px`;
      while (el.scrollWidth > el.clientWidth && nextSize > minSize) {
        nextSize -= 1;
        el.style.fontSize = `${nextSize}px`;
      }
    }
  }, [maxSize, minSize]);

  useLayoutEffect(() => {
    fitText();
    const el = textRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(() => {
      fitText();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [children, fitText]);

  return (
    <p
      ref={textRef}
      title={typeof children === 'string' || typeof children === 'number' ? String(children) : undefined}
      className={cn(
        'w-full whitespace-nowrap overflow-hidden text-ellipsis font-bold tracking-tight leading-tight ds-tabular text-app-text',
        className
      )}
      style={{ fontSize: `${maxSize}px` }}
    >
      {children}
    </p>
  );
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  trend,
  footer,
  className = '',
}) {
  const style = KPI_TONE_STYLES[tone] || KPI_TONE_STYLES.primary;

  return (
    <Card
      variant="glass"
      padding="sm"
      tilt
      className={cn(
        'relative flex h-full flex-col justify-between overflow-hidden p-5 ds-hover-lift',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{ backgroundImage: style.bar }}
      />
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-eyebrow uppercase text-app-muted">
            {label}
          </p>
          {Icon && (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: style.iconBg,
                color: style.iconColor,
                borderColor: style.iconBorder,
              }}
            >
              <Icon className="h-4 w-4" />
            </div>
          )}
        </div>
        <div className="mt-2.5">
          <AutoFitValue maxSize={26} minSize={14}>
            {value}
          </AutoFitValue>
        </div>
      </div>
      {(trend || footer) && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-app-muted">
          <span className="min-w-0 truncate">{footer}</span>
          {trend}
        </div>
      )}
    </Card>
  );
}
