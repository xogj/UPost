import { useId, useState } from 'react';

// Native select styled to match Input. options: [{ value, label }] or strings.
export function Select({ label, error, help, options = [], disabled, id, style = {}, ...rest }) {
  const [focus, setFocus] = useState(false);
  const fallback = useId();
  const inputId = id || fallback;
  const msgId = `${inputId}-msg`;
  const borderColor = error ? 'var(--coral-500)' : focus ? 'var(--border-focus)' : 'var(--border-default)';
  const norm = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontFamily: 'var(--font-sans)', ...style }}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-strong)' }}>
          {label}
        </label>
      )}
      <select
        id={inputId}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || help ? msgId : undefined}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          height: 42,
          padding: '0 12px',
          background: disabled ? 'var(--surface-sunken)' : 'var(--surface-card)',
          border: `1px solid ${borderColor}`,
          borderRadius: 'var(--radius-md)',
          boxShadow: focus ? 'var(--shadow-focus)' : 'none',
          fontFamily: 'var(--font-sans)',
          fontSize: 15,
          color: 'var(--text-strong)',
          outline: 'none',
          cursor: disabled ? 'not-allowed' : 'pointer',
          transition: 'border-color var(--duration-fast), box-shadow var(--duration-fast)',
        }}
        {...rest}
      >
        {norm.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      {(error || help) && (
        <span
          id={msgId}
          role={error ? 'alert' : undefined}
          style={{ fontSize: 12.5, color: error ? 'var(--coral-700)' : 'var(--text-muted)' }}
        >
          {error || help}
        </span>
      )}
    </div>
  );
}
