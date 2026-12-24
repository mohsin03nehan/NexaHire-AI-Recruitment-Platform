import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Building2, ExternalLink, XCircle } from 'lucide-react';
import StatusPill from '../components/StatusPill.jsx';
import { adminApi } from '../services/api.js';

const FILTERS = [
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
  { value: '', label: 'All' },
];

export default function AdminCompaniesPage() {
  const [filter, setFilter] = useState('pending');
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [actingId, setActingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.listCompanies(filter || undefined);
      setCompanies(data.companies || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  async function handleVerify(company) {
    setActingId(company.id); setError(''); setSuccess('');
    try {
      await adminApi.verifyCompany(company.id);
      setSuccess(`${company.name} is verified. The recruiter has been notified.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setActingId(null);
    }
  }

  async function handleReject(event) {
    event.preventDefault();
    if (!rejectTarget) return;
    setActingId(rejectTarget.id); setError(''); setSuccess('');
    try {
      await adminApi.rejectCompany(rejectTarget.id, rejectReason);
      setSuccess(`${rejectTarget.name} was rejected. The recruiter has been notified with your reason.`);
      setRejectTarget(null);
      setRejectReason('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">Company verification</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Verify a company before it can publish jobs. Every decision is written to the audit log
          and the recruiter is notified.
        </p>
      </div>

      {error && <p className="rounded-control bg-error-bg px-4 py-3 text-sm font-medium text-error" role="alert">{error}</p>}
      {success && <p className="rounded-control bg-verified-bg px-4 py-3 text-sm font-medium text-verified-text" role="status">{success}</p>}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter companies by status">
        {FILTERS.map(({ value, label }) => (
          <button key={label} type="button" role="tab" aria-selected={filter === value}
            onClick={() => setFilter(value)}
            className={`rounded-pill px-4 py-1.5 text-sm font-semibold transition duration-state ease-out ${
              filter === value ? 'bg-primary text-white' : 'border border-line bg-card text-muted hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-muted" role="status">Loading companies…</p>
      ) : companies.length === 0 ? (
        <div className="rounded-card border border-line bg-card p-10 text-center shadow-card">
          <Building2 size={28} className="mx-auto text-muted" />
          <p className="mt-3 font-heading font-semibold">No {filter || ''} companies</p>
          <p className="mt-1 text-sm text-muted">
            {filter === 'pending'
              ? 'New company registrations will appear here for verification.'
              : 'Companies with this status will appear here.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {companies.map((company) => (
            <li key={company.id} className="rounded-card border border-line bg-card p-6 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  {company.logo ? (
                    <img src={company.logo} alt={`${company.name} logo`}
                      className="h-12 w-12 rounded-card border border-line object-contain p-1" />
                  ) : (
                    <span className="grid h-12 w-12 place-items-center rounded-card bg-primary-container text-primary-onContainer">
                      <Building2 size={22} />
                    </span>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-heading text-lg font-semibold">{company.name}</h2>
                      <StatusPill status={company.verificationStatus} />
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                      {[company.industry, company.location].filter(Boolean).join(' · ') || 'Industry and location not provided'}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Owner: {company.owner?.name || 'Unknown'}
                      {company.owner?.email ? ` (${company.owner.email})` : ''}
                    </p>
                    {company.website && (
                      <a href={company.website} target="_blank" rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                        {company.website} <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </div>
                <p className="metric font-mono text-xs text-muted">
                  {company.createdAt
                    ? new Date(company.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })
                    : ''}
                </p>
              </div>

              {company.description && (
                <p className="mt-4 text-sm leading-relaxed text-muted">{company.description}</p>
              )}
              {company.verificationStatus === 'rejected' && company.rejectionReason && (
                <p className="mt-4 rounded-control bg-error-bg px-4 py-3 text-sm font-medium text-error">
                  Rejection reason: {company.rejectionReason}
                </p>
              )}

              <div className="mt-5 flex flex-wrap justify-end gap-2">
                {company.verificationStatus !== 'verified' && (
                  <button type="button" disabled={actingId === company.id}
                    onClick={() => handleVerify(company)} className="btn-primary">
                    <BadgeCheck size={16} className="mr-1.5" />
                    {actingId === company.id ? 'Working…' : 'Verify company'}
                  </button>
                )}
                {company.verificationStatus !== 'rejected' && (
                  <button type="button" disabled={actingId === company.id}
                    onClick={() => { setRejectTarget(company); setRejectReason(''); }}
                    className="btn-secondary hover:border-error/40 hover:text-error">
                    <XCircle size={16} className="mr-1.5" /> Reject company
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-ink/40 px-4" role="dialog" aria-modal="true" aria-label={`Reject ${rejectTarget.name}`}>
          <form onSubmit={handleReject} className="w-full max-w-md rounded-card border border-line bg-card p-6 shadow-card">
            <h2 className="font-heading text-lg font-semibold">Reject {rejectTarget.name}?</h2>
            <p className="mt-1 text-sm text-muted">
              The recruiter will see this reason and can fix the issue and resubmit.
            </p>
            <label className="mt-4 block">
              <span className="label">Rejection reason</span>
              <textarea className="input" rows={3} required minLength={5} maxLength={500}
                value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain what must be fixed before verification" />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn-secondary"
                onClick={() => setRejectTarget(null)} disabled={actingId === rejectTarget.id}>
                Cancel
              </button>
              <button type="submit" disabled={actingId === rejectTarget.id}
                className="inline-flex items-center justify-center rounded-control bg-error px-4 py-2 text-sm font-semibold text-white transition duration-state ease-out hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60">
                {actingId === rejectTarget.id ? 'Rejecting…' : 'Reject company'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
