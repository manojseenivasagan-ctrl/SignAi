import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  required = false,
  placeholder = 'Enter password',
  autoComplete = 'current-password',
}) {
  const [visible, setVisible] = useState(false);
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">
        {label}
        {required && <span className="text-danger ms-1" aria-hidden="true">*</span>}
      </label>

      <div className="input-group">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={`form-control sb-input ${error ? 'is-invalid' : ''}`}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="btn btn-outline-secondary px-3"
          style={{ minHeight: '48px', borderTopRightRadius: '0.85rem', borderBottomRightRadius: '0.85rem' }}
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>

      {hint && (
        <div id={hintId} className="form-text text-muted small mt-1">
          {hint}
        </div>
      )}
      {error && (
        <div id={errorId} className="invalid-feedback d-block fw-medium" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
