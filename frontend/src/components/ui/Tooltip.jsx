import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../utils/cn.js';
import { MOTION_EASE } from './Motion.jsx';

const PLACEMENT_CLASSES = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

export function Tooltip({
  content,
  children,
  placement = 'top',
  className = '',
  contentClassName = '',
}) {
  const [visible, setVisible] = useState(false);

  if (!content) return children;

  return (
    <span
      data-ds=""
      className={cn('relative inline-flex items-center', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      <AnimatePresence>
        {visible && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.14, ease: MOTION_EASE }}
            className={cn(
              'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg px-2.5 py-1.5',
              'ds-glass-strong text-xs font-medium text-app-text shadow-ds-md',
              PLACEMENT_CLASSES[placement] || PLACEMENT_CLASSES.top,
              contentClassName
            )}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/**
 * Reusable glass tooltip for Recharts visualizations.
 */
export function ChartTooltip({ active, payload, label, valueFormatter, labelFormatter }) {
  if (!active || !payload || payload.length === 0) return null;

  const formattedLabel = labelFormatter ? labelFormatter(label) : label;

  return (
    <div
      data-ds=""
      className="min-w-[160px] rounded-xl ds-glass-strong px-3.5 py-2.5 text-xs shadow-ds-lg"
    >
      {formattedLabel && (
        <p className="mb-1.5 font-semibold text-app-text">{formattedLabel}</p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const val = valueFormatter
            ? valueFormatter(entry.value, entry.name, entry)
            : entry.value;
          return (
            <div
              key={`${entry.dataKey || entry.name || idx}`}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-app-muted">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color || entry.fill || 'var(--app-primary)' }}
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-semibold ds-tabular text-app-text">{val}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
