import { TrendingDown, TrendingUp } from 'lucide-react';
import { Card } from './Card.jsx';

// KPI card: metric + optional delta/caption.
// When `note` is given, it replaces the default "vs last week" suffix.
// When `showTrend` is false, the up/down arrow is omitted (useful for plain
// counts with no period-over-period comparison).
export function Stat({ label, value, delta, positive, note = 'vs last week', showTrend = true, icon: Icon }) {
  return (
    <Card>
      <div className="row" style={{ gap: 8, marginBottom: 12 }}>
        <span
          style={{
            width: 32,
            height: 32,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface-sunken)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {Icon && <Icon size={17} color="var(--upost-blue)" />}
        </span>
        <span style={{ fontSize: 13.5, color: 'var(--text-muted)', fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-strong)', letterSpacing: '-.02em', lineHeight: 1 }}>
        {value}
      </div>
      <div
        className="row"
        style={{
          gap: 4,
          marginTop: 8,
          fontSize: 13,
          fontWeight: 600,
          color: positive ? 'var(--mint-700)' : 'var(--coral-700)',
        }}
      >
        {showTrend &&
          (positive ? (
            <TrendingUp size={15} color="var(--mint-600)" />
          ) : (
            <TrendingDown size={15} color="var(--coral-500)" />
          ))}
        {delta}
        {note && <span style={{ color: 'var(--text-subtle)', fontWeight: 500, marginLeft: 2 }}>{note}</span>}
      </div>
    </Card>
  );
}
