import { Link } from 'react-router-dom';
import { CalendarDays, Mail, ShieldCheck } from 'lucide-react';
import RoleBadge from './RoleBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Honest dashboard shell: real account info only, no invented statistics.
// Feature cards describe what arrives in the next phases.
export default function DashboardShell({ heading, intro, nextSteps }) {
  const { user } = useAuth();
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">{heading}</h1>
          {user && <RoleBadge role={user.role} />}
        </div>
        <p className="mt-1 max-w-2xl text-muted">{intro}</p>
      </div>

      <section className="rounded-card border border-line bg-card p-6 shadow-card" aria-label="Your account">
        <h2 className="font-heading text-lg font-semibold">Your account</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Name</dt>
            <dd className="mt-1 font-medium">{user?.name}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
              <Mail size={14} /> Email
            </dt>
            <dd className="mt-1 break-all font-medium">{user?.email}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
              <CalendarDays size={14} /> Member since
            </dt>
            <dd className="metric mt-1 font-medium">{memberSince || '—'}</dd>
          </div>
        </dl>
        <p className="mt-5 inline-flex items-center gap-2 rounded-pill bg-verified-bg px-3 py-1 text-xs font-semibold text-verified-text">
          <ShieldCheck size={14} /> Session secured with an httpOnly cookie
        </p>
      </section>

      <section aria-label="What comes next">
        <h2 className="font-heading text-lg font-semibold">What comes next</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {nextSteps.map(({ icon: Icon, title, text, phase, to }) => {
            const CardTag = to ? Link : 'article';
            return (
            <CardTag key={title} {...(to ? { to } : {})} className="block rounded-card border border-line bg-card p-5 shadow-card transition duration-state ease-out hover:border-primary/40">
              <div className="flex items-center justify-between gap-2">
                <Icon size={22} className="text-primary" />
                <span className="rounded-pill bg-pending-bg px-2.5 py-0.5 text-xs font-semibold text-pending-text">{phase}</span>
              </div>
              <h3 className="mt-3 font-heading font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
            </CardTag>
            );
          })}
        </div>
      </section>
    </div>
  );
}
