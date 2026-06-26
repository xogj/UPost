import { useId, useState } from 'react';

// Multiline text field that matches the Input look (the design system's
// Input is single-line only).
export function Textarea({ label, error, help, rows = 4, disabled, id, style = {}, ...rest }) {
  const [focus, setFocus] = useState(false);
  const fallback = useId();
  const inputId = id || fallback;
  const msgId = `${inputId}-msg`;
  const borderColor = error ? 'var(--coral-500)' : focus ? 'var(--border-focus)' : 'var(--border-default)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontFamily: 'var(--font-sans)', ...style }}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-strong)' }}>
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || help ? msgId : undefined}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          resize: 'vertical',
          padding: '10px 12px',
          background: disabled ? 'var(--surface-sunken)' : 'var(--surface-card)',
          border: `1px solid ${borderColor}`,
          borderRadius: 'var(--radius-md)',
          boxShadow: focus ? 'var(--shadow-focus)' : 'none',
          fontFamily: 'var(--font-sans)',
          fontSize: 15,
          color: 'var(--text-strong)',
          outline: 'none',
          transition: 'border-color var(--duration-fast), box-shadow var(--duration-fast)',
          minWidth: 0,
        }}
        {...rest}
      />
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
