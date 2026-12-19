import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export const Select = forwardRef(function Select(
  {
    label,
    error,
    hint,
    leftIcon: LeftIcon,
    options,
    placeholder,
    required,
    id,
    children,
    className = '',
    wrapperClassName = '',
    ...props
  },
  ref
) {
  const autoId = useId();
  const selectId = id || autoId;

  return (
    <div data-ds="" className={cn('w-full space-y-1.5', wrapperClassName)}>
      {label && (
        <label
          htmlFor={selectId}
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
        <select
          ref={ref}
          id={selectId}
          data-ds=""
          required={required}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-10 w-full appearance-none rounded-xl border bg-app-surface px-3.5 pr-9 text-sm text-app-text',
            'transition-all duration-200 ease-ds-spring cursor-pointer',
            'border-app-border hover:border-app-border-strong ds-focus-ring',
            'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-app-soft',
            LeftIcon && 'pl-10',
            className
          )}
          style={error ? { borderColor: 'var(--app-danger)' } : undefined}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted"
          aria-hidden="true"
        />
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
