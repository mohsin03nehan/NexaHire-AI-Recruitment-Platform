import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Users } from 'lucide-react';
import StatusPill from '../components/StatusPill.jsx';
import { MatchBadge, SkillChips, formatDate } from '../components/JobBits.jsx';
import { applicationApi, downloadResume } from '../services/api.js';

const ACTIONS = {
  applied: [
    ['shortlisted', 'Shortlist', 'btn-primary'],
    ['rejected', 'Reject', 'btn-secondary text-error hover:border-error/40 hover:text-error'],
  ],
  shortlisted: [
    ['interview', 'Move to interview', 'btn-primary'],
    ['rejected', 'Reject', 'btn-secondary text-error hover:border-error/40 hover:text-error'],
  ],
  interview: [
    ['hired', 'Hire', 'btn-primary'],
    ['rejected', 'Reject', 'btn-secondary text-error hover:border-error/40 hover:text-error'],
  ],
};

export default function RecruiterApplicantsPage() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    try {
      const data = await applicationApi.listForJob(jobId);
      setJob(data.job);
      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, [jobId]);

  async function changeStatus(application, status) {
    const label = status === 'interview' ? 'move to interview' : status;
    if (!window.confirm(`${label[0].toUpperCase()}${label.slice(1)} ${application.student.name}? The student will be notified.`)) return;
    setBusyId(application.id); setError(''); setNotice('');
    try {
      await applicationApi.updateStatus(application.id, status);
      setNotice(`${application.student.name} is now ${status}. The student has been notified.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/recruiter/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
        <ArrowLeft size={15} /> Back to my jobs
      </Link>
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">
          Applicants{job ? ` — ${job.title}` : ''}
        </h1>
        <p className="mt-1 max-w-2xl text-muted">
          Sorted by explainable match score. The score explains fit; every decision
          below is yours — NexaHire never auto-rejects a candidate.
        </p>
      </div>
      {notice && <p className="rounded-card border border-verified/40 bg-verified-bg px-4 py-3 text-sm text-verified-text">{notice}</p>}
      {error && <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">{error}</p>}

      {loading ? (
        <p className="text-muted">Loading applicants…</p>
      ) : applications.length === 0 ? (
        <section className="rounded-card border border-line bg-card p-8 text-center shadow-card">
          <Users size={28} className="mx-auto text-primary" />
          <h2 className="mt-3 font-heading text-lg font-semibold">No applicants yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            When students apply, they appear here ranked by match score with their
            profile summary and attached resume.
          </p>
        </section>
      ) : (
        <ul className="space-y-3">
          {applications.map((application) => {
            const skills = application.matchBreakdown?.breakdown?.skills;
            return (
              <li key={application.id} className="rounded-card border border-line bg-card p-5 shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-semibold">{application.student.name}</h2>
                      <StatusPill status={application.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {application.student.email}
                      {application.profileSummary?.headline ? ` · ${application.profileSummary.headline}` : ''}
                      {application.profileSummary?.location ? ` · ${application.profileSummary.location}` : ''}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Applied {formatDate(application.createdAt)}
                      {application.resume
                        ? ` · Resume v${application.resume.version} (${application.resume.originalName})`
                        : ' · No resume attached'}
                    </p>
                  </div>
                  <MatchBadge
                    match={application.matchScore != null ? { total: application.matchScore } : null}
                    large
                  />
                </div>
                {skills && (
                  <div className="mt-3">
                    <SkillChips matched={skills.matchedSkills} missing={skills.missingSkills} limit={16} />
                  </div>
                )}
                {application.coverNote && (
                  <p className="mt-3 whitespace-pre-line rounded-control bg-canvas px-3 py-2 text-sm text-ink">
                    {application.coverNote}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {application.resume && (
                    <button
                      type="button"
                      onClick={() => downloadResume(application.resume).catch((err) => setError(err.message))}
                      className="btn-secondary"
                    >
                      <Download size={15} className="mr-1.5" /> Download resume
                    </button>
                  )}
                  {(ACTIONS[application.status] || []).map(([status, label, className]) => (
                    <button
                      key={status}
                      type="button"
                      disabled={busyId === application.id}
                      onClick={() => changeStatus(application, status)}
                      className={className}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
