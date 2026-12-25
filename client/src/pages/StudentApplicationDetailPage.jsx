import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import StatusPill from '../components/StatusPill.jsx';
import { MatchBadge, formatDate } from '../components/JobBits.jsx';
import { applicationApi, downloadResume } from '../services/api.js';

const WITHDRAWABLE = ['applied', 'shortlisted', 'interview'];

export default function StudentApplicationDetailPage() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    try {
      const data = await applicationApi.getMine(id);
      setApplication(data.application);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, [id]);

  async function withdraw() {
    if (!window.confirm('Withdraw this application? The recruiter will be notified.')) return;
    setBusy(true); setError('');
    try {
      const data = await applicationApi.withdraw(id);
      setApplication((current) => ({ ...current, ...data.application }));
      setNotice('Application withdrawn. The recruiter has been notified.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="text-muted">Loading application…</p>;
  if (!application) {
    return (
      <div className="space-y-4">
        <Link to="/student/applications" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
          <ArrowLeft size={15} /> Back to applications
        </Link>
        <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">
          {error || 'Application not found'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/student/applications" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
        <ArrowLeft size={15} /> Back to applications
      </Link>
      {notice && <p className="rounded-card border border-verified/40 bg-verified-bg px-4 py-3 text-sm text-verified-text">{notice}</p>}
      {error && <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">{error}</p>}

      <section className="rounded-card border border-line bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">
                {application.job.title}
              </h1>
              <StatusPill status={application.status} />
            </div>
            <p className="mt-1 text-muted">
              {application.job.company?.name || 'Company'} · Applied {formatDate(application.createdAt)}
            </p>
          </div>
          <MatchBadge
            match={application.matchScore != null ? { total: application.matchScore } : null}
            large
          />
        </div>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-muted">Resume attached</dt>
            <dd className="mt-1 flex items-center gap-2">
              {application.resume
                ? `${application.resume.originalName} (version ${application.resume.version})`
                : 'No resume attached'}
              {application.resume && (
                <button
                  type="button"
                  onClick={() => downloadResume(application.resume).catch((err) => setError(err.message))}
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <Download size={14} /> Download
                </button>
              )}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-muted">Cover note</dt>
            <dd className="mt-1 whitespace-pre-line">{application.coverNote || 'No cover note'}</dd>
          </div>
        </dl>
        {WITHDRAWABLE.includes(application.status) && (
          <div className="mt-5 border-t border-line pt-5">
            <button
              type="button"
              disabled={busy}
              onClick={withdraw}
              className="btn-secondary text-error hover:border-error/40 hover:text-error"
            >
              {busy ? 'Withdrawing…' : 'Withdraw application'}
            </button>
          </div>
        )}
      </section>

      <section className="rounded-card border border-line bg-card p-6 shadow-card" aria-label="Status timeline">
        <h2 className="font-heading text-lg font-semibold">Status timeline</h2>
        <p className="mt-1 text-sm text-muted">
          Every step is recorded. Your match score was captured when you applied and
          does not change if you edit your profile later.
        </p>
        <ol className="mt-5 space-y-0">
          {application.statusHistory.map((entry, index) => (
            <li key={`${entry.status}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
              {index < application.statusHistory.length - 1 && (
                <span className="absolute left-[7px] top-4 h-full w-px bg-line" aria-hidden="true" />
              )}
              <span className="relative mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 border-primary bg-card" aria-hidden="true" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={entry.status} />
                  <span className="text-sm text-muted">{formatDate(entry.createdAt)}</span>
                </div>
                {entry.note && <p className="mt-1 text-sm text-muted">{entry.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
