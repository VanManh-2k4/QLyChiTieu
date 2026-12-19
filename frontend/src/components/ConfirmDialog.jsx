import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal.jsx';
import { Button } from './ui/Button.jsx';

export function ConfirmDialog({
  open,
  title = 'Xác nhận thao tác',
  message = 'Bạn có chắc muốn tiếp tục?',
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  const buttonVariant = variant === 'danger' ? 'danger' : 'primary';

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
    >
      <div className="space-y-5">
        <div
          className="flex items-start gap-3 rounded-xl border p-3.5"
          style={{
            backgroundColor:
              variant === 'danger' ? 'var(--app-warning-soft)' : 'var(--app-primary-soft)',
            borderColor:
              variant === 'danger' ? 'var(--app-warning-border)' : 'var(--app-primary-border)',
          }}
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0"
            style={{
              color: variant === 'danger' ? 'var(--app-warning)' : 'var(--app-primary)',
            }}
          />
          <p
            className="text-sm font-medium leading-relaxed"
            style={{
              color: variant === 'danger' ? 'var(--app-warning-text)' : 'var(--app-text)',
            }}
          >
            {message}
          </p>
        </div>
        <div className="flex justify-end gap-2.5">
          <Button variant="outline" onClick={onCancel}>
            {cancelText}
          </Button>
          <Button variant={buttonVariant} onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
