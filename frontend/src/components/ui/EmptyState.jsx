import { cn } from '../../utils/cn.js';

export function EmptyState({
  icon: Icon,
  title = 'Chưa có dữ liệu',
  description,
  action,
  className = '',
}) {
  return (
    <div
      data-ds=""
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-app-border-strong bg-app-soft/50 px-6 py-12 text-center',
        className
      )}
    >
      {Icon && (
        <div
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border"
          style={{
            backgroundColor: 'var(--app-primary-soft)',
            borderColor: 'var(--app-primary-border)',
            color: 'var(--app-primary)',
          }}
        >
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h4 className="text-base font-semibold text-app-text">{title}</h4>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-app-muted">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
