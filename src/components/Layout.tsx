import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { layers } from '../content';
import { setTheme, useAppState, type ThemePref } from '../lib/store';
import { Icon } from './ui';

const nav: { title: string; links: { to: string; label: string; end?: boolean }[] }[] = [
  {
    title: 'Learn',
    links: [
      { to: '/', label: 'Dashboard', end: true },
      { to: '/roadmap', label: '16-week roadmap' },
      { to: '/topics', label: 'Topic encyclopedia' },
      { to: '/diagrams', label: 'Interactive diagrams' },
      { to: '/stack', label: 'Linux stack explorer' },
    ],
  },
  {
    title: 'Practice',
    links: [
      { to: '/labs', label: 'Lab library' },
      { to: '/cases', label: 'Diagnose the failure' },
      { to: '/tools', label: 'Interactive tools' },
      { to: '/capstone', label: 'Capstone workspace' },
    ],
  },
  {
    title: 'Prepare',
    links: [
      { to: '/interview', label: 'Interview preparation' },
      { to: '/study', label: 'Study tools & progress' },
    ],
  },
  {
    title: 'Reference',
    links: [
      { to: '/glossary', label: 'Glossary' },
      { to: '/commands', label: 'Command reference' },
      { to: '/resources', label: 'Resource library' },
      { to: '/about', label: 'About & privacy' },
    ],
  },
];

/**
 * Nav label split into letters so hover can brighten them in a staggered wave.
 * The letters are hidden from assistive tech; the plain label is read instead.
 */
function NavLabel({ text }: { text: string }) {
  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span className="nav-label" aria-hidden="true">
        {[...text].map((ch, i) => (
          <span key={i} className="ch" style={{ ['--i' as string]: i }}>{ch === ' ' ? ' ' : ch}</span>
        ))}
      </span>
    </>
  );
}

function useTheme() {
  const pref = useAppState((s) => s.settings.theme);
  useEffect(() => {
    const root = document.documentElement;
    if (pref === 'system') delete root.dataset.theme;
    else root.dataset.theme = pref;
  }, [pref]);
  return pref;
}

function ThemeToggle() {
  const pref = useTheme();
  const order: ThemePref[] = ['system', 'light', 'dark'];
  const next = order[(order.indexOf(pref) + 1) % order.length];
  const label = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' }[pref];
  return (
    <button type="button" className="btn btn-ghost" onClick={() => setTheme(next)} aria-label={`${label}. Switch to ${next} theme`} title={`${label} (click for ${next})`}>
      <Icon name={pref === 'system' ? 'auto' : pref === 'light' ? 'sun' : 'moon'} />
      <span className="small theme-label">{pref === 'system' ? 'Auto' : pref === 'light' ? 'Light' : 'Dark'}</span>
    </button>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const bookmarkCount = useAppState((s) => s.bookmarks.length);

  // Close the mobile menu and move focus to the main content on navigation.
  useEffect(() => {
    setOpen(false);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!loc.hash) {
      window.scrollTo({ top: 0 });
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [loc.pathname, loc.hash]);

  // "/" focuses search (discoverable via the placeholder; ignored while typing in a field).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <div className="shell">
        <aside className="sidebar" data-open={open} aria-label="Site navigation" id="site-nav">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">
              {[...layers].reverse().map((l) => <span key={l.id} style={{ background: `var(--layer-${l.id})` }} />)}
            </span>
            <span className="brand-name">Linux Systems Lab<span className="brand-sub">From kernel to distribution</span></span>
          </Link>
          <nav>
            {nav.map((g) => (
              <div className="nav-group" key={g.title}>
                <div className="nav-group-title" id={`nav-${g.title}`}>{g.title.toLowerCase()}/</div>
                <ul className="nav-list" aria-labelledby={`nav-${g.title}`}>
                  {g.links.map((l) => (
                    <li key={l.to}>
                      <NavLink to={l.to} end={l.end} className="nav-link">
                        <span className="nav-tok" aria-hidden="true">▸</span>
                        <NavLabel text={l.label} />
                        {l.to === '/study' && bookmarkCount > 0 && <span className="nav-count">{bookmarkCount} saved</span>}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>
        <div className="main-col">
          <header className="topbar">
            <button type="button" className="btn btn-ghost icon-btn menu-button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)}>
              <Icon name="menu" size={20} />
              <span className="visually-hidden">Menu</span>
            </button>
            <span className="crumb" aria-hidden="true">~/lsl <b>{loc.pathname === '/' ? '/dashboard' : loc.pathname}</b></span>
            <form className="search-form" role="search" onSubmit={submit}>
              <Icon name="search" />
              <label htmlFor="global-search" className="visually-hidden">Search lessons, glossary, labs, commands and resources</label>
              <input ref={searchRef} id="global-search" type="search" placeholder="Search lessons, glossary, labs, commands…" value={q} onChange={(e) => setQ(e.target.value)} />
              <kbd className="search-kbd" aria-hidden="true">/</kbd>
            </form>
            <div className="topbar-actions">
              <Link to="/glossary" className="btn btn-ghost small quick-link" title="Glossary">Glossary</Link>
              <Link to="/commands" className="btn btn-ghost small quick-link" title="Command reference">Commands</Link>
              <ThemeToggle />
            </div>
          </header>
          <main id="main" ref={mainRef} tabIndex={-1} className="content" style={{ outline: 'none' }}>
            {children}
          </main>
          <footer className="footer">
            <p style={{ margin: 0 }}>
              Linux Systems Lab is a study companion, not an official Fedora, Red Hat or Linux Foundation resource. Your progress and notes stay in this browser — see <Link to="/about">About &amp; privacy</Link>. Commands were checked on Fedora 44 (November 2026); verify them on your own release.
            </p>
          </footer>
        </div>
      </div>
    </>
  );
}
