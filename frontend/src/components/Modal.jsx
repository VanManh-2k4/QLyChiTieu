import { Modal as DesignModal } from './ui/Modal.jsx';

export function Modal({
  open,
  title,
  onClose,
  children,
  overlayClassName,
  panelClassName,
  maxWidthClassName = 'max-w-2xl',
  ...props
}) {
  return (
    <DesignModal
      open={open}
      title={title}
      onClose={onClose}
      overlayClassName={overlayClassName}
      panelClassName={panelClassName}
      maxWidthClassName={maxWidthClassName}
      {...props}
    >
      {children}
    </DesignModal>
  );
}
