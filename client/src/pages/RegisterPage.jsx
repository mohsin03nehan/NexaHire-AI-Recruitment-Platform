import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Building2, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPathFor } from '../services/api.js';

const roleOptions = [
  { value: 'student', icon: GraduationCap, label: 'Student', text: 'Build your profile and apply to verified jobs' },
  { value: 'recruiter', icon: Building2, label: 'Recruiter', text: 'Register your company and hire fresh talent' },
];

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={dashboardPathFor(user.role)} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Enter your full name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter a valid email address');
    if (form.password.length < 8) return setError('Password must be at least 8 characters');
    setSubmitting(true);
    try {
      const created = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      navigate(dashboardPathFor(created.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-14">
      <div className="mx-auto w-full max-w-md rounded-card border border-line bg-card p-7 shadow-card">
        <h1 className="font-heading text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-muted">Join NexaHire as a student or a recruiter.</p>

        {error && (
          <p role="alert" className="mt-5 rounded-control border border-error/30 bg-error-bg px-4 py-3 text-sm font-medium text-error">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <fieldset>
            <legend className="label">I am joining as</legend>
            <div className="grid grid-cols-2 gap-3">
              {roleOptions.map(({ value, icon: Icon, label, text }) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-card border p-4 transition duration-state ease-out ${
                    form.role === value
                      ? 'border-primary bg-primary-container'
                      : 'border-line bg-card hover:border-primary/40'
                  }`}
                >
                  <input
                    type="radio" name="role" value={value} className="sr-only"
                    checked={form.role === value}
                    onChange={() => setForm({ ...form, role: value })}
                  />
                  <Icon size={22} className="text-primary" />
                  <span className="mt-2 block font-heading font-semibold">{label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">{text}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="name" className="label">Full name</label>
            <input
              id="name" type="text" autoComplete="name" required
              className="input" placeholder="Enter your full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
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
              id="password" type="password" autoComplete="new-password" required minLength={8}
              className="input" placeholder="At least 8 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
