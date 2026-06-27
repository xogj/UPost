import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell.jsx';
import { Button, Card, Input } from '@/components/ui';
import { getBrandKit, saveBrandKit, uploadLogo } from '@/lib/brand.js';

const SWATCHES = [
  { name: 'Signal Ink', v: 'var(--upost-ink)' },
  { name: 'Queue Mint', v: 'var(--upost-mint)' },
  { name: 'Post Blue', v: 'var(--upost-blue)' },
  { name: 'Boost Coral', v: 'var(--upost-coral)' },
];

export default function BrandSettings() {
  const [form, setForm] = useState({ name: '', phone: '', website: '', disclaimer: '' });
  const [logoUrl, setLogoUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const logoInput = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Surface the result of the social-connect OAuth redirect (connect-social
  // sends the browser back here with ?connected=… or ?connect_error=…).
  useEffect(() => {
    const ok = searchParams.get('connected');
    const err = searchParams.get('connect_error');
    if (!ok && !err) return;
    if (ok) setNotice(`Connected ${ok}.`);
    if (err) setError(`Connection failed: ${err}`);
    searchParams.delete('connected');
    searchParams.delete('connect_error');
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    getBrandKit()
      .then((kit) => {
        if (!active) return;
        const contact = kit?.contact || {};
        setForm({
          name: contact.name || '',
          phone: contact.phone || '',
          website: contact.website || '',
          disclaimer: kit?.disclaimer || '',
        });
        setLogoUrl(kit?.logo_url || '');
      })
      .catch((err) => active && setError(err?.message || 'Failed to load brand kit'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  async function onLogoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError('');
    setNotice('');
    try {
      const url = await uploadLogo(file);
      await saveBrandKit({ logo_url: url });
      setLogoUrl(url);
      setNotice('Logo updated.');
    } catch (err) {
      setError(err?.message || 'Logo upload failed');
    } finally {
      setUploadingLogo(false);
      if (logoInput.current) logoInput.current.value = '';
    }
  }

  async function save() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await saveBrandKit({
        contact: { name: form.name, phone: form.phone, website: form.website },
        disclaimer: form.disclaimer,
      });
      setNotice('Saved.');
    } catch (err) {
      setError(err?.message || 'Could not save changes');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Brand kit"
      subtitle="Applied to every generated post"
      right={
        <Button size="sm" onClick={save} disabled={busy || loading}>
          {busy ? 'Saving…' : 'Save changes'}
        </Button>
      }
    >
      <div className="canvas">
        {(error || notice) && (
          <div
            role={error ? 'alert' : 'status'}
            aria-live="polite"
            style={{ marginBottom: 12, fontSize: 13.5, fontWeight: 500, color: error ? 'var(--coral-700)' : 'var(--mint-700)' }}
          >
            {error || notice}
          </div>
        )}
        {loading ? (
          <Card>
            <p className="muted" style={{ margin: 0 }}>
              Loading brand kit…
            </p>
          </Card>
        ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <Card>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px' }}>Identity</h2>
            <div className="col" style={{ gap: 16 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-strong)', marginBottom: 6 }}>Logo</div>
                <button
                  type="button"
                  onClick={() => !uploadingLogo && logoInput.current?.click()}
                  className="row"
                  style={{
                    gap: 12,
                    padding: 16,
                    width: '100%',
                    textAlign: 'left',
                    background: 'transparent',
                    border: '1px dashed var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    cursor: uploadingLogo ? 'wait' : 'pointer',
                    font: 'inherit',
                    color: 'inherit',
                  }}
                >
                  <input
                    ref={logoInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    hidden
                    onChange={onLogoChange}
                    disabled={uploadingLogo}
                  />
                  <span
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-sunken)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {logoUrl ? (
                      <img src={logoUrl} alt="Team logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      <Upload size={20} color="var(--text-subtle)" />
                    )}
                  </span>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>
                      {uploadingLogo ? 'Uploading…' : logoUrl ? 'Replace logo' : 'Upload logo'}
                    </div>
                    <div className="muted" style={{ fontSize: 12.5 }}>SVG, PNG or WebP, transparent background</div>
                  </div>
                </button>
              </div>
              <Input label="Agent / team name" placeholder="Studio North Realty" value={form.name} onChange={set('name')} />
              <Input label="Contact phone" placeholder="(555) 012-3456" value={form.phone} onChange={set('phone')} />
              <Input label="Website" placeholder="studionorth.example.com" value={form.website} onChange={set('website')} />
            </div>
          </Card>

          <div className="col" style={{ gap: 16 }}>
            <Card>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px' }}>Colors</h2>
              <div className="grid-2">
                {SWATCHES.map((s) => (
                  <div key={s.name} className="row" style={{ gap: 10 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 'var(--radius-sm)',
                        background: s.v,
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                    <span style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text-body)' }}>{s.name}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px' }}>Disclaimer</h2>
              <Input
                help="Appended to captions where required by your brokerage."
                placeholder="Equal Housing Opportunity. Lic #01234567."
                value={form.disclaimer}
                onChange={set('disclaimer')}
              />
            </Card>
          </div>
        </div>
        )}
      </div>
    </AppShell>
  );
}
