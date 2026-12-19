import { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn.js';
import { MOTION_SPRING } from './Motion.jsx';

export function Tabs({
  items = [],
  value,
  onChange,
  variant = 'segmented',
  size = 'md',
  fullWidth = false,
  layoutId,
  className = '',
}) {
  const autoId = useId();
  const activeLayoutId = layoutId || `tabs-${autoId}`;

  const isUnderline = variant === 'underline';
  const sizeClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';

  return (
    <div
      role="tablist"
      data-ds=""
      className={cn(
        'inline-flex items-center gap-1 overflow-x-auto ds-scrollbar',
        isUnderline
          ? 'w-full border-b border-app-border gap-2 pb-px'
          : 'rounded-2xl border border-app-border bg-app-soft/80 p-1 backdrop-blur-md',
        fullWidth && !isUnderline && 'w-full',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            onClick={() => onChange?.(item.value)}
            className={cn(
              'relative inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap select-none',
              'transition-colors duration-200 ds-focus-ring',
              'disabled:opacity-45 disabled:cursor-not-allowed',
              sizeClass,
              fullWidth && !isUnderline && 'flex-1',
              isUnderline
                ? 'rounded-t-lg pb-2.5'
                : 'rounded-xl',
              isActive
                ? isUnderline
                  ? 'text-app-primary'
                  : 'text-white'
                : 'text-app-muted hover:text-app-text'
            )}
          >
            {isActive && !isUnderline && (
              <motion.span
                layoutId={activeLayoutId}
                transition={MOTION_SPRING}
                aria-hidden="true"
                className="absolute inset-0 rounded-xl ds-bg-primary-gradient shadow-ds-glow"
              />
            )}
            {isActive && isUnderline && (
              <motion.span
                layoutId={activeLayoutId}
                transition={MOTION_SPRING}
                aria-hidden="true"
                className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full ds-bg-primary-gradient"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              {Icon && <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge !== null && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold ds-tabular leading-none',
                    isActive && !isUnderline
                      ? 'bg-white/20 text-white'
                      : 'bg-app-surface text-app-text-secondary border border-app-border'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
