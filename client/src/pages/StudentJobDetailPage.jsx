import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarDays, MapPin, Wallet } from 'lucide-react';
import {
  EDUCATION_LABELS, EXPERIENCE_LABELS, JOB_TYPE_LABELS, MatchBadge, SkillChips,
  WORK_MODE_LABELS, formatDate, formatSalary,
} from '../components/JobBits.jsx';
import { jobsApi } from '../services/api.js';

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
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    jobsApi.get(id)
      .then((data) => setJob(data.job))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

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
          <button type="button" disabled className="btn-primary" aria-disabled="true">
            Apply — applications arrive in Phase 5
          </button>
          <p className="mt-2 text-sm text-muted">
            Applying opens in the next phase. Complete your profile meanwhile so your
            match score is accurate.
          </p>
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
