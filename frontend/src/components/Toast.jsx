import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '../utils/cn.js';
import { MOTION_EASE } from './ui/Motion.jsx';

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    borderColor: 'var(--app-success-border)',
    bgColor: 'var(--app-success-soft)',
    color: 'var(--app-success-text)',
    iconColor: 'var(--app-success)',
  },
  error: {
    icon: XCircle,
    borderColor: 'var(--app-danger-border)',
    bgColor: 'var(--app-danger-soft)',
    color: 'var(--app-danger-text)',
    iconColor: 'var(--app-danger)',
  },
  warning: {
    icon: AlertTriangle,
    borderColor: 'var(--app-warning-border)',
    bgColor: 'var(--app-warning-soft)',
    color: 'var(--app-warning-text)',
    iconColor: 'var(--app-warning)',
  },
  info: {
    icon: Info,
    borderColor: 'var(--app-info-border)',
    bgColor: 'var(--app-info-soft)',
    color: 'var(--app-info-text)',
    iconColor: 'var(--app-info)',
  },
};

const MAX_TOASTS = 5;

function ToastItem({ type = 'info', message, duration = 4500, onClose }) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!duration || duration <= 0) return undefined;
    const timer = setTimeout(() => {
      onCloseRef.current?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration]);

  const style = TOAST_STYLES[type] || TOAST_STYLES.info;
  const Icon = style.icon;

  return (
    <motion.div
      layout
      data-ds=""
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      initial={{ opacity: 0, x: 36, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 36, scale: 0.96 }}
      transition={{ duration: 0.24, ease: MOTION_EASE }}
      className={cn(
        'pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl',
        'ds-glass-strong border p-3.5 shadow-ds-lg'
      )}
      style={{ borderColor: style.borderColor }}
    >
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: style.bgColor, color: style.iconColor }}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1 pt-1">
        <p className="text-sm font-medium leading-snug text-app-text break-words">
          {message}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onCloseRef.current?.()}
        aria-label="Đóng thông báo"
        className="shrink-0 rounded-lg p-1 text-app-muted transition-colors hover:bg-app-soft hover:text-app-text ds-focus-ring"
      >
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

export function Toast({ type = 'info', message, duration = 4500, onClose }) {
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[90] flex w-[calc(100vw-2rem)] max-w-sm justify-end">
      <ToastItem type={type} message={message} duration={duration} onClose={onClose} />
    </div>
  );
}

export function ToastContainer({ toasts = [], removeToast }) {
  return (
    <div
      data-ds=""
      className="pointer-events-none fixed right-4 top-4 z-[90] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            type={toast.type}
            message={toast.message}
            duration={toast.duration}
            onClose={() => removeToast?.(toast.id)}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

let toastIdCounter = 0;

function useToastState() {
  const [toasts, setToasts] = useState([]);
  const lastShownRef = useRef({ key: '', ts: 0 });

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((type, message, duration = 4500) => {
    const cleanMessage = typeof message === 'string' ? message.trim() : String(message || '').trim();
    if (!cleanMessage) return null;

    const now = Date.now();
    const dedupeKey = `${type}:${cleanMessage}`;
    if (
      lastShownRef.current.key === dedupeKey &&
      now - lastShownRef.current.ts < 600
    ) {
      return null;
    }
    lastShownRef.current = { key: dedupeKey, ts: now };

    toastIdCounter += 1;
    const id = `${now}-${toastIdCounter}`;
    setToasts((prev) => {
      const next = [...prev, { id, type, message: cleanMessage, duration }];
      return next.length > MAX_TOASTS ? next.slice(next.length - MAX_TOASTS) : next;
    });
    return id;
  }, []);

  const showSuccess = useCallback(
    (message, duration) => showToast('success', message, duration),
    [showToast]
  );

  const showError = useCallback(
    (message, duration) => showToast('error', message, duration),
    [showToast]
  );

  const showWarning = useCallback(
    (message, duration) => showToast('warning', message, duration),
    [showToast]
  );

  const showInfo = useCallback(
    (message, duration) => showToast('info', message, duration),
    [showToast]
  );

  return useMemo(
    () => ({
      toasts,
      showToast,
      removeToast,
      showSuccess,
      showError,
      showWarning,
      showInfo,
    }),
    [toasts, showToast, removeToast, showSuccess, showError, showWarning, showInfo]
  );
}

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const value = useToastState();
  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={value.toasts} removeToast={value.removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  const local = useToastState();
  return ctx || local;
}
