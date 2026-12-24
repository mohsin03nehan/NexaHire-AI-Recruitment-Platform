import { useEffect, useState } from 'react';
import { Briefcase, ShieldCheck, Sparkles, Database, Server, CheckCircle2, GraduationCap, Building2, LayoutDashboard } from 'lucide-react';
import { apiFetch } from './services/api.js';

const pillars = [
  { icon: Briefcase, title: 'Verified recruitment', text: 'Students connect with admin-verified companies through a transparent application pipeline.' },
  { icon: Sparkles, title: 'Explainable AI', text: 'Weighted matching with a visible breakdown, AI resume feedback, and skill gap roadmaps. AI assists, humans decide.' },
  { icon: ShieldCheck, title: 'Secure by design', text: 'httpOnly JWT cookies, role-based access, private resumes, and audit logs on every critical action.' },
];

const roles = [
  { icon: GraduationCap, label: 'Students', text: 'Profile, matching, resume analysis' },
  { icon: Building2, label: 'Recruiters', text: 'Verified company, jobs, shortlisting' },
  { icon: LayoutDashboard, label: 'Admins', text: 'Verification, moderation, audit' },
];

export default function App() {
  const [health, setHealth] = useState(null);
  useEffect(() => {
    apiFetch('/api/health').then(setHealth).catch(() => setHealth({ status: 'unreachable', db: 'unknown' }));
  }, []);

  return (
    <main className="min-h-screen bg-canvas font-sans text-ink">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-control bg-primary font-heading text-lg font-extrabold text-white">N</div>
            <div>
              <p className="font-heading text-lg font-bold leading-tight">NexaHire</p>
              <p className="text-xs text-muted">AI-Powered Recruitment Platform</p>
            </div>
          </div>
          <span className="rounded-pill bg-primary-container px-3 py-1 text-xs font-semibold text-primary-onContainer">Phase 1 · Foundation</span>
        </div>
      </header>

      <section className="mx-auto max-w-[1200px] px-6 pb-14 pt-16 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Final Year Project · BS Software Engineering · IUB</p>
        <h1 className="mx-auto mt-5 max-w-3xl font-heading text-5xl font-bold leading-[1.15] tracking-tight">
          Hiring that explains itself. Careers that grow with AI.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted">
          NexaHire connects students and fresh graduates with verified recruiters — with transparent
          matching, AI resume analysis, and skill gap guidance.
        </p>

        <div className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-card border border-line bg-card p-5 text-sm shadow-card">
          <span className="flex items-center gap-2"><Server size={18} className="text-primary" /> API status: <strong className="metric">{health ? health.status : 'checking…'}</strong></span>
          <span className="flex items-center gap-2"><Database size={18} className="text-primary" /> Database: <strong className="metric">{health ? health.db : 'checking…'}</strong></span>
          <span className="flex items-center gap-2"><CheckCircle2 size={18} className="text-verified" /> Security middleware active</span>
        </div>

        <div className="mx-auto mt-6 grid max-w-2xl gap-3 sm:grid-cols-3">
          {roles.map(({ icon: Icon, label, text }) => (
            <div key={label} className="rounded-card border border-line bg-card p-4 text-left shadow-card">
              <Icon size={22} className="text-primary" />
              <p className="mt-2 font-heading font-semibold">{label}</p>
              <p className="text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1200px] gap-5 px-6 pb-20 md:grid-cols-3">
        {pillars.map(({ icon: Icon, title, text }) => (
          <article key={title} className="rounded-card border border-line bg-card p-7 shadow-card transition duration-state ease-out hover:border-primary/40">
            <Icon className="text-primary" size={28} />
            <h2 className="mt-4 font-heading text-xl font-semibold">{title}</h2>
            <p className="mt-2 leading-relaxed text-muted">{text}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
