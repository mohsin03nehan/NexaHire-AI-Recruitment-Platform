import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import StatusPill from '../components/StatusPill.jsx';
import { formatDate } from '../components/JobBits.jsx';
import { recruiterApi } from '../services/api.js';

export default function RecruiterApplicantsIndexPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    recruiterApi.listJobs()
      .then((data) => setJobs(data.jobs || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">Applicants</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Choose a job to review its applicants, ranked by explainable match score.
        </p>
      </div>
      {error && <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">{error}</p>}
      {loading ? (
        <p className="text-muted">Loading your jobs…</p>
      ) : jobs.length === 0 ? (
        <section className="rounded-card border border-line bg-card p-8 text-center shadow-card">
          <Users size={28} className="mx-auto text-primary" />
          <h2 className="mt-3 font-heading text-lg font-semibold">No jobs yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Create and publish a job first. Applicants will appear here once students apply.
          </p>
          <Link to="/recruiter/jobs/new" className="btn-primary mt-4">Create job</Link>
        </section>
      ) : (
        <ul className="space-y-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link
                to={`/recruiter/jobs/${job.id}/applicants`}
                className="block rounded-card border border-line bg-card p-5 shadow-card transition duration-state ease-out hover:border-primary/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-lg font-semibold">{job.title}</h2>
                    <StatusPill status={job.status} />
                  </div>
                  <span className="text-sm text-muted">Deadline: {formatDate(job.deadline)}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-primary">Review applicants</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
