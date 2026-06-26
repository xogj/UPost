import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui';

export default function NotFound() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div style={{ maxWidth: 420 }}>
        <span
          style={{
            width: 56,
            height: 56,
            borderRadius: 'var(--radius-md)',
            background: 'var(--mint-100)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 18,
          }}
        >
          <Compass size={28} color="var(--mint-700)" />
        </span>
        <h1 style={{ fontSize: 40, fontWeight: 800, margin: '0 0 8px' }}>404</h1>
        <p className="muted" style={{ fontSize: 16, margin: '0 0 24px' }}>
          We couldn&apos;t find that page. It may have moved or never existed.
        </p>
        <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
          <Link to="/dashboard">
            <Button>Go to dashboard</Button>
          </Link>
          <Link to="/">
            <Button variant="secondary">Home</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
