import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import StatusPill from '../components/StatusPill.jsx';
import { MatchBadge, formatDate } from '../components/JobBits.jsx';
import { applicationApi } from '../services/api.js';

export default function StudentApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    applicationApi.listMine()
      .then((data) => setApplications(data.applications || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">My applications</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Track every application and its status timeline. Recruiters decide each
          step manually — NexaHire never auto-rejects you.
        </p>
      </div>
      {error && <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">{error}</p>}
      {loading ? (
        <p className="text-muted">Loading your applications…</p>
      ) : applications.length === 0 ? (
        <section className="rounded-card border border-line bg-card p-8 text-center shadow-card">
          <ClipboardList size={28} className="mx-auto text-primary" />
          <h2 className="mt-3 font-heading text-lg font-semibold">No applications yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Browse verified jobs, check your explainable match score, and apply with
            your primary resume.
          </p>
          <Link to="/student/jobs" className="btn-primary mt-4">Browse jobs</Link>
        </section>
      ) : (
        <ul className="space-y-3">
          {applications.map((application) => (
            <li key={application.id}>
              <Link
                to={`/student/applications/${application.id}`}
                className="block rounded-card border border-line bg-card p-5 shadow-card transition duration-state ease-out hover:border-primary/40"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-semibold">{application.job.title}</h2>
                      <StatusPill status={application.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {application.job.company?.name || 'Company'} · Applied {formatDate(application.createdAt)}
                      {application.resume ? ` · Resume v${application.resume.version}` : ' · No resume attached'}
                    </p>
                  </div>
                  <MatchBadge match={application.matchScore != null ? { total: application.matchScore } : null} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
