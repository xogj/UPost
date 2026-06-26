import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/shell/AppShell.jsx';
import { Button, Card, Input } from '@/components/ui';
import { createListing } from '@/lib/listings.js';
import { parsePriceToCents, parseIntOrNull, parseNumberOrNull } from '@/lib/format.js';

export default function NewListing() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ address: '', price: '', beds: '', baths: '', sqft: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const listing = await createListing({
        address: form.address.trim(),
        price: parsePriceToCents(form.price),
        beds: parseIntOrNull(form.beds),
        baths: parseNumberOrNull(form.baths),
        sqft: parseIntOrNull(form.sqft),
        status: 'draft',
      });
      navigate(`/listings/${listing.id}`);
    } catch (err) {
      setError(err?.message || 'Could not create the listing. Please try again.');
      setBusy(false);
    }
  }

  return (
    <AppShell title="New listing" subtitle="Start a property campaign">
      <div className="canvas" style={{ maxWidth: 640 }}>
        <Card>
          <form className="col" style={{ gap: 16 }} onSubmit={submit}>
            <Input label="Address" placeholder="128 Maple Ave" value={form.address} onChange={set('address')} required />
            <div className="grid-2">
              <Input
                label="Price"
                inputMode="decimal"
                placeholder="$729,000"
                value={form.price}
                onChange={set('price')}
              />
              <Input
                label="Square feet"
                inputMode="numeric"
                placeholder="2,400"
                value={form.sqft}
                onChange={set('sqft')}
              />
            </div>
            <div className="grid-2">
              <Input label="Beds" type="number" placeholder="4" value={form.beds} onChange={set('beds')} />
              <Input label="Baths" type="number" placeholder="3" value={form.baths} onChange={set('baths')} />
            </div>

            {error && (
              <div role="alert" style={{ fontSize: 13.5, color: 'var(--coral-700)', fontWeight: 500 }}>
                {error}
              </div>
            )}

            <div className="row" style={{ justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
              <Button type="button" variant="secondary" onClick={() => navigate('/listings')} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? 'Creating…' : 'Create listing'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
