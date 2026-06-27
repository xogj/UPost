import { useEffect, useState } from 'react';
import { AlertTriangle, Building2, CalendarClock, Download, LineChart, Send } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell.jsx';
import { Button, Card, Stat } from '@/components/ui';
import { getDashboardStats } from '@/lib/profile.js';

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    getDashboardStats()
      .then((s) => active && setStats(s))
      .catch(() => active && setStats({ listings: 0, published: 0, scheduled: 0, failed: 0 }));
    return () => {
      active = false;
    };
  }, []);

  const show = (n) => (stats ? String(n) : '—');

  return (
    <AppShell
      title="Dashboard"
      subtitle="Account overview"
      right={
        <Button variant="secondary" size="sm" iconLeft={<Download size={15} />}>
          Export
        </Button>
      }
    >
      <div className="canvas">
        <span className="eyebrow" style={{ display: 'block', marginBottom: 16 }}>
          Overview
        </span>

        <div className="grid-4" style={{ marginBottom: 16 }}>
          <Stat label="Posts published" value={show(stats?.published)} note="all time" showTrend={false} icon={Send} />
          <Stat label="Listings" value={show(stats?.listings)} note="total" showTrend={false} icon={Building2} />
          <Stat label="Scheduled" value={show(stats?.scheduled)} note="upcoming" showTrend={false} icon={CalendarClock} />
          <Stat
            label="Failed posts"
            value={show(stats?.failed)}
            note="needs attention"
            positive={!stats?.failed}
            showTrend={false}
            icon={AlertTriangle}
          />
        </div>

        {/* Engagement analytics are not wired to real data yet — show an honest
            placeholder rather than fabricated numbers. */}
        <Card>
          <div
            className="col"
            style={{ alignItems: 'center', textAlign: 'center', gap: 10, padding: '32px 24px' }}
          >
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
              <LineChart size={22} color="var(--upost-blue)" />
            </span>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-strong)', margin: 0 }}>
              Engagement analytics coming soon
            </h2>
            <p className="muted" style={{ fontSize: 14, maxWidth: 380, margin: 0 }}>
              Once your posts start publishing, per-day engagement and channel performance will appear
              here.
            </p>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
