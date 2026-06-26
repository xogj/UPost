import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, MapPin, Images } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell.jsx';
import { Badge, Button, Card } from '@/components/ui';
import { getListings } from '@/lib/listings.js';
import { formatPrice } from '@/lib/format.js';

// listing_status enum -> badge tone + label
const STATUS = {
  draft: { tone: 'neutral', label: 'Draft' },
  active: { tone: 'queued', label: 'Active' },
  sold: { tone: 'published', label: 'Sold' },
  archived: { tone: 'neutral', label: 'Archived' },
};

export default function Listings() {
  const [listings, setListings] = useState(null);
  const [error, setError] = useState('');
  const [searchParams] = useSearchParams();
  const q = (searchParams.get('q') || '').trim().toLowerCase();

  useEffect(() => {
    let active = true;
    getListings()
      .then((data) => active && setListings(data))
      .catch((err) => active && setError(err?.message || 'Failed to load listings'));
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    if (!listings) return listings;
    if (!q) return listings;
    return listings.filter((l) => (l.address || '').toLowerCase().includes(q));
  }, [listings, q]);

  return (
    <AppShell
      title="Listings"
      subtitle="Your property campaigns"
      right={
        <Link to="/listings/new">
          <Button size="sm" iconLeft={<Plus size={15} />}>
            New listing
          </Button>
        </Link>
      }
    >
      <div className="canvas">
        {error && (
          <Card>
            <p role="alert" style={{ color: 'var(--coral-700)', margin: 0 }}>
              {error}
            </p>
          </Card>
        )}

        {!error && listings === null && (
          <p className="muted" style={{ padding: 8 }}>
            Loading listings…
          </p>
        )}

        {!error && listings && listings.length === 0 && (
          <Card>
            <div style={{ textAlign: 'center', padding: '24px 8px' }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 6px' }}>No listings yet</h2>
              <p className="muted" style={{ fontSize: 14, margin: '0 0 16px' }}>
                Create your first property campaign to start generating posts.
              </p>
              <Link to="/listings/new">
                <Button size="sm" iconLeft={<Plus size={15} />}>
                  New listing
                </Button>
              </Link>
            </div>
          </Card>
        )}

        {!error && listings && listings.length > 0 && visible.length === 0 && (
          <Card>
            <p
              className="muted"
              style={{ margin: 0, textAlign: 'center', padding: '12px 0', overflowWrap: 'anywhere' }}
            >
              No listings match “{q}”.
            </p>
          </Card>
        )}

        {!error && visible && visible.length > 0 && (
          <div className="grid-3">
            {visible.map((l) => {
              const st = STATUS[l.status] || STATUS.draft;
              const photoCount = l.images?.length ?? 0;
              return (
                <Link key={l.id} to={`/listings/${l.id}`} style={{ textDecoration: 'none' }}>
                  <Card interactive padding="none">
                    <div
                      style={{
                        height: 150,
                        background: 'var(--surface-sunken)',
                        borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Images size={34} color="var(--ink-400)" />
                    </div>
                    <div style={{ padding: 16 }}>
                      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-strong)' }}>
                          {formatPrice(l.price)}
                        </span>
                        <Badge tone={st.tone} dot>
                          {st.label}
                        </Badge>
                      </div>
                      <div className="row" style={{ gap: 6, color: 'var(--text-muted)', fontSize: 13.5 }}>
                        <MapPin size={14} />
                        {l.address}
                      </div>
                      <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--text-subtle)' }}>
                        {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
