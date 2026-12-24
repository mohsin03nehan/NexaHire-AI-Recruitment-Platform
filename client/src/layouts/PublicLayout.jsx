import { Link, Outlet, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPathFor } from '../services/api.js';

export default function PublicLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-6 py-4">
          <Logo />
          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Public">
            {!loading && user ? (
              <>
                <span className="hidden text-sm text-muted sm:block">{user.name}</span>
                <Link to={dashboardPathFor(user.role)} className="btn-primary">Open dashboard</Link>
                <button type="button" onClick={handleLogout} className="btn-secondary">Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">Sign in</Link>
                <Link to="/register" className="btn-primary">Create account</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <Outlet />
      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-6 py-5 text-sm text-muted">
          <span>NexaHire — AI assists, humans decide.</span>
          <span className="font-mono text-xs">Final Year Project · IUB</span>
        </div>
      </footer>
    </div>
  );
}
