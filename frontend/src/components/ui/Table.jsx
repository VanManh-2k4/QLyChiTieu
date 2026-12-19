import { cn } from '../../utils/cn.js';

export function Table({ children, className = '', containerClassName = '' }) {
  return (
    <div
      data-ds=""
      className={cn(
        'w-full overflow-x-auto ds-scrollbar rounded-2xl border border-app-border bg-app-surface',
        containerClassName
      )}
    >
      <table className={cn('w-full border-collapse text-left text-sm', className)}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ children, className = '' }) {
  return (
    <thead
      data-ds=""
      className={cn(
        'border-b border-app-border bg-app-soft/80 text-eyebrow uppercase text-app-muted',
        className
      )}
    >
      {children}
    </thead>
  );
}

export function TableBody({ children, className = '' }) {
  return (
    <tbody data-ds="" className={cn('divide-y divide-app-border', className)}>
      {children}
    </tbody>
  );
}

export function TableRow({ children, hoverable = true, className = '', ...props }) {
  return (
    <tr
      data-ds=""
      className={cn(
        'transition-colors duration-150',
        hoverable && 'hover:bg-app-soft/70',
        className
      )}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TableHead({ children, align = 'left', className = '', ...props }) {
  const alignClass =
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <th
      data-ds=""
      className={cn('px-4 py-3 font-semibold whitespace-nowrap', alignClass, className)}
      {...props}
    >
      {children}
    </th>
  );
}

export function TableCell({ children, align = 'left', numeric = false, className = '', ...props }) {
  const alignClass =
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <td
      data-ds=""
      className={cn(
        'px-4 py-3.5 text-app-text-secondary',
        numeric && 'ds-tabular font-medium text-app-text whitespace-nowrap',
        alignClass,
        className
      )}
      {...props}
    >
      {children}
    </td>
  );
}

export function TableEmpty({ colSpan = 1, message = 'Không có dữ liệu', icon: Icon }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center">
        <div className="flex flex-col items-center gap-2 text-app-muted">
          {Icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-app-soft border border-app-border">
              <Icon className="h-5 w-5 text-app-subtle" />
            </div>
          )}
          <p className="text-sm font-medium">{message}</p>
        </div>
      </td>
    </tr>
  );
}
