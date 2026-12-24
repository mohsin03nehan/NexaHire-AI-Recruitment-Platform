import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import RoleBadge from '../components/RoleBadge.jsx';
import NotificationBell from '../components/NotificationBell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function navClass({ isActive }) {
  return `flex items-center gap-3 rounded-control px-3 py-2 text-sm transition duration-state ease-out ${
    isActive
      ? 'bg-primary-container font-semibold text-primary-onContainer'
      : 'font-medium text-muted hover:bg-canvas hover:text-ink'
  }`;
}

// Shared shell for the three role dashboards: 240px sidebar on desktop,
// collapsible menu under 768px, per the locked design system.
export default function DashboardLayout({ title, links = [], upcoming = [] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-4">
        <Logo to="/" />
        <NotificationBell />
      </div>
      <nav className="flex-1 px-3 py-4" aria-label={`${title} navigation`}>
        <ul className="space-y-1">
          <li>
            <NavLink to="." end onClick={() => setMenuOpen(false)} className={navClass}>
              <LayoutDashboard size={18} /> Overview
            </NavLink>
          </li>
          {links.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink to={to} onClick={() => setMenuOpen(false)} className={navClass}>
                <Icon size={18} /> {label}
              </NavLink>
            </li>
          ))}
        </ul>
        {upcoming.length > 0 && (
          <>
            <p className="px-3 pb-1 pt-6 text-xs font-semibold uppercase tracking-wide text-muted">
              Coming in next phases
            </p>
            <ul className="space-y-1">
              {upcoming.map((item) => (
                <li key={item} className="flex items-center justify-between rounded-control px-3 py-2 text-sm text-muted">
                  {item}
                  <span className="rounded-pill bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted">Soon</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </nav>
      <div className="border-t border-line px-5 py-4">
        <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
        <p className="truncate text-xs text-muted">{user?.email}</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          {user && <RoleBadge role={user.role} />}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-sm font-medium text-muted transition duration-state ease-out hover:bg-canvas hover:text-ink"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink md:flex">
      <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 border-r border-line bg-card md:block">
        {sidebar}
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-card px-4 py-3 md:hidden">
          <Logo to="/" />
          <div className="flex items-center gap-2">
            <NotificationBell />
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              className="rounded-control border border-line p-2 text-ink"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </header>
        {menuOpen && (
          <div className="border-b border-line bg-card md:hidden">{sidebar}</div>
        )}

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
