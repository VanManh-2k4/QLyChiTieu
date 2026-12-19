export const THEME_STORAGE_KEY = 'app_theme';

const LIGHT_SEMANTIC_TOKENS = {
  '--app-income': '#059669',
  '--app-income-text': '#047857',
  '--app-income-soft': 'rgba(16, 185, 129, 0.11)',
  '--app-income-border': 'rgba(16, 185, 129, 0.28)',
  '--app-gradient-income': 'linear-gradient(135deg, #10b981 0%, #0d9488 100%)',

  '--app-expense': '#e11d48',
  '--app-expense-text': '#be123c',
  '--app-expense-soft': 'rgba(244, 63, 94, 0.10)',
  '--app-expense-border': 'rgba(244, 63, 94, 0.26)',
  '--app-gradient-expense': 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',

  '--app-savings': '#0284c7',
  '--app-savings-text': '#0369a1',
  '--app-savings-soft': 'rgba(14, 165, 233, 0.11)',
  '--app-savings-border': 'rgba(14, 165, 233, 0.28)',
  '--app-gradient-savings': 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)',

  '--app-success': '#059669',
  '--app-success-text': '#047857',
  '--app-success-soft': 'rgba(16, 185, 129, 0.11)',
  '--app-success-border': 'rgba(16, 185, 129, 0.28)',

  '--app-warning': '#d97706',
  '--app-warning-text': '#b45309',
  '--app-warning-soft': 'rgba(245, 158, 11, 0.12)',
  '--app-warning-border': 'rgba(245, 158, 11, 0.30)',

  '--app-danger': '#e11d48',
  '--app-danger-text': '#be123c',
  '--app-danger-soft': 'rgba(244, 63, 94, 0.10)',
  '--app-danger-border': 'rgba(244, 63, 94, 0.26)',

  '--app-info': '#2563eb',
  '--app-info-text': '#1d4ed8',
  '--app-info-soft': 'rgba(59, 130, 246, 0.10)',
  '--app-info-border': 'rgba(59, 130, 246, 0.26)',

  '--app-shadow-sm': '0 1px 2px 0 rgba(15, 23, 42, 0.04), 0 1px 3px 0 rgba(15, 23, 42, 0.05)',
  '--app-shadow-md': '0 8px 24px -8px rgba(15, 23, 42, 0.10), 0 2px 6px -2px rgba(15, 23, 42, 0.05)',
  '--app-shadow-lg': '0 20px 44px -16px rgba(15, 23, 42, 0.16), 0 6px 14px -6px rgba(15, 23, 42, 0.08)',
  '--app-shadow-glass': '0 8px 32px -12px rgba(15, 23, 42, 0.10), inset 0 1px 0 0 rgba(255, 255, 255, 0.72)',
  '--app-skeleton-base': 'rgba(226, 232, 240, 0.85)',
  '--app-skeleton-highlight': 'rgba(248, 250, 252, 0.95)',
  '--app-overlay': 'rgba(15, 23, 42, 0.36)',
};

const DARK_SEMANTIC_TOKENS = {
  '--app-income': '#34d399',
  '--app-income-text': '#6ee7b7',
  '--app-income-soft': 'rgba(52, 211, 153, 0.14)',
  '--app-income-border': 'rgba(52, 211, 153, 0.32)',
  '--app-gradient-income': 'linear-gradient(135deg, #10b981 0%, #0d9488 100%)',

  '--app-expense': '#fb7185',
  '--app-expense-text': '#fda4af',
  '--app-expense-soft': 'rgba(251, 113, 133, 0.14)',
  '--app-expense-border': 'rgba(251, 113, 133, 0.32)',
  '--app-gradient-expense': 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',

  '--app-savings': '#38bdf8',
  '--app-savings-text': '#7dd3fc',
  '--app-savings-soft': 'rgba(56, 189, 248, 0.14)',
  '--app-savings-border': 'rgba(56, 189, 248, 0.32)',
  '--app-gradient-savings': 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)',

  '--app-success': '#34d399',
  '--app-success-text': '#6ee7b7',
  '--app-success-soft': 'rgba(52, 211, 153, 0.14)',
  '--app-success-border': 'rgba(52, 211, 153, 0.32)',

  '--app-warning': '#fbbf24',
  '--app-warning-text': '#fcd34d',
  '--app-warning-soft': 'rgba(251, 191, 36, 0.14)',
  '--app-warning-border': 'rgba(251, 191, 36, 0.32)',

  '--app-danger': '#fb7185',
  '--app-danger-text': '#fda4af',
  '--app-danger-soft': 'rgba(251, 113, 133, 0.14)',
  '--app-danger-border': 'rgba(251, 113, 133, 0.32)',

  '--app-info': '#60a5fa',
  '--app-info-text': '#93c5fd',
  '--app-info-soft': 'rgba(96, 165, 250, 0.14)',
  '--app-info-border': 'rgba(96, 165, 250, 0.32)',

  '--app-shadow-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.30), 0 1px 3px 0 rgba(0, 0, 0, 0.24)',
  '--app-shadow-md': '0 10px 28px -10px rgba(0, 0, 0, 0.45), 0 2px 8px -2px rgba(0, 0, 0, 0.30)',
  '--app-shadow-lg': '0 24px 54px -18px rgba(0, 0, 0, 0.60), 0 8px 18px -8px rgba(0, 0, 0, 0.40)',
  '--app-shadow-glass': '0 12px 36px -14px rgba(0, 0, 0, 0.50), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)',
  '--app-skeleton-base': 'rgba(30, 41, 59, 0.85)',
  '--app-skeleton-highlight': 'rgba(51, 65, 85, 0.80)',
  '--app-overlay': 'rgba(2, 6, 23, 0.68)',
};

