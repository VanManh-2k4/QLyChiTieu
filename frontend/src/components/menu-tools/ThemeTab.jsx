import { CheckCircle2, Moon, Sun } from 'lucide-react';
import { APP_THEMES } from '../../utils/theme.js';
import { Badge } from '../ui/index.js';

export function ThemeTab({ selectedTheme, onSelectTheme }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-section-title text-app-text">Giao diện & Bảng màu</h2>
        <p className="mt-1 text-sm text-app-muted">
          Chọn chủ đề phù hợp cho toàn bộ ứng dụng. Thay đổi được áp dụng và lưu tự động.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {APP_THEMES.map((theme) => {
          const active = selectedTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onSelectTheme(theme.id)}
              className="group relative flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-200 ds-hover-lift ds-focus-ring"
              style={
                active
                  ? {
                      backgroundColor: 'var(--app-primary-soft)',
                      borderColor: 'var(--app-primary)',
                    }
                  : {
                      backgroundColor: 'var(--app-surface)',
                      borderColor: 'var(--app-border)',
                    }
              }
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {theme.isDark ? (
                      <Moon className="h-4 w-4 text-app-primary" />
                    ) : (
                      <Sun className="h-4 w-4 text-app-warning" />
                    )}
                    <p className="text-base font-bold text-app-text">{theme.name}</p>
                  </div>
                  {active && (
                    <Badge variant="primary" size="sm" icon={CheckCircle2}>
                      Đang dùng
                    </Badge>
                  )}
                </div>

                {/* Mini UI preview bar */}
                <div
                  className="mt-4 overflow-hidden rounded-xl border p-3"
                  style={{
                    backgroundColor: theme.tokens['--app-bg'],
                    borderColor: theme.tokens['--app-border'],
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-6 w-6 rounded-lg"
                        style={{ backgroundImage: theme.tokens['--app-gradient-primary'] }}
                      />
                      <div className="space-y-1">
                        <span
                          className="block h-2 w-16 rounded-full"
                          style={{ backgroundColor: theme.tokens['--app-text'] }}
                        />
                        <span
                          className="block h-1.5 w-10 rounded-full opacity-55"
                          style={{ backgroundColor: theme.tokens['--app-text-muted'] }}
                        />
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {theme.colors.map((color) => (
                        <span
                          key={color}
                          className="h-5 w-5 rounded-full border border-white/50 shadow-sm"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs font-medium text-app-muted">
                {theme.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
