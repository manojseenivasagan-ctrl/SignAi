import { useEffect } from 'react';
import { X } from 'lucide-react';

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'primary',
  onConfirm,
  onCancel,
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sb-modal-title"
      style={{ backgroundColor: 'rgba(15, 13, 38, 0.58)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content sb-card p-2">
          <div className="modal-header border-0 pb-1">
            <h2 id="sb-modal-title" className="modal-title h5 fw-bold">
              {title}
            </h2>
            <button
              type="button"
              className="btn btn-light rounded-circle p-2"
              onClick={onCancel}
              aria-label="Close dialog"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="modal-body pt-2">
            {description && <p className="text-muted mb-3">{description}</p>}
            {children}
          </div>
          <div className="modal-footer border-0 pt-1 d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline-secondary sb-btn" onClick={onCancel}>
              {cancelLabel}
            </button>
            <button type="button" className={`btn btn-${confirmVariant} sb-btn`} onClick={onConfirm}>
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
