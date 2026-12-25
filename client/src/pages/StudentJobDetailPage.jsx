import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarDays, MapPin, Wallet } from 'lucide-react';
import {
  EDUCATION_LABELS, EXPERIENCE_LABELS, JOB_TYPE_LABELS, MatchBadge, SkillChips,
  WORK_MODE_LABELS, formatDate, formatSalary,
} from '../components/JobBits.jsx';
import { applicationApi, jobsApi, resumeApi } from '../services/api.js';

const FACTORS = [
  ['skills', 'Skills'],
  ['education', 'Education'],
  ['experience', 'Experience'],
  ['preferences', 'Preferences'],
];

function BreakdownBar({ label, factor }) {
  const percent = factor.max ? Math.min(100, (factor.earned / factor.max) * 100) : 0;
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold">{label}</span>
        <span className="metric text-sm text-muted">
          {factor.earned} / {factor.max} points
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-pill bg-canvas" aria-hidden="true">
        <div className="h-full rounded-pill bg-verified" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{factor.explanation}</p>
    </li>
  );
}

export default function StudentJobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applyOpen, setApplyOpen] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [existingApplication, setExistingApplication] = useState(null);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');

  useEffect(() => {
    jobsApi.get(id)
      .then((data) => setJob(data.job))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    resumeApi.list()
      .then((data) => {
        const list = data.resumes || [];
        setResumes(list);
        const primary = list.find((resume) => resume.isPrimary) || list[0];
        if (primary) setResumeId(primary.id);
      })
      .catch(() => {});
    applicationApi.listMine()
      .then((data) => {
        const found = (data.applications || []).find(
          (application) => application.job.id === id);
        if (found) setExistingApplication(found);
      })
      .catch(() => {});
  }, [id]);

  async function submitApplication(event) {
    event.preventDefault();
    setApplying(true);
    setApplyError('');
    try {
      const data = await applicationApi.apply({
        jobId: id,
        resumeId: resumeId || undefined,
        coverNote,
      });
      navigate(`/student/applications/${data.application.id}`);
    } catch (err) {
      setApplyError(err.message);
      setApplying(false);
    }
  }

  if (loading) return <p className="text-muted">Loading job…</p>;
  if (error || !job) {
    return (
      <div className="space-y-4">
        <Link to="/student/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
          <ArrowLeft size={15} /> Back to jobs
        </Link>
        <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">
          {error || 'Job not found'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/student/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
        <ArrowLeft size={15} /> Back to jobs
      </Link>

      <section className="rounded-card border border-line bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">{job.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-muted">
              {job.company.name}
              {job.company.industry ? ` · ${job.company.industry}` : ''}
              {job.company.verificationStatus === 'verified' && (
                <span className="inline-flex items-center gap-1 rounded-pill bg-verified-bg px-2 py-0.5 text-[11px] font-semibold text-verified-text">
                  <BadgeCheck size={12} /> Verified company
                </span>
              )}
            </p>
          </div>
          <MatchBadge match={job.match} large />
        </div>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="flex items-center gap-1.5 font-semibold text-muted"><MapPin size={14} /> Location</dt>
            <dd className="mt-1">{job.location || 'Not set'} · {WORK_MODE_LABELS[job.workMode]}</dd>
          </div>
          <div>
            <dt className="font-semibold text-muted">Job type</dt>
            <dd className="mt-1">{JOB_TYPE_LABELS[job.jobType]} · {EXPERIENCE_LABELS[job.experienceLevel]}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 font-semibold text-muted"><Wallet size={14} /> Salary</dt>
            <dd className="metric mt-1">{formatSalary(job.salary)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 font-semibold text-muted"><CalendarDays size={14} /> Apply by</dt>
            <dd className="mt-1">{formatDate(job.deadline)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-muted">
          Education asked for: {EDUCATION_LABELS[job.educationLevel] || job.educationLevel}
        </p>
        <div className="mt-5 border-t border-line pt-5">
          {existingApplication ? (
            <>
              <p className="text-sm font-medium text-verified-text">
                You have applied to this job. Current status: {existingApplication.status}.
              </p>
              <Link to={`/student/applications/${existingApplication.id}`} className="btn-primary mt-3">
                View application
              </Link>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setApplyOpen(true)} className="btn-primary">
                Apply for this job
              </button>
              <p className="mt-2 text-sm text-muted">
                Your profile and match score are captured when you apply, so the
                recruiter sees exactly what you submitted.
              </p>
            </>
          )}
        </div>
      </section>

      {job.match && (
        <section className="rounded-card border border-line bg-card p-6 shadow-card" aria-label="Match breakdown">
          <h2 className="font-heading text-lg font-semibold">
            Why your match is <span className="metric">{Math.round(job.match.total)}%</span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            Weighted score: skills {job.match.weights.skills}, education {job.match.weights.education},
            experience {job.match.weights.experience}, preferences {job.match.weights.preferences}.
            NexaHire explains the score; it never decides for the recruiter.
          </p>
          <ul className="mt-5 space-y-5">
            {FACTORS.map(([key, label]) => (
              <BreakdownBar key={key} label={label} factor={job.match.breakdown[key]} />
            ))}
          </ul>
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-sm font-semibold">Skills</h3>
            <p className="mb-2 mt-1 text-sm text-muted">
              Green skills are on your profile. Amber skills are missing.
            </p>
            <SkillChips
              matched={job.match.breakdown.skills.matchedSkills}
              missing={job.match.breakdown.skills.missingSkills}
              limit={30}
            />
          </div>
        </section>
      )}

      {applyOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 px-4" role="dialog" aria-modal="true" aria-label="Apply for this job">
          <form
            onSubmit={submitApplication}
            className="w-full max-w-lg rounded-card border border-line bg-card p-6 shadow-card"
          >
            <h2 className="font-heading text-lg font-semibold">Apply for {job.title}</h2>
            <p className="mt-1 text-sm text-muted">
              Choose the resume version to attach. It is shared only with this
              recruiter through a private download.
            </p>
            {applyError && (
              <p className="mt-3 rounded-control border border-error/40 bg-error-bg px-3 py-2 text-sm text-error" role="alert">
                {applyError}
              </p>
            )}
            <label className="label mt-4" htmlFor="apply-resume">Resume</label>
            {resumes.length > 0 ? (
              <select
                id="apply-resume"
                className="input"
                value={resumeId}
                onChange={(event) => setResumeId(event.target.value)}
              >
                {resumes.map((resume) => (
                  <option key={resume.id} value={resume.id}>
                    {resume.originalName} — version {resume.version}{resume.isPrimary ? ' (primary)' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-sm text-muted">
                No resume uploaded yet.{' '}
                <Link to="/student/resumes" className="font-semibold text-primary underline">
                  Upload a PDF resume
                </Link>{' '}
                first, or apply without one.
              </p>
            )}
            <label className="label mt-4" htmlFor="apply-cover">Cover note (optional)</label>
            <textarea
              id="apply-cover"
              className="input min-h-28"
              maxLength={2000}
              value={coverNote}
              onChange={(event) => setCoverNote(event.target.value)}
              placeholder="Tell the recruiter why you fit this role"
            />
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" disabled={applying} onClick={() => setApplyOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={applying} className="btn-primary">
                {applying ? 'Submitting…' : 'Submit application'}
              </button>
            </div>
          </form>
        </div>
      )}

      <section className="rounded-card border border-line bg-card p-6 shadow-card">
        <h2 className="font-heading text-lg font-semibold">About the role</h2>
        <p className="mt-2 whitespace-pre-line leading-relaxed text-ink">{job.description}</p>
        {job.responsibilities.length > 0 && (
          <>
            <h3 className="mt-5 font-heading font-semibold">Responsibilities</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
              {job.responsibilities.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </>
        )}
        {job.requiredSkills.length > 0 && (
          <>
            <h3 className="mt-5 font-heading font-semibold">Required skills</h3>
            <p className="mt-1 text-muted">{job.requiredSkills.join(', ')}</p>
          </>
        )}
        {job.preferredSkills.length > 0 && (
          <>
            <h3 className="mt-5 font-heading font-semibold">Preferred skills</h3>
            <p className="mt-1 text-muted">{job.preferredSkills.join(', ')}</p>
          </>
        )}
      </section>
    </div>
  );
}
