import { motion } from 'framer-motion';
import { cn } from '../../utils/cn.js';

export const MOTION_EASE = [0.22, 1, 0.36, 1];

export const MOTION_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.9,
};

export const motionPresets = {
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.24, ease: MOTION_EASE },
  },
  slideUp: {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 8 },
    transition: { duration: 0.34, ease: MOTION_EASE },
  },
  scaleIn: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.96 },
    transition: { duration: 0.22, ease: MOTION_EASE },
  },
};

export function FadeIn({ children, delay = 0, duration = 0.28, className = '', ...props }) {
  return (
    <motion.div
      data-ds=""
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration, delay, ease: MOTION_EASE }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function SlideUp({
  children,
  delay = 0,
  duration = 0.36,
  distance = 14,
  className = '',
  ...props
}) {
  return (
    <motion.div
      data-ds=""
      initial={{ opacity: 0, y: distance }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: distance / 2 }}
      transition={{ duration, delay, ease: MOTION_EASE }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function ScaleIn({ children, delay = 0, duration = 0.24, className = '', ...props }) {
  return (
    <motion.div
      data-ds=""
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration, delay, ease: MOTION_EASE }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function HoverLift({ children, lift = 3, className = '', ...props }) {
  return (
    <motion.div
      data-ds=""
      whileHover={{ y: -lift }}
      transition={{ duration: 0.2, ease: MOTION_EASE }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  stagger = 0.05,
  delay = 0,
  className = '',
  ...props
}) {
  return (
    <motion.div
      data-ds=""
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren: delay,
          },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '', ...props }) {
  return (
    <motion.div
      data-ds=""
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.34, ease: MOTION_EASE },
        },
      }}
      className={cn('h-full', className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}

const SPINNER_SIZES = {
  xs: 'h-3.5 w-3.5 border-[1.75px]',
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-10 w-10 border-[3px]',
};

export function LoadingSpinner({ size = 'md', className = '', label }) {
  return (
    <div
      data-ds=""
      className={cn('inline-flex items-center gap-2.5', className)}
      role="status"
      aria-live="polite"
    >
      <span
        className={cn(
          'inline-block animate-spin rounded-full border-app-primary border-t-transparent',
          SPINNER_SIZES[size] || SPINNER_SIZES.md
        )}
      />
      {label && <span className="text-sm font-medium text-app-muted">{label}</span>}
    </div>
  );
}

export function Skeleton({ className = '', rounded = 'rounded-lg' }) {
  return (
    <div
      data-ds=""
      aria-hidden="true"
      className={cn('ds-shimmer', rounded, className)}
    />
  );
}

export function SkeletonCard({ rows = 3, className = '' }) {
  return (
    <div
      data-ds=""
      className={cn(
        'rounded-2xl border border-app-border bg-app-surface p-5 shadow-ds-sm',
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-7 w-40" />
        </div>
        <Skeleton className="h-10 w-10" rounded="rounded-xl" />
      </div>
      {rows > 0 && (
        <div className="mt-5 space-y-2">
          {Array.from({ length: rows }).map((_, i) => (
            <Skeleton
              key={i}
              className={cn('h-3', i === rows - 1 ? 'w-2/3' : 'w-full')}
            />
          ))}
        </div>
      )}
    </div>
  );
}
