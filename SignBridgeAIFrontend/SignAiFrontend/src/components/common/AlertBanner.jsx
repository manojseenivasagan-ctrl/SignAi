import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export function AlertBanner({ variant = 'danger', message, onClose }) {
  if (!message) return null;

  const variantMap = {
    danger: { bsClass: 'alert-danger', Icon: AlertCircle },
    success: { bsClass: 'alert-success', Icon: CheckCircle2 },
    info: { bsClass: 'alert-info', Icon: Info },
    warning: { bsClass: 'alert-warning', Icon: AlertCircle },
  };

  const { bsClass, Icon } = variantMap[variant] || variantMap.info;

  return (
    <div
      className={`alert ${bsClass} d-flex align-items-start gap-2 rounded-4 border-2`}
      role="alert"
    >
      <Icon size={20} className="flex-shrink-0 mt-1" aria-hidden="true" />
      <div className="flex-grow-1 fw-medium">{message}</div>
      {onClose && (
        <button
          type="button"
          className="btn btn-sm btn-link text-reset p-0"
          onClick={onClose}
          aria-label="Dismiss notification"
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
