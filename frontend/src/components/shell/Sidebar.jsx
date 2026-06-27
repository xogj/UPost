import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, Building2, Settings, Plus, LogOut } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { useAuth } from '@/lib/auth.jsx';
import { getMyProfile } from '@/lib/profile.js';
import { getConnectedAccounts, startConnect } from '@/lib/social.js';

const NAV = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Listings', href: '/listings', icon: Building2 },
  { label: 'Calendar', href: '/calendar', icon: CalendarDays },
  { label: 'Brand kit', href: '/settings/brand', icon: Settings },
];

// Channels (auto-posting targets). Instagram is live; the rest are planned.
// Brand rule: generic colored tiles, never platform logos.
const CHANNELS = [
  { name: 'Instagram', platform: 'instagram', color: 'var(--upost-coral)', live: true },
  { name: 'Facebook', platform: 'facebook', color: 'var(--upost-blue)', live: false },
  { name: 'X / Twitter', platform: 'twitter', color: 'var(--upost-ink)', live: false },
  { name: 'TikTok', platform: 'tiktok', color: 'var(--upost-mint)', live: false },
];

export function Sidebar() {
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [connected, setConnected] = useState(new Set());
  const [connecting, setConnecting] = useState('');
  const [connectError, setConnectError] = useState('');

  useEffect(() => {
    let active = true;
    if (!user) {
      setProfile(null);
      setConnected(new Set());
      return;
    }
    getMyProfile()
      .then((p) => active && setProfile(p))
      .catch(() => active && setProfile(null));
    getConnectedAccounts()
      .then((rows) => active && setConnected(new Set(rows.map((r) => r.platform))))
      .catch(() => active && setConnected(new Set()));
    return () => {
      active = false;
    };
  }, [user]);

  async function handleConnect(platform) {
    setConnecting(platform);
    setConnectError('');
    try {
      await startConnect(platform); // redirects the browser on success
    } catch (err) {
      setConnecting('');
      setConnectError(
        err?.response?.data?.error || err?.message || 'Could not start the connection.',
      );
    }
  }

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  const displayName = profile?.name || user?.email || 'Account';
  const teamName = profile?.teamName || '—';

  return (
    <aside className="side">
      <div className="side-logo">
        <img src="/brand/upost-logo.svg" width={150} height={30} alt="UPost" />
      </div>

      <Link className="side-cta" to="/listings/new">
        <Plus size={18} color="var(--ink-900)" /> New listing
      </Link>

      <nav className="side-nav" aria-label="Main navigation">
        {NAV.map((n) => {
          const active = pathname === n.href || pathname.startsWith(n.href + '/');
          const Icon = n.icon;
          return (
            <Link key={n.href} className={'side-navitem' + (active ? ' active' : '')} to={n.href}>
              <Icon size={18} color={active ? 'var(--upost-blue)' : 'currentColor'} />
              {n.label}
            </Link>
          );
        })}
      </nav>

      <div className="side-secttl">Channels</div>
      <div>
        {CHANNELS.map((c) => {
          const isConnected = connected.has(c.platform);
          const canConnect = c.live && !isConnected;
          const busy = connecting === c.platform;
          const status = isConnected
            ? 'Connected'
            : c.live
              ? busy
                ? 'Connecting…'
                : 'Click to connect'
              : 'Coming soon';
          return (
            <button
              type="button"
              className="side-chan"
              key={c.name}
              onClick={canConnect ? () => handleConnect(c.platform) : undefined}
              disabled={!canConnect || busy}
              aria-label={`${c.name}: ${status}`}
              title={status}
              style={{
                width: '100%',
                background: 'none',
                border: 'none',
                textAlign: 'left',
                font: 'inherit',
                color: 'inherit',
                cursor: canConnect ? 'pointer' : 'default',
              }}
            >
              <span className="tile" style={{ background: c.color }}>
                {c.name[0]}
              </span>
              {c.name}
              <span
                aria-hidden="true"
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 999,
                  background: isConnected ? 'var(--upost-mint)' : 'var(--ink-300)',
                  marginLeft: 'auto',
                }}
              />
            </button>
          );
        })}
        {connectError && (
          <div
            role="alert"
            style={{ fontSize: 12.5, color: 'var(--coral-700)', fontWeight: 500, padding: '6px 4px 2px' }}
          >
            {connectError}
          </div>
        )}
      </div>

      <div className="side-user">
        <Avatar name={displayName} size={34} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--text-strong)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {displayName}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{teamName}</div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Sign out"
          title="Sign out"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-muted)',
            display: 'inline-flex',
            padding: 4,
          }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
