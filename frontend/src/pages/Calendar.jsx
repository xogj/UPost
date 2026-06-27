import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell.jsx';
import { Badge, Button, Card, IconButton } from '@/components/ui';
import { SchedulePostModal } from '@/components/schedule/SchedulePostModal.jsx';
import { getScheduleEntries } from '@/lib/schedule.js';
import { getSchedulablePosts } from '@/lib/posts.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const PLATFORM = {
  instagram: { label: 'Instagram', color: 'var(--upost-coral)' },
  facebook: { label: 'Facebook', color: 'var(--upost-blue)' },
  twitter: { label: 'X / Twitter', color: 'var(--upost-ink)' },
  tiktok: { label: 'TikTok', color: 'var(--upost-mint)' },
};

const STATUS_TONE = {
  scheduled: 'queued',
  publishing: 'posting',
  published: 'published',
  failed: 'alert',
  cancelled: 'neutral',
};

// Monday of the current week (local time), at 00:00.
function startOfWeek() {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dow = (d.getDay() + 6) % 7; // 0 = Monday
  d.setDate(d.getDate() - dow);
  return d;
}

function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function fmtDay(d) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function Calendar() {
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current week
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState('');
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [pickFrom, setPickFrom] = useState([]);

  const weekStart = useMemo(() => {
    const d = startOfWeek();
    d.setDate(d.getDate() + weekOffset * 7);
    return d;
  }, [weekOffset]);
  const weekEnd = useMemo(() => {
    const e = new Date(weekStart);
    e.setDate(e.getDate() + 7);
    return e;
  }, [weekStart]);

  const rangeLabel = useMemo(() => {
    const last = new Date(weekStart);
    last.setDate(last.getDate() + 6);
    return `${fmtDay(weekStart)} – ${fmtDay(last)}`;
  }, [weekStart]);

  const loadEntries = useCallback(() => {
    return getScheduleEntries(weekStart.toISOString(), weekEnd.toISOString())
      .then((data) => setEntries(data))
      .catch((err) => setError(err?.message || 'Failed to load schedule'));
  }, [weekStart, weekEnd]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  async function openScheduler() {
    setError('');
    try {
      const posts = await getSchedulablePosts();
      setPickFrom(posts);
      setSchedulerOpen(true);
    } catch (err) {
      setError(err?.message || 'Could not load posts to schedule');
    }
  }

  // Bucket entries into the 7 weekday columns.
  const byDay = useMemo(() => {
    const buckets = [[], [], [], [], [], [], []];
    for (const e of entries || []) {
      const d = new Date(e.scheduled_at);
      const dow = (d.getDay() + 6) % 7;
      if (dow >= 0 && dow < 7) buckets[dow].push(e);
    }
    return buckets;
  }, [entries]);

  return (
    <AppShell
      title="Content calendar"
      subtitle="Scheduled & published posts"
      right={
        <Button size="sm" iconLeft={<Plus size={15} />} onClick={openScheduler}>
          Schedule post
        </Button>
      }
    >
      <div className="canvas">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
          <div className="row" style={{ gap: 8 }}>
            <IconButton variant="outline" label="Previous week" onClick={() => setWeekOffset((o) => o - 1)}>
              <ChevronLeft size={16} />
            </IconButton>
            <IconButton variant="outline" label="Next week" onClick={() => setWeekOffset((o) => o + 1)}>
              <ChevronRight size={16} />
            </IconButton>
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-strong)' }}>{rangeLabel}</span>
          </div>
          {weekOffset !== 0 && (
            <Button variant="ghost" size="sm" onClick={() => setWeekOffset(0)}>
              This week
            </Button>
          )}
        </div>

        {error && (
          <Card>
            <p role="alert" style={{ color: 'var(--coral-700)', margin: 0 }}>
              {error}
            </p>
          </Card>
        )}

        {!error && entries && entries.length === 0 && (
          <Card>
            <p className="muted" style={{ margin: 0, textAlign: 'center', padding: '12px 0' }}>
              Nothing scheduled for this week. Schedule a post from a listing to see it here.
            </p>
          </Card>
        )}

        {!error && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 12 }}>
            {DAYS.map((d, i) => {
              const date = new Date(weekStart);
              date.setDate(date.getDate() + i);
              return (
                <div key={d} className="col" style={{ gap: 10 }}>
                  <div style={{ textAlign: 'center' }}>
                    <div className="eyebrow">{d}</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-strong)' }}>{date.getDate()}</div>
                  </div>
                  <div className="col" style={{ gap: 8, minHeight: 120 }}>
                    {byDay[i].map((s) => {
                      const plat = PLATFORM[s.platform] || { label: s.platform, color: 'var(--ink-400)' };
                      const title = s.posts?.listings?.address || s.posts?.caption || 'Scheduled post';
                      return (
                        <Card key={s.id} padding="sm" interactive radius="md">
                          <div className="row" style={{ gap: 6, marginBottom: 6 }}>
                            <span
                              aria-hidden="true"
                              style={{ width: 8, height: 8, borderRadius: 999, background: plat.color }}
                            />
                            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
                              {fmtTime(s.scheduled_at)}
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              color: 'var(--text-strong)',
                              marginBottom: 8,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {title}
                          </div>
                          <Badge tone={STATUS_TONE[s.status] || 'neutral'} dot>
                            {plat.label}
                          </Badge>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <SchedulePostModal
        open={schedulerOpen}
        pickFrom={pickFrom}
        onClose={() => setSchedulerOpen(false)}
        onDone={loadEntries}
      />
    </AppShell>
  );
}
