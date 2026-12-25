import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Send } from 'lucide-react';
import StatusPill from '../components/StatusPill.jsx';
import {
  EDUCATION_LABELS, EXPERIENCE_LABELS, JOB_TYPE_LABELS, WORK_MODE_LABELS,
} from '../components/JobBits.jsx';
import { recruiterApi } from '../services/api.js';

const EMPTY = {
  title: '', description: '', responsibilities: '', requiredSkills: '', preferredSkills: '',
  location: '', jobType: 'full-time', workMode: 'onsite', experienceLevel: 'entry',
  educationLevel: 'bachelor', salaryMin: '', salaryMax: '', currency: 'PKR', deadline: '',
};

function toForm(job) {
  return {
    title: job.title || '',
    description: job.description || '',
    responsibilities: (job.responsibilities || []).join('\n'),
    requiredSkills: (job.requiredSkills || []).join(', '),
    preferredSkills: (job.preferredSkills || []).join(', '),
    location: job.location || '',
    jobType: job.jobType || 'full-time',
    workMode: job.workMode || 'onsite',
    experienceLevel: job.experienceLevel || 'entry',
    educationLevel: job.educationLevel || 'none',
    salaryMin: job.salary && job.salary.min != null ? String(job.salary.min) : '',
    salaryMax: job.salary && job.salary.max != null ? String(job.salary.max) : '',
    currency: (job.salary && job.salary.currency) || 'PKR',
    deadline: job.deadline ? String(job.deadline).slice(0, 10) : '',
  };
}

function toPayload(form) {
  const list = (value, separator) => value.split(separator).map((v) => v.trim()).filter(Boolean);
  const payload = {
    title: form.title.trim(),
    description: form.description.trim(),
    responsibilities: list(form.responsibilities, '\n'),
    requiredSkills: list(form.requiredSkills, ','),
    preferredSkills: list(form.preferredSkills, ','),
    location: form.location.trim(),
    jobType: form.jobType,
    workMode: form.workMode,
    experienceLevel: form.experienceLevel,
    educationLevel: form.educationLevel,
    salary: { currency: form.currency.trim().toUpperCase() || 'PKR' },
  };
  if (form.salaryMin !== '') payload.salary.min = Number(form.salaryMin);
  if (form.salaryMax !== '') payload.salary.max = Number(form.salaryMax);
  if (form.deadline) payload.deadline = new Date(`${form.deadline}T23:59:59`).toISOString();
  return payload;
}

function Select({ label, value, onChange, options }) {
  return (
    <div>
      <label className="label" htmlFor={label}>{label}</label>
      <select id={label} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>{text}</option>
        ))}
      </select>
    </div>
  );
}

export default function RecruiterJobFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editing) return;
    recruiterApi.getJob(id)
      .then((data) => { setForm(toForm(data.job)); setStatus(data.job.status); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, editing]);

  const set = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));
  const setInput = (field) => (e) => set(field)(e.target.value);

  async function save(publishAfter) {
    setSaving(true);
    setError('');
    try {
      const payload = toPayload(form);
      const data = editing
        ? await recruiterApi.updateJob(id, payload)
        : await recruiterApi.createJob(payload);
      if (publishAfter) await recruiterApi.publishJob(data.job.id);
      navigate('/recruiter/jobs');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (loading) return <p className="text-muted">Loading job…</p>;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/recruiter/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
          <ArrowLeft size={15} /> Back to my jobs
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">
            {editing ? 'Edit job' : 'Create job'}
          </h1>
          {status && <StatusPill status={status} />}
        </div>
        <p className="mt-1 max-w-2xl text-muted">
          Required skills carry the most match points for students, so list the skills
          the role truly needs.
        </p>
      </div>

      {error && (
        <p className="rounded-card border border-error/40 bg-error-bg px-4 py-3 text-sm text-error" role="alert">{error}</p>
      )}

      <form
        className="space-y-5 rounded-card border border-line bg-card p-6 shadow-card"
        onSubmit={(e) => { e.preventDefault(); save(false); }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="title">Job title</label>
            <input id="title" className="input" required minLength={3} maxLength={150}
              placeholder="Frontend Developer" value={form.title} onChange={setInput('title')} />
          </div>
          <div>
            <label className="label" htmlFor="location">Location</label>
            <input id="location" className="input" maxLength={120}
              placeholder="Bahawalpur" value={form.location} onChange={setInput('location')} />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" className="input" required minLength={20} maxLength={8000} rows={5}
            placeholder="Describe the role, the team and what success looks like."
            value={form.description} onChange={setInput('description')} />
        </div>

        <div>
          <label className="label" htmlFor="responsibilities">Responsibilities (one per line)</label>
          <textarea id="responsibilities" className="input" rows={4}
            placeholder={'Build React interfaces\nReview pull requests'}
            value={form.responsibilities} onChange={setInput('responsibilities')} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="requiredSkills">Required skills (comma separated)</label>
            <input id="requiredSkills" className="input" placeholder="React, JavaScript, CSS"
              value={form.requiredSkills} onChange={setInput('requiredSkills')} />
          </div>
          <div>
            <label className="label" htmlFor="preferredSkills">Preferred skills (comma separated)</label>
            <input id="preferredSkills" className="input" placeholder="TypeScript, Tailwind CSS"
              value={form.preferredSkills} onChange={setInput('preferredSkills')} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="Job type" value={form.jobType} onChange={set('jobType')} options={JOB_TYPE_LABELS} />
          <Select label="Work mode" value={form.workMode} onChange={set('workMode')} options={WORK_MODE_LABELS} />
          <Select label="Experience level" value={form.experienceLevel} onChange={set('experienceLevel')} options={EXPERIENCE_LABELS} />
          <Select label="Education level" value={form.educationLevel} onChange={set('educationLevel')} options={EDUCATION_LABELS} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="salaryMin">Salary minimum</label>
            <input id="salaryMin" className="input metric" type="number" min="0"
              placeholder="80000" value={form.salaryMin} onChange={setInput('salaryMin')} />
          </div>
          <div>
            <label className="label" htmlFor="salaryMax">Salary maximum</label>
            <input id="salaryMax" className="input metric" type="number" min="0"
              placeholder="120000" value={form.salaryMax} onChange={setInput('salaryMax')} />
          </div>
          <div>
            <label className="label" htmlFor="currency">Currency</label>
            <input id="currency" className="input" maxLength={3}
              value={form.currency} onChange={setInput('currency')} />
          </div>
          <div>
            <label className="label" htmlFor="deadline">Application deadline</label>
            <input id="deadline" className="input" type="date"
              value={form.deadline} onChange={setInput('deadline')} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-line pt-5">
          <button type="submit" disabled={saving} className="btn-secondary">
            <Save size={15} className="mr-1.5" /> {saving ? 'Saving…' : 'Save draft'}
          </button>
          {status !== 'published' && (
            <button type="button" disabled={saving} onClick={() => save(true)} className="btn-primary">
              <Send size={15} className="mr-1.5" /> Save and publish
            </button>
          )}
        </div>
        <p className="text-sm text-muted">
          Publishing needs a verified company. Drafts stay private until you publish.
        </p>
      </form>
    </div>
  );
}
