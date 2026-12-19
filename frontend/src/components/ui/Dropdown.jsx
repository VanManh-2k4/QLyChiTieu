import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../utils/cn.js';
import { MOTION_EASE } from './Motion.jsx';

export function Dropdown({
  trigger,
  children,
  align = 'right',
  widthClassName = 'w-56',
  className = '',
  menuClassName = '',
  open: controlledOpen,
  onOpenChange,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const containerRef = useRef(null);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const setOpen = (next) => {
    const value = typeof next === 'function' ? next(open) : next;
    if (!isControlled) setInternalOpen(value);
    onOpenChange?.(value);
  };

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const alignClass =
    align === 'left'
      ? 'left-0 origin-top-left'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2 origin-top'
        : 'right-0 origin-top-right';

  return (
    <div
      ref={containerRef}
      data-ds=""
      className={cn('relative inline-block', className)}
    >
      <div
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex cursor-pointer"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {typeof trigger === 'function' ? trigger({ open, close: () => setOpen(false) }) : trigger}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: MOTION_EASE }}
            className={cn(
              'absolute z-50 mt-2 overflow-hidden rounded-2xl ds-glass-strong p-1.5',
              alignClass,
              widthClassName,
              menuClassName
            )}
          >
            {typeof children === 'function'
              ? children({ close: () => setOpen(false) })
              : children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DropdownItem({
  children,
  icon: Icon,
  variant = 'default',
  disabled = false,
  className = '',
  onClick,
  ...props
}) {
  const isDanger = variant === 'danger';

  return (
    <button
      type="button"
      role="menuitem"
      data-ds=""
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium',
        'transition-colors duration-150 ds-focus-ring',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        !isDanger && 'text-app-text-secondary hover:bg-app-soft hover:text-app-text',
        isDanger && 'hover:brightness-95',
        className
      )}
      style={
        isDanger
          ? {
              color: 'var(--app-danger-text)',
            }
          : undefined
      }
      {...props}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0 opacity-85" />}
      <span className="truncate">{children}</span>
    </button>
  );
}

export function DropdownDivider({ className = '' }) {
  return (
    <div
      role="separator"
      data-ds=""
      className={cn('my-1 h-px bg-app-border', className)}
    />
  );
}
