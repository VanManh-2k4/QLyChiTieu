import { forwardRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn.js';
import { usePointerGlow } from '../../hooks/usePointerGlow.js';

const VARIANT_CLASSES = {
  primary:
    'ds-bg-primary-gradient shadow-ds-glow hover:brightness-110 border border-white/10',
  secondary:
    'bg-app-soft text-app-text border border-app-border hover:bg-app-accent hover:border-app-border-strong',
  outline:
    'bg-transparent text-app-text border border-app-border hover:bg-app-soft hover:border-app-border-strong',
  ghost:
    'bg-transparent text-app-text-secondary border border-transparent hover:bg-app-soft hover:text-app-text',
  danger:
    'ds-bg-expense-gradient border border-white/10 shadow-ds-sm hover:brightness-110',
  'danger-soft':
    'border hover:brightness-95',
  success:
    'ds-bg-income-gradient border border-white/10 shadow-ds-sm hover:brightness-110',
  savings:
    'ds-bg-savings-gradient border border-white/10 shadow-ds-sm hover:brightness-110',
};

const VARIANT_STYLES = {
  'danger-soft': {
    backgroundColor: 'var(--app-danger-soft)',
    borderColor: 'var(--app-danger-border)',
    color: 'var(--app-danger-text)',
  },
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
  icon: 'h-9 w-9 p-0 rounded-xl',
  'icon-sm': 'h-8 w-8 p-0 rounded-lg',
};

export const Button = forwardRef(function Button(
  {
    children,
    type = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    className = '',
    style,
    onPointerMove,
    onPointerLeave,
    ...props
  },
  forwardedRef
) {
  const isDisabled = disabled || loading;
  const { ref: glowRef, pointerProps } = usePointerGlow({
    disabled: isDisabled,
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
    <motion.button
      ref={mergedRef}
      type={type}
      data-ds=""
      disabled={isDisabled}
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.12 }}
      onPointerMove={(e) => {
        pointerProps.onPointerMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        pointerProps.onPointerLeave(e);
        onPointerLeave?.(e);
      }}
      style={{
        ...(VARIANT_STYLES[variant] || {}),
        ...style,
      }}
      className={cn(
        'ds-cursor-btn inline-flex items-center justify-center font-semibold whitespace-nowrap select-none',
        'transition-all duration-200 ease-ds-spring ds-focus-ring',
        'disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading ? (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : (
        LeftIcon && <LeftIcon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      )}
      {children && <span>{children}</span>}
      {!loading && RightIcon && (
        <RightIcon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      )}
    </motion.button>
  );
});
