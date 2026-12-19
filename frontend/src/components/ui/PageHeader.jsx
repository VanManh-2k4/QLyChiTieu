import { cn } from '../../utils/cn.js';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className = '',
}) {
  return (
    <header
      data-ds=""
      className={cn(
        'flex flex-col gap-4 border-b border-app-border pb-5 md:flex-row md:items-end md:justify-between',
        className
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-eyebrow uppercase text-app-primary">{eyebrow}</p>
        )}
        <h1 className="mt-1 text-page-title text-app-text">{title}</h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-app-muted">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </header>
  );
}
