/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      fontSize: {
        'page-title': ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.025em', fontWeight: '700' }],
        'section-title': ['1.125rem', { lineHeight: '1.625rem', letterSpacing: '-0.015em', fontWeight: '600' }],
        'kpi': ['1.625rem', { lineHeight: '2rem', letterSpacing: '-0.025em', fontWeight: '700' }],
        'eyebrow': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.14em', fontWeight: '600' }],
      },
      colors: {
        app: {
          bg: 'var(--app-bg)',
          accent: 'var(--app-bg-accent)',
          surface: 'var(--app-surface)',
          soft: 'var(--app-surface-soft)',
          elevated: 'var(--app-surface-elevated)',
          border: 'var(--app-border)',
          'border-strong': 'var(--app-border-strong)',
          text: 'var(--app-text)',
          'text-secondary': 'var(--app-text-secondary)',
          muted: 'var(--app-text-muted)',
          subtle: 'var(--app-text-subtle)',
          primary: 'var(--app-primary)',
          'primary-2': 'var(--app-primary-2)',
          income: 'var(--app-income)',
          expense: 'var(--app-expense)',
          savings: 'var(--app-savings)',
          success: 'var(--app-success)',
          warning: 'var(--app-warning)',
          danger: 'var(--app-danger)',
          info: 'var(--app-info)',
        },
      },
      borderRadius: {
        'ds-sm': '0.5rem',
        'ds-md': '0.75rem',
        'ds-lg': '1rem',
        'ds-xl': '1.25rem',
        'ds-2xl': '1.5rem',
      },
      boxShadow: {
        card: 'var(--app-shadow-md)',
        'ds-sm': 'var(--app-shadow-sm)',
        'ds-md': 'var(--app-shadow-md)',
        'ds-lg': 'var(--app-shadow-lg)',
        'ds-glass': 'var(--app-shadow-glass)',
        'ds-glow': 'var(--app-shadow-glow)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.25s ease-out both',
        'slide-up': 'slide-up 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'scale-in': 'scale-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
      },
      transitionTimingFunction: {
        'ds-spring': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
