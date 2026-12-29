import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BookOpenText, Clock3, Command, FilePlus2, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Logo } from './Logo';

const navigation = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, end: true },
  { label: 'My library', to: '/documents', icon: BookOpenText, end: false },
  { label: 'Conversations', to: '/history', icon: Clock3, end: false },
];

function pageTitle(path: string) {
  if (path.startsWith('/documents/')) return 'Document workspace';
  if (path.startsWith('/documents')) return 'Your library';
  if (path.startsWith('/history')) return 'Conversations';
  return 'Overview';
}

export function AppShell() {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const logout = () => { signOut(); navigate('/login', { replace: true }); };
  const title = pageTitle(location.pathname);
  const initials = user?.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() ?? 'F';

  return <div className="workspace">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Logo /><button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={19} /></button></div>
      <div className="workspace-switcher"><span className="workspace-avatar"><Command size={15} /></span><span><b>Personal space</b><small>Private workspace</small></span><span className="switcher-dot" /></div>
      <span className="nav-label">WORKSPACE</span>
      <nav className="main-nav" aria-label="Main navigation">
        {navigation.map(({ label, to, icon: Icon, end }) => <NavLink key={to} end={end} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}><Icon size={18} strokeWidth={1.9} /><span>{label}</span>{label === 'Conversations' && <span className="nav-key">⌘ K</span>}</NavLink>)}
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-tip"><div className="tip-sparkle">✳</div><b>Your ideas, in one place.</b><p>Ask a question across your documents and find the details you need.</p><NavLink to="/documents" onClick={() => setMenuOpen(false)}>Explore your library <span>↗</span></NavLink></div>
      <div className="sidebar-user"><div className="user-avatar">{initials}</div><div className="user-details"><b>{user?.name}</b><small>{user?.email}</small></div><button className="icon-button logout-button" aria-label="Sign out" title="Sign out" onClick={logout}><LogOut size={17} /></button></div>
    </aside>
    {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="main-column">
      <header className="topbar"><div className="topbar-heading"><button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><div><span className="breadcrumb">YOUR WORKSPACE <span>/</span> {title.toUpperCase()}</span><h1>{title}</h1></div></div><div className="topbar-actions"><div className="secure-label"><span className="secure-dot" /> Your space is private</div><button className="button button-primary button-small" onClick={() => navigate('/documents?upload=1')}><FilePlus2 size={16} /> Add a document</button></div></header>
      <main className="page-content"><Outlet /></main>
      <footer className="app-footer"><span>Folio <span className="brand-period">·</span> Your knowledge, connected.</span><span>Private by design</span></footer>
    </div>
  </div>;
}
