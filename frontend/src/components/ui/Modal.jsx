import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { MOTION_EASE } from './Motion.jsx';

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  size,
  overlayClassName,
  panelClassName,
  maxWidthClassName = 'max-w-2xl',
  closeOnEsc = true,
  closeOnBackdrop = true,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (closeOnEsc && event.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, closeOnEsc, onClose]);

  const widthClass = size ? SIZE_MAP[size] || maxWidthClassName : maxWidthClassName;

  return (
    <AnimatePresence>
      {open && (
        <div
          data-ds=""
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={typeof title === 'string' ? title : undefined}
        >
          <motion.button
            type="button"
            aria-label="Đóng"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeOnBackdrop ? onClose : undefined}
            className={cn(
              'fixed inset-0 cursor-default backdrop-blur-md backdrop-saturate-150',
              overlayClassName
            )}
            style={
              overlayClassName
                ? undefined
                : { backgroundColor: 'var(--app-overlay)' }
            }
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className={cn(
              'relative z-10 my-4 flex max-h-[calc(100vh-2rem)] w-full flex-col overflow-hidden rounded-2xl',
              panelClassName || 'ds-glass-strong',
              widthClass
            )}
          >
            {(title || onClose) && (
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-app-border px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  {title && (
                    <h3 className="text-lg font-semibold tracking-tight text-app-text">
                      {title}
                    </h3>
                  )}
                  {description && (
                    <p className="mt-0.5 text-sm text-app-muted">{description}</p>
                  )}
                </div>
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-app-muted transition-colors duration-150 hover:bg-app-soft hover:text-app-text ds-focus-ring"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto ds-scrollbar px-5 py-4 sm:px-6 sm:py-5">
              {children}
            </div>

            {footer && (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-app-border bg-app-soft/50 px-5 py-3.5 sm:px-6">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
