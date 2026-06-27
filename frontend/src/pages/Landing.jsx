import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, Sparkles, UploadCloud } from 'lucide-react';
import { Button, Card } from '@/components/ui';

const STEPS = [
  { icon: UploadCloud, title: 'Upload', text: 'Drop your listing photos into the portal — that is the whole job.' },
  { icon: Sparkles, title: 'We create', text: 'Photos get enhanced and branded; captions and creatives generate automatically.' },
  { icon: CalendarClock, title: 'Auto-publish', text: 'Approve once, and posts publish to Instagram on schedule. More channels soon.' },
];

export default function Landing() {
  return (
    <main style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
      <header className="row" style={{ justifyContent: 'space-between', padding: '24px 0' }}>
        <img src="/brand/upost-logo.svg" width={150} height={30} alt="UPost" />
        <div className="row" style={{ gap: 10 }}>
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button size="sm" iconRight={<ArrowRight size={15} />}>
              Open app
            </Button>
          </Link>
        </div>
      </header>

      <section style={{ textAlign: 'center', padding: '64px 0 48px' }}>
        <span className="eyebrow">For real estate agents</span>
        <h1 style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.05, margin: '16px auto', maxWidth: 760 }}>
          Upload your listing photos.{' '}
          <span style={{ color: 'var(--upost-blue)' }}>We make the ads and post them.</span>
        </h1>
        <p className="muted" style={{ fontSize: 18, maxWidth: 560, margin: '0 auto 28px' }}>
          UPost edits your photos, writes the captions, and auto-publishes to Instagram on a
          schedule — Facebook, X, and TikTok coming soon.
        </p>
        <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
          <Link to="/dashboard">
            <Button size="lg" iconRight={<ArrowRight size={17} />}>
              Get started
            </Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="secondary">
              Sign in
            </Button>
          </Link>
        </div>
      </section>

      <section className="grid-3" style={{ paddingBottom: 80 }}>
        {STEPS.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.title}>
              <span
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--mint-100)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                }}
              >
                <Icon size={22} color="var(--mint-700)" />
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>{s.title}</h3>
              <p className="muted" style={{ fontSize: 14.5, margin: 0 }}>
                {s.text}
              </p>
            </Card>
          );
        })}
      </section>
    </main>
  );
}
