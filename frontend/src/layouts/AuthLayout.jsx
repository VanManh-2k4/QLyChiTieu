import { Landmark } from 'lucide-react';
import { usePointerGlow } from '../hooks/usePointerGlow.js';
import { SlideUp } from '../components/ui/Motion.jsx';

export function AuthLayout({ title, subtitle, topSlot, footer, children }) {
  const { ref, pointerProps } = usePointerGlow({ tilt: false });

  return (
    <div
      data-ds=""
      data-auth-surface=""
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070d1b] p-4 sm:p-6"
    >
      {/* Ambient gradient meshes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            'radial-gradient(at 15% 15%, rgba(99, 102, 241, 0.24) 0px, transparent 50%), radial-gradient(at 85% 20%, rgba(168, 85, 247, 0.18) 0px, transparent 48%), radial-gradient(at 50% 90%, rgba(16, 185, 129, 0.14) 0px, transparent 52%)',
        }}
      />

      <SlideUp className="relative z-10 w-full max-w-md">
        <div
          ref={ref}
          {...pointerProps}
          className="ds-cursor-card relative overflow-hidden rounded-3xl border border-white/15 bg-slate-900/75 p-6 text-slate-100 shadow-2xl backdrop-blur-2xl sm:p-8"
          style={{
            '--app-surface': 'rgba(15, 23, 42, 0.85)',
            '--app-surface-soft': 'rgba(30, 41, 59, 0.7)',
            '--app-text': '#f8fafc',
            '--app-text-secondary': '#cbd5e1',
            '--app-text-muted': '#94a3b8',
            '--app-text-subtle': '#64748b',
            '--app-border': 'rgba(148, 163, 184, 0.24)',
            '--app-border-strong': 'rgba(148, 163, 184, 0.42)',
            '--app-primary': '#6366f1',
            '--app-primary-2': '#8b5cf6',
            '--app-primary-soft': 'rgba(99, 102, 241, 0.18)',
          }}
        >
          {topSlot && <div className="mb-5">{topSlot}</div>}

          <div className="mb-7 flex flex-col items-center text-center">
            <div
              className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl shadow-ds-glow"
              style={{ backgroundImage: 'var(--app-gradient-primary)' }}
            >
              <Landmark className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>
            )}
          </div>

          {children}

          {footer && (
            <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
              {footer}
            </div>
          )}
        </div>
      </SlideUp>
    </div>
  );
}