export const APP_THEMES = [
  {
    id: 'indigo',
    name: 'Indigo',
    description: 'Sang trọng, chuyên nghiệp',
    isDark: false,
    colors: ['#4f46e5', '#7c3aed', '#f8fafc'],
    tokens: {
      '--app-bg': '#f4f6fc',
      '--app-bg-accent': '#edf1ff',
      '--app-surface': '#ffffff',
      '--app-surface-soft': '#f7f9ff',
      '--app-surface-elevated': '#ffffff',
      '--app-surface-glass': 'rgba(255, 255, 255, 0.78)',
      '--app-surface-glass-strong': 'rgba(255, 255, 255, 0.90)',
      '--app-text': '#0f172a',
      '--app-text-secondary': '#334155',
      '--app-text-muted': '#64748b',
      '--app-text-subtle': '#94a3b8',
      '--app-border': '#e2e8f4',
      '--app-border-strong': '#cbd5e8',
      '--app-border-glass': 'rgba(255, 255, 255, 0.70)',
      '--app-primary': '#4f46e5',
      '--app-primary-2': '#7c3aed',
      '--app-primary-soft': 'rgba(79, 70, 229, 0.10)',
      '--app-primary-border': 'rgba(79, 70, 229, 0.24)',
      '--app-primary-contrast': '#ffffff',
      '--app-ring': 'rgba(79, 70, 229, 0.24)',
      '--app-gradient-primary': 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #9333ea 100%)',
      '--app-gradient-accent': 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #d946ef 100%)',
      '--app-gradient-mesh':
        'radial-gradient(at 8% 4%, rgba(99, 102, 241, 0.11) 0px, transparent 48%), radial-gradient(at 92% 6%, rgba(168, 85, 247, 0.09) 0px, transparent 44%), radial-gradient(at 50% 96%, rgba(56, 189, 248, 0.08) 0px, transparent 52%)',
      '--app-shadow-glow': '0 10px 28px -8px rgba(79, 70, 229, 0.36)',
      ...LIGHT_SEMANTIC_TOKENS,
    },
  },
  {
    id: 'emerald',
    name: 'Emerald',
    description: 'Nhẹ mắt, dễ theo dõi số liệu',
    isDark: false,
    colors: ['#059669', '#0f766e', '#f0fdf4'],
    tokens: {
      '--app-bg': '#f1faf6',
      '--app-bg-accent': '#e6f7ef',
      '--app-surface': '#ffffff',
      '--app-surface-soft': '#f0fdf8',
      '--app-surface-elevated': '#ffffff',
      '--app-surface-glass': 'rgba(255, 255, 255, 0.78)',
      '--app-surface-glass-strong': 'rgba(255, 255, 255, 0.90)',
      '--app-text': '#052e2b',
      '--app-text-secondary': '#1f4e4a',
      '--app-text-muted': '#476e6a',
      '--app-text-subtle': '#7c9f9b',
      '--app-border': '#cee8df',
      '--app-border-strong': '#a8d5c6',
      '--app-border-glass': 'rgba(255, 255, 255, 0.72)',
      '--app-primary': '#059669',
      '--app-primary-2': '#0f766e',
      '--app-primary-soft': 'rgba(5, 150, 105, 0.11)',
      '--app-primary-border': 'rgba(5, 150, 105, 0.25)',
      '--app-primary-contrast': '#ffffff',
      '--app-ring': 'rgba(5, 150, 105, 0.24)',
      '--app-gradient-primary': 'linear-gradient(135deg, #059669 0%, #0d9488 58%, #0f766e 100%)',
      '--app-gradient-accent': 'linear-gradient(135deg, #10b981 0%, #14b8a6 55%, #0ea5e9 100%)',
      '--app-gradient-mesh':
        'radial-gradient(at 8% 4%, rgba(16, 185, 129, 0.11) 0px, transparent 48%), radial-gradient(at 92% 8%, rgba(20, 184, 166, 0.09) 0px, transparent 44%), radial-gradient(at 50% 96%, rgba(14, 165, 233, 0.07) 0px, transparent 52%)',
      '--app-shadow-glow': '0 10px 28px -8px rgba(5, 150, 105, 0.34)',
      ...LIGHT_SEMANTIC_TOKENS,
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    description: 'Nổi bật nhưng vẫn rõ ràng',
    isDark: false,
    colors: ['#ea580c', '#db2777', '#fff7ed'],
    tokens: {
      '--app-bg': '#fff6f0',
      '--app-bg-accent': '#ffece0',
      '--app-surface': '#ffffff',
      '--app-surface-soft': '#fff3ef',
      '--app-surface-elevated': '#ffffff',
      '--app-surface-glass': 'rgba(255, 255, 255, 0.80)',
      '--app-surface-glass-strong': 'rgba(255, 255, 255, 0.92)',
      '--app-text': '#321204',
      '--app-text-secondary': '#5c2810',
      '--app-text-muted': '#8a4d32',
      '--app-text-subtle': '#b27b62',
      '--app-border': '#f5d9c9',
      '--app-border-strong': '#eabfa8',
      '--app-border-glass': 'rgba(255, 255, 255, 0.72)',
      '--app-primary': '#ea580c',
      '--app-primary-2': '#db2777',
      '--app-primary-soft': 'rgba(234, 88, 12, 0.11)',
      '--app-primary-border': 'rgba(234, 88, 12, 0.25)',
      '--app-primary-contrast': '#ffffff',
      '--app-ring': 'rgba(234, 88, 12, 0.24)',
      '--app-gradient-primary': 'linear-gradient(135deg, #ea580c 0%, #e11d48 58%, #db2777 100%)',
      '--app-gradient-accent': 'linear-gradient(135deg, #f97316 0%, #ec4899 55%, #a855f7 100%)',
      '--app-gradient-mesh':
        'radial-gradient(at 8% 4%, rgba(249, 115, 22, 0.10) 0px, transparent 48%), radial-gradient(at 92% 6%, rgba(219, 39, 119, 0.08) 0px, transparent 44%), radial-gradient(at 50% 96%, rgba(245, 158, 11, 0.08) 0px, transparent 52%)',
      '--app-shadow-glow': '0 10px 28px -8px rgba(234, 88, 12, 0.34)',
      ...LIGHT_SEMANTIC_TOKENS,
    },
  },
  {
    id: 'slate',
    name: 'Slate Dark',
    description: 'Tương phản cao, làm việc ban đêm',
    isDark: true,
    colors: ['#1e293b', '#334155', '#0f172a'],
    tokens: {
      '--app-bg': '#0a101d',
      '--app-bg-accent': '#11192c',
      '--app-surface': '#111a2e',
      '--app-surface-soft': '#18233c',
      '--app-surface-elevated': '#1b2742',
      '--app-surface-glass': 'rgba(17, 26, 46, 0.72)',
      '--app-surface-glass-strong': 'rgba(17, 26, 46, 0.88)',
      '--app-text': '#f1f5f9',
      '--app-text-secondary': '#cbd5e1',
      '--app-text-muted': '#94a3b8',
      '--app-text-subtle': '#64748b',
      '--app-border': 'rgba(148, 163, 184, 0.18)',
      '--app-border-strong': 'rgba(148, 163, 184, 0.30)',
      '--app-border-glass': 'rgba(255, 255, 255, 0.10)',
      '--app-primary': '#6366f1',
      '--app-primary-2': '#8b5cf6',
      '--app-primary-soft': 'rgba(99, 102, 241, 0.18)',
      '--app-primary-border': 'rgba(129, 140, 248, 0.36)',
      '--app-primary-contrast': '#ffffff',
      '--app-ring': 'rgba(129, 140, 248, 0.38)',
      '--app-gradient-primary': 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 58%, #a855f7 100%)',
      '--app-gradient-accent': 'linear-gradient(135deg, #38bdf8 0%, #6366f1 55%, #a855f7 100%)',
      '--app-gradient-mesh':
        'radial-gradient(at 8% 4%, rgba(99, 102, 241, 0.18) 0px, transparent 48%), radial-gradient(at 92% 6%, rgba(139, 92, 246, 0.15) 0px, transparent 45%), radial-gradient(at 50% 96%, rgba(14, 165, 233, 0.11) 0px, transparent 52%)',
      '--app-shadow-glow': '0 12px 32px -8px rgba(99, 102, 241, 0.45)',
      ...DARK_SEMANTIC_TOKENS,
    },
  },
];

export function getThemeById(themeId) {
  return APP_THEMES.find((theme) => theme.id === themeId) || APP_THEMES[0];
}

export function getStoredThemeId() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return getThemeById(stored).id;
  } catch {
    return APP_THEMES[0].id;
  }
}

export function applyTheme(themeId) {
  const theme = getThemeById(themeId);
  const root = document.documentElement;
  root.setAttribute('data-app-theme', theme.id);
  root.classList.toggle('dark', Boolean(theme.isDark));
  Object.entries(theme.tokens).forEach(([token, value]) => {
    root.style.setProperty(token, value);
  });
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage errors (private mode / quota)
  }
  return theme;
}

export function isDarkTheme(themeId = getStoredThemeId()) {
  return Boolean(getThemeById(themeId).isDark);
}
