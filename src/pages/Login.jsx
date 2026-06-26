import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Share2 } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/lib/auth.jsx';

export default function Login() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dest = location.state?.from || '/dashboard';

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [form, setForm] = useState({ email: '', password: '', teamName: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const isSignup = mode === 'signup';

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (isSignup) {
        const { session } = await signUp(form.email, form.password, { team_name: form.teamName });
        if (session) {
          navigate(dest, { replace: true });
        } else {
          // Email confirmation is enabled — no session yet.
          setNotice('Check your email to confirm your account, then sign in.');
          setMode('signin');
        }
      } else {
        await signIn(form.email, form.password);
        navigate(dest, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-split">
      {/* Left: form */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '48px 8%' }}>
        <div style={{ maxWidth: 380, width: '100%', margin: '0 auto' }}>
          <img src="/brand/upost-logo.svg" width={150} height={30} alt="UPost" style={{ marginBottom: 32 }} />
          <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="muted" style={{ fontSize: 15, marginBottom: 28 }}>
            {isSignup
              ? 'Start queuing, publishing, and scheduling your listings.'
              : 'Sign in to queue, publish, and schedule your listings.'}
          </p>

          <form className="col" style={{ gap: 16 }} onSubmit={onSubmit}>
            {isSignup && (
              <Input
                label="Team / brokerage name"
                placeholder="Studio North Realty"
                value={form.teamName}
                onChange={set('teamName')}
              />
            )}
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@studio.com"
              iconLeft={<Mail size={16} />}
              value={form.email}
              onChange={set('email')}
              required
            />
            <Input
              label="Password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              placeholder="••••••••"
              value={form.password}
              onChange={set('password')}
              required
            />

            {error && (
              <div role="alert" style={{ fontSize: 13.5, color: 'var(--coral-700)', fontWeight: 500 }}>
                {error}
              </div>
            )}
            {notice && (
              <div role="status" aria-live="polite" style={{ fontSize: 13.5, color: 'var(--mint-700)', fontWeight: 500 }}>
                {notice}
              </div>
            )}

            <Button type="submit" fullWidth disabled={busy}>
              {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              iconLeft={<Share2 size={16} />}
              onClick={() => setNotice('Instagram sign-in is coming soon — use email for now.')}
            >
              Continue with Instagram
            </Button>
          </form>

          <p className="muted" style={{ fontSize: 13.5, marginTop: 24, textAlign: 'center' }}>
            {isSignup ? 'Already have an account? ' : 'New here? '}
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setMode(isSignup ? 'signin' : 'signup');
              }}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'var(--upost-blue)',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: 13.5,
              }}
            >
              {isSignup ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </div>
      </div>

      {/* Right: ink brand pane */}
      <div
        className="login-pane"
        style={{
          background: 'var(--ink-900)',
          color: 'var(--text-inverse)',
          padding: 48,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <span className="eyebrow" style={{ color: 'var(--upost-mint)' }}>
          Queue · Publish · Repeat
        </span>
        <h2 style={{ color: 'var(--text-inverse)', fontSize: 36, fontWeight: 800, lineHeight: 1.15, margin: '14px 0 16px', maxWidth: 420 }}>
          Upload your listing photos. We make the ads and post them.
        </h2>
        <p style={{ color: 'var(--ink-300)', fontSize: 16, maxWidth: 420 }}>
          UPost edits every photo, writes the captions, and auto-publishes to Instagram on schedule —
          so your listings stay in feed while you stay in showings.
        </p>
      </div>
    </div>
  );
}
