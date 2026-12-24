import { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import StatusPill from '../components/StatusPill.jsx';
import { recruiterApi } from '../services/api.js';

const emptyForm = { name: '', description: '', industry: '', website: '', location: '', logo: '' };

const statusCopy = {
  pending: {
    classes: 'bg-pending-bg text-pending-text',
    text: 'Your company is waiting for admin verification. Job posting unlocks once an admin verifies it.',
  },
  verified: {
    classes: 'bg-verified-bg text-verified-text',
    text: 'Your company is verified. Changing the company name or website sends it back for re-verification.',
  },
  rejected: {
    classes: 'bg-error-bg text-error',
    text: 'Your company was not verified. Fix the issue below and save to resubmit for verification.',
  },
};

export default function RecruiterCompanyPage() {
  const [company, setCompany] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    recruiterApi.getCompany()
      .then((data) => {
        setCompany(data.company);
        if (data.company) {
          setForm({
            name: data.company.name || '', description: data.company.description || '',
            industry: data.company.industry || '', website: data.company.website || '',
            location: data.company.location || '', logo: data.company.logo || '',
          });
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function set(field, value) { setForm((current) => ({ ...current, [field]: value })); }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true); setError(''); setSuccess('');
    try {
      const data = company
        ? await recruiterApi.updateCompany(form)
        : await recruiterApi.createCompany(form);
      setCompany(data.company);
      setSuccess(data.message || (company ? 'Company profile saved' : 'Company registered and pending verification'));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-muted" role="status">Loading your company…</p>;

  const status = company ? statusCopy[company.verificationStatus] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">Company profile</h1>
            {company && <StatusPill status={company.verificationStatus} />}
          </div>
          <p className="mt-1 max-w-2xl text-muted">
            Students only see jobs from verified companies, so an admin checks every registration first.
          </p>
        </div>
        {company?.logo && (
          <img src={company.logo} alt={`${company.name} logo`}
            className="h-14 w-14 rounded-card border border-line bg-card object-contain p-1" />
        )}
      </div>

      {error && <p className="rounded-control bg-error-bg px-4 py-3 text-sm font-medium text-error" role="alert">{error}</p>}
      {success && <p className="rounded-control bg-verified-bg px-4 py-3 text-sm font-medium text-verified-text" role="status">{success}</p>}
      {status && (
        <p className={`rounded-control px-4 py-3 text-sm font-medium ${status.classes}`} role="status">
          {status.text}
          {company.verificationStatus === 'rejected' && company.rejectionReason && (
            <> Reason: {company.rejectionReason}</>
          )}
        </p>
      )}

      <form onSubmit={handleSave} className="rounded-card border border-line bg-card p-6 shadow-card">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Building2 size={20} className="text-primary" />
          {company ? 'Edit company details' : 'Register your company'}
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Company name</span>
            <input className="input" required value={form.name} maxLength={150}
              onChange={(e) => set('name', e.target.value)} placeholder="Techova" />
          </label>
          <label className="block">
            <span className="label">Industry</span>
            <input className="input" value={form.industry} maxLength={100}
              onChange={(e) => set('industry', e.target.value)} placeholder="Software" />
          </label>
          <label className="block">
            <span className="label">Website</span>
            <input className="input" value={form.website} placeholder="https://example.com"
              onChange={(e) => set('website', e.target.value)} />
          </label>
          <label className="block">
            <span className="label">Location</span>
            <input className="input" value={form.location} maxLength={120}
              onChange={(e) => set('location', e.target.value)} placeholder="Bahawalpur, Pakistan" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">Logo URL</span>
            <input className="input" value={form.logo} placeholder="https://example.com/logo.png"
              onChange={(e) => set('logo', e.target.value)} />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">Description</span>
            <textarea className="input" rows={4} value={form.description} maxLength={3000}
              onChange={(e) => set('description', e.target.value)}
              placeholder="What your company does and who you hire" />
          </label>
        </div>
        <div className="mt-6 flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save size={16} className="mr-1.5" />
            {saving ? 'Saving…' : company ? 'Save company' : 'Register company'}
          </button>
        </div>
      </form>
    </div>
  );
}
