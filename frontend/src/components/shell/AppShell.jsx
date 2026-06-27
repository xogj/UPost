import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bell, Menu, Search } from 'lucide-react';
import { IconButton } from '@/components/ui';
import { Sidebar } from './Sidebar.jsx';

export function AppShell({ title, subtitle, right, children }) {
  const [navOpen, setNavOpen] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');

  useEffect(() => {
    document.body.classList.toggle('nav-open', navOpen);
    return () => document.body.classList.remove('nav-open');
  }, [navOpen]);

  // Set a per-page document title so tabs/bookmarks/AT can distinguish routes.
  useEffect(() => {
    if (title) document.title = `${title} · UPost`;
  }, [title]);

  function onSearch(e) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/listings?q=${encodeURIComponent(q)}` : '/listings');
  }

  return (
    <div className="app">
      <div className="scrim" onClick={() => setNavOpen(false)} />
      <Sidebar />
      <div className="main">
        <header className="topbar">
          <button className="hamburger" onClick={() => setNavOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1>{title}</h1>
            {subtitle && <div className="sub">{subtitle}</div>}
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
            <form className="topbar-search" onSubmit={onSearch}>
              <Search size={16} color="var(--text-subtle)" />
              <input
                placeholder="Search listings…"
                aria-label="Search listings"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </form>
            {right}
            <IconButton variant="outline" label="Notifications">
              <Bell size={18} />
            </IconButton>
          </div>
        </header>
        <div className="body">{children}</div>
      </div>
    </div>
  );
}
