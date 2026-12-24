import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPathFor } from '../services/api.js';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={dashboardPathFor(user.role)} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password');
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = await login({ email: form.email.trim(), password: form.password });
      const from = location.state?.from;
      const target = from && from.startsWith(dashboardPathFor(signedIn.role))
        ? from
        : dashboardPathFor(signedIn.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-14">
      <div className="mx-auto w-full max-w-md rounded-card border border-line bg-card p-7 shadow-card">
        <h1 className="font-heading text-2xl font-bold">Sign in to NexaHire</h1>
        <p className="mt-1 text-sm text-muted">Welcome back. Sign in to open your dashboard.</p>

        {error && (
          <p role="alert" className="mt-5 rounded-control border border-error/30 bg-error-bg px-4 py-3 text-sm font-medium text-error">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="label">Email address</label>
            <input
              id="email" type="email" autoComplete="email" required
              className="input" placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input
              id="password" type="password" autoComplete="current-password" required
              className="input" placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          New to NexaHire?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
