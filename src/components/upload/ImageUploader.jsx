import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

// Drag-and-drop uploader. In production this uploads directly to a Supabase
// Storage bucket and inserts an `images` row; a trigger/Edge Function then
// enhances the photo. This is the presentational shell.
//
// Implemented as a <button> (not a <label>) so it is keyboard-focusable and
// activatable; it triggers the hidden file input via a ref.
export function ImageUploader({ onFiles }) {
  const [over, setOver] = useState(false);
  const inputRef = useRef(null);

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (onFiles) onFiles(Array.from(e.dataTransfer.files));
      }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        width: '100%',
        padding: '40px 24px',
        textAlign: 'center',
        background: over ? 'var(--mint-100)' : 'var(--surface-card)',
        border: `2px dashed ${over ? 'var(--mint-500)' : 'var(--border-default)'}`,
        borderRadius: 'var(--radius-lg)',
        transition: 'background var(--duration-fast), border-color var(--duration-fast)',
        cursor: 'pointer',
        font: 'inherit',
        color: 'inherit',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => onFiles && onFiles(Array.from(e.target.files))}
      />
      <span
        style={{
          width: 44,
          height: 44,
          borderRadius: 'var(--radius-md)',
          background: 'var(--surface-sunken)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <UploadCloud size={22} color="var(--upost-blue)" />
      </span>
      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-strong)' }}>
        Drop listing photos here
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
        JPEG, PNG, HEIC or WebP · up to 25&nbsp;MB each
      </div>
    </button>
  );
}
