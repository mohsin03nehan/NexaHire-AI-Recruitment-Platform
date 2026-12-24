import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPathFor } from '../services/api.js';

// Guards a route tree by role. Signed-out users go to /login;
// signed-in users with the wrong role go to their own dashboard.
export default function ProtectedRoute({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas font-sans">
        <p className="text-sm text-muted" role="status">Loading your session…</p>
      </main>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (role && user.role !== role) {
    return <Navigate to={dashboardPathFor(user.role)} replace />;
  }
  return <Outlet />;
}
