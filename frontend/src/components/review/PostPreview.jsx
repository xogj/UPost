import { useState } from 'react';
import { CalendarClock, Check, Image as ImageIcon, Pencil, X } from 'lucide-react';
import { Badge, Card, IconButton, Input, Textarea } from '@/components/ui';
import { formatHashtags, parseHashtags } from '@/lib/posts.js';

// post_status enum -> badge tone + label
const POST_STATUS = {
  draft: { tone: 'review', label: 'Needs review' },
  approved: { tone: 'queued', label: 'Approved' },
  scheduled: { tone: 'queued', label: 'Scheduled' },
  published: { tone: 'published', label: 'Published' },
  failed: { tone: 'alert', label: 'Failed' },
};

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// In-feed preview of a generated post. Edit caption/hashtags inline, or open
// the scheduler. `post` is the full DB row; `onSave(id, patch)` persists edits
// and `onSchedule(post)` opens the schedule modal.
export function PostPreview({ post, onSave, onSchedule }) {
  const [editing, setEditing] = useState(false);
  const [caption, setCaption] = useState(post.caption || '');
  const [tags, setTags] = useState(formatHashtags(post.hashtags));
  const [busy, setBusy] = useState(false);

  const st = POST_STATUS[post.status] || POST_STATUS.draft;

  async function save() {
    setBusy(true);
    try {
      await onSave?.(post.id, { caption: caption.trim(), hashtags: parseHashtags(tags) });
      setEditing(false);
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    setCaption(post.caption || '');
    setTags(formatHashtags(post.hashtags));
    setEditing(false);
  }

  return (
    <Card padding="sm">
      <div className="row" style={{ alignItems: 'stretch', gap: 12 }}>
        <div
          style={{
            width: 72,
            height: 72,
            flexShrink: 0,
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-sunken)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ImageIcon size={22} color="var(--ink-400)" />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <Badge tone={st.tone} dot>
              {st.label}
            </Badge>
            <span className="muted" style={{ fontSize: 12.5 }}>
              {cap(post.format)}
            </span>
          </div>

          {editing ? (
            <div className="col" style={{ gap: 8 }}>
              <Textarea rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption" />
              <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="#open #house" />
            </div>
          ) : (
            <>
              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  color: 'var(--text-body)',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {post.caption || '(no caption yet)'}
              </p>
              {post.hashtags?.length > 0 && (
                <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--upost-blue)' }}>
                  {formatHashtags(post.hashtags)}
                </p>
              )}
            </>
          )}
        </div>

        <div className="col" style={{ gap: 6, justifyContent: 'center' }}>
          {editing ? (
            <>
              <IconButton variant="solid" size="sm" label="Save" onClick={save} disabled={busy}>
                <Check size={15} />
              </IconButton>
              <IconButton variant="ghost" size="sm" label="Cancel" onClick={cancel} disabled={busy}>
                <X size={15} />
              </IconButton>
            </>
          ) : (
            <>
              <IconButton variant="ghost" size="sm" label="Edit caption" onClick={() => setEditing(true)}>
                <Pencil size={15} />
              </IconButton>
              <IconButton variant="ghost" size="sm" label="Schedule" onClick={() => onSchedule?.(post)}>
                <CalendarClock size={15} />
              </IconButton>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
