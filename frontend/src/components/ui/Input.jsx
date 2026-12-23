import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn.js';

export const Input = forwardRef(function Input(
  {
    label,
    error,
    hint,
    leftIcon: LeftIcon,
    rightSlot,
    required,
    id,
    className = '',
    wrapperClassName = '',
    ...props
  },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div data-ds="" className={cn('w-full space-y-1.5', wrapperClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-app-text-secondary"
        >
          {label}
          {required && <span className="ml-0.5 text-app-danger">*</span>}
        </label>
      )}
      <div className="relative">
        {LeftIcon && (
          <LeftIcon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-app-subtle"
            aria-hidden="true"
          />
        )}
        <input
          ref={ref}
          id={inputId}
          data-ds=""
          required={required}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-10 w-full rounded-xl border bg-app-surface px-3.5 text-sm text-app-text',
            'placeholder:text-app-subtle transition-all duration-200 ease-ds-spring',
            'border-app-border hover:border-app-border-strong ds-focus-ring',
            'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-app-soft',
            LeftIcon && 'pl-10',
            rightSlot && 'pr-10',
            error && 'border-app-danger hover:border-app-danger',
            className
          )}
          style={
            error
              ? {
                  borderColor: 'var(--app-danger)',
                  boxShadow: '0 0 0 2px rgba(244, 63, 94, 0.22)',
                }
              : undefined
          }
          {...props}
        />
        {rightSlot && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
            {rightSlot}
          </div>
        )}
      </div>
      {error ? (
        <p className="text-xs font-medium" style={{ color: 'var(--app-danger-text)' }}>
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-app-muted">{hint}</p>
      )}
    </div>
  );
});
