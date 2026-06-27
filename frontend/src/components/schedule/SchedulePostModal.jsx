import { useEffect, useState } from 'react';
import { Button, Input, Modal, Select } from '@/components/ui';
import { schedulePosts } from '@/lib/posts.js';

const PLATFORMS = [
  { value: 'instagram', label: 'Instagram (live)' },
  { value: 'facebook', label: 'Facebook (soon)' },
  { value: 'twitter', label: 'X / Twitter (soon)' },
  { value: 'tiktok', label: 'TikTok (soon)' },
];

const postLabel = (p) => {
  const addr = p.listings?.address;
  const cap = p.caption ? p.caption.slice(0, 40) : 'Untitled post';
  return addr ? `${addr} — ${cap}` : cap;
};

// Schedules posts to one platform at one time.
// - Pass `targets` ([{id, caption}]) to schedule a fixed set (ListingDetail).
// - Pass `pickFrom` ([post]) to let the user choose a post first (Calendar).
export function SchedulePostModal({ open, onClose, targets, pickFrom, onDone }) {
  const [platform, setPlatform] = useState('instagram');
  const [when, setWhen] = useState('');
  const [picked, setPicked] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const usePicker = !targets && Array.isArray(pickFrom);

  useEffect(() => {
    if (open && usePicker) setPicked(pickFrom[0]?.id || '');
  }, [open, usePicker, pickFrom]);

  const effectiveTargets = usePicker
    ? pickFrom.filter((p) => p.id === picked)
    : targets || [];
  const ids = effectiveTargets.map((t) => t.id);

  async function submit() {
    setError('');
    if (usePicker && !picked) {
      setError('Choose a post to schedule.');
      return;
    }
    if (!when) {
      setError('Pick a date and time.');
      return;
    }
    if (!ids.length) {
      setError('No posts available to schedule.');
      return;
    }
    setBusy(true);
    try {
      const iso = new Date(when).toISOString();
      await schedulePosts(ids, platform, iso);
      onDone?.();
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Could not schedule.');
    } finally {
      setBusy(false);
    }
  }

  const title = !usePicker && ids.length > 1 ? `Schedule ${ids.length} posts` : 'Schedule post';

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Scheduling…' : 'Schedule'}
          </Button>
        </>
      }
    >
      <div className="col" style={{ gap: 16 }}>
        {usePicker ? (
          pickFrom.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              No posts to schedule yet. Generate posts from a listing first.
            </p>
          ) : (
            <Select
              label="Post"
              options={pickFrom.map((p) => ({ value: p.id, label: postLabel(p) }))}
              value={picked}
              onChange={(e) => setPicked(e.target.value)}
            />
          )
        ) : (
          ids.length === 0 && <p className="muted" style={{ margin: 0 }}>No posts available to schedule.</p>
        )}

        <Select label="Channel" options={PLATFORMS} value={platform} onChange={(e) => setPlatform(e.target.value)} />
        <Input label="Date & time" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        {error && (
          <div role="alert" style={{ fontSize: 13.5, color: 'var(--coral-700)', fontWeight: 500 }}>
            {error}
          </div>
        )}
      </div>
    </Modal>
  );
}
