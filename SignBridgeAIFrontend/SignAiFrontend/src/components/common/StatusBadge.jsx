import { AlertTriangle, CheckCircle2, CircleSlash } from 'lucide-react';

export function StatusBadge({ state = 'off', label, icon: CustomIcon }) {
  const styles = {
    active: { className: 'sb-status-chip sb-status-active', Icon: CheckCircle2 },
    warn: { className: 'sb-status-chip sb-status-warn', Icon: AlertTriangle },
    off: { className: 'sb-status-chip sb-status-off', Icon: CircleSlash },
  };

  const config = styles[state] || styles.off;
  const Icon = CustomIcon || config.Icon;

  return (
    <span className={config.className} role="status">
      <Icon size={15} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
