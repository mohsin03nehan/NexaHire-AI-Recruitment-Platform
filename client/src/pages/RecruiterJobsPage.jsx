import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, MapPin, Pencil, Plus, Send, Trash2, Users, XCircle } from 'lucide-react';
import StatusPill from '../components/StatusPill.jsx';
import { formatDate, formatSalary } from '../components/JobBits.jsx';
import { recruiterApi } from '../services/api.js';

export default function RecruiterJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [company, setCompany] = useState(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [jobsData, companyData] = await Promise.all([
        recruiterApi.listJobs(),
        recruiterApi.getCompany(),
      ]);
      setJobs(jobsData.jobs || []);
      setCompany(companyData.company);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function act(job, action) {
    const confirmations = {
      publish: `Publish "${job.title}"? Students will be able to see it.`,
      close: `Close "${job.title}"? Students will no longer see it.`,
      delete: `Delete "${job.title}" permanently? This cannot be undone.`,
    };
    if (!window.confirm(confirmations[action])) return;
    setBusyId(job.id);
    setError('');
    setNotice('');
    try {
      if (action === 'publish') await recruiterApi.publishJob(job.id);
      if (action === 'close') await recruiterApi.closeJob(job.id);
      if (action === 'delete') await recruiterApi.deleteJob(job.id);
      setNotice(action === 'delete' ? 'Job deleted' : `Job ${action === 'publish' ? 'published' : 'closed'}`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const verified = company && company.verificationStatus === 'verified';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">My jobs</h1>
          <p className="mt-1 max-w-2xl text-muted">
            Draft jobs stay private. Published jobs are visible to students with an
            explainable match score.
          </p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn-primary">
          <Plus size={16} className="mr-1.5" /> Create job
        </Link>
      </div>

      {company === null && (
        <p className="rounded-card border border-pending/40 bg-pending-bg px-4 py-3 text-sm text-pending-text">
          Register your company first. <Link className="font-semibold underline" to="/recruiter/company">Go to company profile</Link>
        </p>
      )}
      {company && !verified && (
        <p className="rounded-card border border-pending/40 bg-pending-bg px-4 py-3 text-sm text-pending-text">
          Your company is {company.verificationStatus}. You can prepare draft jobs now,
          but publishing unlocks after admin verification.{' '}
          <Link className="font-semibold underline" to="/recruiter/company">View company status</Link>
        </p>
      )}
      {notice && (
        <p className="rounded-card border border-verified/40 bg-verified-bg px-4 py-3 text-sm text-verified-text">{notice}</p>
      )}
      {error && (
        <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">{error}</p>
      )}

      {loading ? (
        <p className="text-muted">Loading your jobs…</p>
      ) : jobs.length === 0 ? (
        <section className="rounded-card border border-line bg-card p-8 text-center shadow-card">
          <Briefcase size={28} className="mx-auto text-primary" />
          <h2 className="mt-3 font-heading text-lg font-semibold">No jobs yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Create your first job as a draft, add the required skills, then publish it
            once your company is verified.
          </p>
          <Link to="/recruiter/jobs/new" className="btn-primary mt-4">Create job</Link>
        </section>
      ) : (
        <ul className="space-y-3">
          {jobs.map((job) => (
            <li key={job.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-lg font-semibold">{job.title}</h2>
                    <StatusPill status={job.status} />
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1"><MapPin size={14} /> {job.location || 'Location not set'}</span>
                    <span className="metric">{formatSalary(job.salary)}</span>
                    <span>Deadline: {formatDate(job.deadline)}</span>
                  </p>
                  {job.requiredSkills.length > 0 && (
                    <p className="mt-2 text-sm text-muted">
                      Required: {job.requiredSkills.join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/recruiter/jobs/${job.id}/applicants`} className="btn-secondary">
                    <Users size={15} className="mr-1.5" /> Applicants
                  </Link>
                  <Link to={`/recruiter/jobs/${job.id}/edit`} className="btn-secondary">
                    <Pencil size={15} className="mr-1.5" /> Edit
                  </Link>
                  {job.status !== 'published' && (
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => act(job, 'publish')}
                      className="btn-primary"
                    >
                      <Send size={15} className="mr-1.5" /> Publish
                    </button>
                  )}
                  {job.status === 'published' && (
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => act(job, 'close')}
                      className="btn-secondary"
                    >
                      <XCircle size={15} className="mr-1.5" /> Close
                    </button>
                  )}
                  {job.status !== 'published' && (
                    <button
                      type="button"
                      disabled={busyId === job.id}
                      onClick={() => act(job, 'delete')}
                      className="btn-secondary text-error hover:border-error/40 hover:text-error"
                    >
                      <Trash2 size={15} className="mr-1.5" /> Delete
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
