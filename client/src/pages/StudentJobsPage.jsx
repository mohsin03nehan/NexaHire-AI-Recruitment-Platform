import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Briefcase, MapPin, Search } from 'lucide-react';
import {
  EXPERIENCE_LABELS, JOB_TYPE_LABELS, MatchBadge, SkillChips, WORK_MODE_LABELS,
  formatDate, formatSalary,
} from '../components/JobBits.jsx';
import { jobsApi } from '../services/api.js';

const EMPTY_FILTERS = {
  q: '', location: '', skill: '', jobType: '', workMode: '', experienceLevel: '', sort: 'match',
};

function FilterSelect({ label, value, onChange, options, allLabel }) {
  return (
    <div>
      <label className="label" htmlFor={label}>{label}</label>
      <select id={label} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{allLabel}</option>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>{text}</option>
        ))}
      </select>
    </div>
  );
}

export default function StudentJobsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (page, append) => {
    if (append) setLoadingMore(true); else setLoading(true);
    setError('');
    try {
      const data = await jobsApi.list({ ...filters, page, limit: 12 });
      setJobs((prev) => (append ? [...prev, ...(data.jobs || [])] : data.jobs || []));
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => load(1, false), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const set = (field) => (value) => setFilters((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">Browse jobs</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Only jobs from verified companies are listed. Your match score shows exactly
          which skills and preferences earned each point.
        </p>
      </div>

      <section className="rounded-card border border-line bg-card p-5 shadow-card" aria-label="Search and filters">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="search">Search jobs</label>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input id="search" className="input pl-9" placeholder="Title, skill or company"
                value={filters.q} onChange={(e) => set('q')(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="filter-location">Location</label>
            <input id="filter-location" className="input" placeholder="Bahawalpur"
              value={filters.location} onChange={(e) => set('location')(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="filter-skill">Skill</label>
            <input id="filter-skill" className="input" placeholder="React"
              value={filters.skill} onChange={(e) => set('skill')(e.target.value)} />
          </div>
          <FilterSelect label="Job type" value={filters.jobType} onChange={set('jobType')}
            options={JOB_TYPE_LABELS} allLabel="All job types" />
          <FilterSelect label="Work mode" value={filters.workMode} onChange={set('workMode')}
            options={WORK_MODE_LABELS} allLabel="All work modes" />
          <FilterSelect label="Experience" value={filters.experienceLevel} onChange={set('experienceLevel')}
            options={EXPERIENCE_LABELS} allLabel="All levels" />
          <div>
            <label className="label" htmlFor="sort">Sort by</label>
            <select id="sort" className="input" value={filters.sort} onChange={(e) => set('sort')(e.target.value)}>
              <option value="match">Best match</option>
              <option value="newest">Newest</option>
              <option value="deadline">Deadline soonest</option>
              <option value="salary">Salary highest</option>
            </select>
          </div>
        </div>
      </section>

      {error && (
        <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">{error}</p>
      )}

      {loading ? (
        <p className="text-muted">Loading jobs…</p>
      ) : jobs.length === 0 ? (
        <section className="rounded-card border border-line bg-card p-8 text-center shadow-card">
          <Briefcase size={28} className="mx-auto text-primary" />
          <h2 className="mt-3 font-heading text-lg font-semibold">No jobs match your search</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Try removing a filter, or check back when verified companies publish new roles.
          </p>
          <button type="button" className="btn-secondary mt-4" onClick={() => setFilters(EMPTY_FILTERS)}>
            Clear filters
          </button>
        </section>
      ) : (
        <>
          <p className="text-sm text-muted">
            <span className="metric font-semibold text-ink">{pagination ? pagination.total : jobs.length}</span>{' '}
            published job{pagination && pagination.total === 1 ? '' : 's'}
          </p>
          <ul className="grid gap-4 lg:grid-cols-2">
            {jobs.map((job) => (
              <li key={job.id}>
                <Link
                  to={`/student/jobs/${job.id}`}
                  className="block h-full rounded-card border border-line bg-card p-5 shadow-card transition duration-state ease-out hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-heading text-lg font-semibold">{job.title}</h2>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-muted">
                        {job.company.name}
                        {job.company.verificationStatus === 'verified' && (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-verified-bg px-2 py-0.5 text-[11px] font-semibold text-verified-text">
                            <BadgeCheck size={12} /> Verified
                          </span>
                        )}
                      </p>
                    </div>
                    <MatchBadge match={job.match} />
                  </div>
                  <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1"><MapPin size={14} /> {job.location || 'Location not set'}</span>
                    <span>{JOB_TYPE_LABELS[job.jobType]} · {WORK_MODE_LABELS[job.workMode]}</span>
                    <span className="metric">{formatSalary(job.salary)}</span>
                    <span>Apply by {formatDate(job.deadline)}</span>
                  </p>
                  <div className="mt-3">
                    <SkillChips
                      matched={job.match ? job.match.breakdown.skills.matchedSkills : job.requiredSkills}
                      missing={job.match ? job.match.breakdown.skills.missingSkills : []}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {pagination && pagination.page < pagination.totalPages && (
            <div className="text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => load(pagination.page + 1, true)}
                className="btn-secondary"
              >
                {loadingMore ? 'Loading…' : 'Load more jobs'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
