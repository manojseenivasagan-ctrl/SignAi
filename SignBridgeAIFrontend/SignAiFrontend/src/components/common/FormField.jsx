export function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  required = false,
  placeholder = '',
  autoComplete,
  as = 'input',
  children,
  disabled = false,
}) {
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">
        {label}
        {required && <span className="text-danger ms-1" aria-hidden="true">*</span>}
      </label>

      {as === 'select' ? (
        <select
          id={id}
          className={`form-select sb-input ${error ? 'is-invalid' : ''}`}
          value={value}
          onChange={onChange}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        >
          {children}
        </select>
      ) : (
        <input
          id={id}
          type={type}
          className={`form-control sb-input ${error ? 'is-invalid' : ''}`}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
      )}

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
