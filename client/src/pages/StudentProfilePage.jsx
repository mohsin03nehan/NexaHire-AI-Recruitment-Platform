import { useEffect, useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import { studentApi } from '../services/api.js';

const JOB_TYPES = ['full-time', 'part-time', 'internship', 'contract', 'freelance'];
const WORK_MODES = ['remote', 'hybrid', 'on-site'];

function Section({ title, description, children }) {
  return (
    <section className="rounded-card border border-line bg-card p-6 shadow-card">
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

function AddButton({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="btn-secondary">
      <Plus size={16} className="mr-1.5" /> {children}
    </button>
  );
}

function RemoveButton({ onClick, label }) {
  return (
    <button
      type="button" onClick={onClick} aria-label={label}
      className="rounded-control border border-line p-2 text-muted transition duration-state ease-out hover:border-error/40 hover:text-error"
    >
      <Trash2 size={16} />
    </button>
  );
}

const emptyForm = {
  headline: '', bio: '', phone: '', location: '',
  education: [], skills: [], experience: [], projects: [], certifications: [],
  preferences: { jobTypes: [], locations: [], workModes: [], industries: [] },
};

function toForm(profile) {
  return {
    headline: profile.headline || '', bio: profile.bio || '',
    phone: profile.phone || '', location: profile.location || '',
    education: (profile.education || []).map((e) => ({ ...e, startYear: e.startYear || '', endYear: e.endYear || '', field: e.field || '', grade: e.grade || '' })),
    skills: profile.skills || [],
    experience: (profile.experience || []).map((e) => ({
      ...e, location: e.location || '', description: e.description || '',
      startDate: e.startDate ? String(e.startDate).slice(0, 10) : '',
      endDate: e.endDate ? String(e.endDate).slice(0, 10) : '',
      current: e.current === true,
    })),
    projects: (profile.projects || []).map((p) => ({
      title: p.title || '', description: p.description || '', link: p.link || '',
      technologiesText: (p.technologies || []).join(', '),
    })),
    certifications: (profile.certifications || []).map((c) => ({
      name: c.name || '', issuer: c.issuer || '', year: c.year || '', link: c.link || '',
    })),
    preferences: {
      jobTypes: profile.preferences?.jobTypes || [],
      locations: profile.preferences?.locations || [],
      workModes: profile.preferences?.workModes || [],
      industries: profile.preferences?.industries || [],
    },
  };
}

export default function StudentProfilePage() {
  const [form, setForm] = useState(emptyForm);
  const [completion, setCompletion] = useState({ total: 0, breakdown: [] });
  const [skillInput, setSkillInput] = useState('');
  const [locationsText, setLocationsText] = useState('');
  const [industriesText, setIndustriesText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    studentApi.getProfile()
      .then((data) => {
        setForm(toForm(data.profile));
        setCompletion({ total: data.profile.profileCompletion, breakdown: data.profile.completionBreakdown || [] });
        setLocationsText((data.profile.preferences?.locations || []).join(', '));
        setIndustriesText((data.profile.preferences?.industries || []).join(', '));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function set(field, value) { setForm((current) => ({ ...current, [field]: value })); }
  function setEntry(field, index, key, value) {
    setForm((current) => ({
      ...current,
      [field]: current[field].map((entry, i) => (i === index ? { ...entry, [key]: value } : entry)),
    }));
  }
  function addEntry(field, entry) { set(field, [...form[field], entry]); }
  function removeEntry(field, index) { set(field, form[field].filter((_, i) => i !== index)); }

  function addSkill(raw) {
    const skill = raw.trim().toLowerCase();
    if (skill && !form.skills.includes(skill)) set('skills', [...form.skills, skill]);
    setSkillInput('');
  }

  function togglePreference(group, value) {
    const current = form.preferences[group];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    set('preferences', { ...form.preferences, [group]: next });
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true); setError(''); setSuccess('');
    const payload = {
      headline: form.headline, bio: form.bio, phone: form.phone, location: form.location,
      education: form.education
        .filter((e) => e.degree.trim() || e.institution.trim())
        .map((e) => ({
          degree: e.degree, institution: e.institution, field: e.field, grade: e.grade,
          startYear: e.startYear === '' ? undefined : Number(e.startYear),
          endYear: e.endYear === '' ? undefined : Number(e.endYear),
        })),
      skills: form.skills,
      experience: form.experience
        .filter((e) => e.title.trim() || e.company.trim())
        .map((e) => ({
          title: e.title, company: e.company, location: e.location, description: e.description,
          startDate: e.startDate || undefined,
          endDate: e.current ? undefined : (e.endDate || undefined),
          current: e.current,
        })),
      projects: form.projects
        .filter((p) => p.title.trim())
        .map((p) => ({
          title: p.title, description: p.description, link: p.link,
          technologies: p.technologiesText.split(',').map((t) => t.trim()).filter(Boolean),
        })),
      certifications: form.certifications
        .filter((c) => c.name.trim())
        .map((c) => ({
          name: c.name, issuer: c.issuer, link: c.link,
          year: c.year === '' ? undefined : Number(c.year),
        })),
      preferences: {
        jobTypes: form.preferences.jobTypes,
        workModes: form.preferences.workModes,
        locations: locationsText.split(',').map((t) => t.trim()).filter(Boolean),
        industries: industriesText.split(',').map((t) => t.trim()).filter(Boolean),
      },
    };
    try {
      const data = await studentApi.updateProfile(payload);
      setForm(toForm(data.profile));
      setCompletion({ total: data.profile.profileCompletion, breakdown: data.profile.completionBreakdown || [] });
      setSuccess('Profile saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-muted" role="status">Loading your profile…</p>;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight">My profile</h1>
          <p className="mt-1 max-w-2xl text-muted">
            A complete profile improves explainable job matching. Every point below shows exactly how it is earned.
          </p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Save size={16} className="mr-1.5" /> {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>

      {error && <p className="rounded-control bg-error-bg px-4 py-3 text-sm font-medium text-error" role="alert">{error}</p>}
      {success && <p className="rounded-control bg-verified-bg px-4 py-3 text-sm font-medium text-verified-text" role="status">{success}</p>}

      <section className="rounded-card border border-line bg-card p-6 shadow-card" aria-label="Profile completion">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-semibold">Profile completion</h2>
          <span className="metric font-heading text-2xl font-bold text-primary">{completion.total}%</span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-pill bg-line" role="progressbar"
          aria-valuenow={completion.total} aria-valuemin="0" aria-valuemax="100">
          <div className="h-full rounded-pill bg-primary transition-all duration-surface ease-out"
            style={{ width: `${completion.total}%` }} />
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {completion.breakdown.map((part) => (
            <li key={part.key} className="rounded-control border border-line px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{part.label}</span>
                <span className={`metric text-sm font-bold ${part.earned === part.max ? 'text-verified-text' : 'text-pending-text'}`}>
                  {part.earned}/{part.max}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">{part.hint}</p>
            </li>
          ))}
        </ul>
      </section>

      <Section title="Basic information">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Headline">
            <input className="input" value={form.headline} maxLength={150}
              onChange={(e) => set('headline', e.target.value)} placeholder="Frontend developer and BSSE student" />
          </Field>
          <Field label="Location">
            <input className="input" value={form.location} maxLength={120}
              onChange={(e) => set('location', e.target.value)} placeholder="Bahawalpur, Pakistan" />
          </Field>
          <Field label="Phone">
            <input className="input" value={form.phone} maxLength={30}
              onChange={(e) => set('phone', e.target.value)} placeholder="+92 300 1234567" />
          </Field>
        </div>
        <Field label="Bio">
          <textarea className="input" rows={4} value={form.bio} maxLength={2000}
            onChange={(e) => set('bio', e.target.value)}
            placeholder="Summarize your studies, strengths and the roles you are looking for" />
        </Field>
      </Section>

      <Section title="Skills" description="Type a skill and press Enter. Skills are stored lowercase so matching stays consistent.">
        <div className="flex flex-wrap gap-2">
          {form.skills.map((skill) => (
            <span key={skill} className="inline-flex items-center gap-1.5 rounded-pill bg-primary-container px-3 py-1 text-sm font-semibold text-primary-onContainer">
              {skill}
              <button type="button" aria-label={`Remove ${skill}`}
                onClick={() => set('skills', form.skills.filter((s) => s !== skill))}>
                <X size={14} />
              </button>
            </span>
          ))}
          {form.skills.length === 0 && <p className="text-sm text-muted">No skills added yet</p>}
        </div>
        <input
          className="input" value={skillInput} placeholder="Add a skill, for example react"
          onChange={(e) => setSkillInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill(skillInput); }
          }}
          onBlur={() => skillInput.trim() && addSkill(skillInput)}
        />
      </Section>

      <Section title="Education">
        {form.education.map((entry, i) => (
          <div key={i} className="rounded-control border border-line p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Degree"><input className="input" value={entry.degree} onChange={(e) => setEntry('education', i, 'degree', e.target.value)} /></Field>
              <Field label="Institution"><input className="input" value={entry.institution} onChange={(e) => setEntry('education', i, 'institution', e.target.value)} /></Field>
              <Field label="Field of study"><input className="input" value={entry.field} onChange={(e) => setEntry('education', i, 'field', e.target.value)} /></Field>
              <Field label="Grade"><input className="input" value={entry.grade} onChange={(e) => setEntry('education', i, 'grade', e.target.value)} /></Field>
              <Field label="Start year"><input className="input metric" type="number" value={entry.startYear} onChange={(e) => setEntry('education', i, 'startYear', e.target.value)} /></Field>
              <Field label="End year"><input className="input metric" type="number" value={entry.endYear} onChange={(e) => setEntry('education', i, 'endYear', e.target.value)} /></Field>
            </div>
            <div className="mt-3 flex justify-end"><RemoveButton label="Remove education" onClick={() => removeEntry('education', i)} /></div>
          </div>
        ))}
        <AddButton onClick={() => addEntry('education', { degree: '', institution: '', field: '', grade: '', startYear: '', endYear: '' })}>
          Add education
        </AddButton>
      </Section>

      <Section title="Experience">
        {form.experience.map((entry, i) => (
          <div key={i} className="rounded-control border border-line p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Job title"><input className="input" value={entry.title} onChange={(e) => setEntry('experience', i, 'title', e.target.value)} /></Field>
              <Field label="Company"><input className="input" value={entry.company} onChange={(e) => setEntry('experience', i, 'company', e.target.value)} /></Field>
              <Field label="Location"><input className="input" value={entry.location} onChange={(e) => setEntry('experience', i, 'location', e.target.value)} /></Field>
              <Field label="Start date"><input className="input metric" type="date" value={entry.startDate} onChange={(e) => setEntry('experience', i, 'startDate', e.target.value)} /></Field>
              <Field label="End date">
                <input className="input metric" type="date" value={entry.endDate} disabled={entry.current}
                  onChange={(e) => setEntry('experience', i, 'endDate', e.target.value)} />
              </Field>
              <label className="flex items-center gap-2 self-end pb-2.5 text-sm font-medium">
                <input type="checkbox" checked={entry.current}
                  onChange={(e) => setEntry('experience', i, 'current', e.target.checked)}
                  className="h-4 w-4 accent-[#4F46E5]" />
                I currently work here
              </label>
            </div>
            <div className="mt-4">
              <Field label="Description">
                <textarea className="input" rows={3} value={entry.description}
                  onChange={(e) => setEntry('experience', i, 'description', e.target.value)} />
              </Field>
            </div>
            <div className="mt-3 flex justify-end"><RemoveButton label="Remove experience" onClick={() => removeEntry('experience', i)} /></div>
          </div>
        ))}
        <AddButton onClick={() => addEntry('experience', { title: '', company: '', location: '', startDate: '', endDate: '', current: false, description: '' })}>
          Add experience
        </AddButton>
      </Section>

      <Section title="Projects">
        {form.projects.map((entry, i) => (
          <div key={i} className="rounded-control border border-line p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Project title"><input className="input" value={entry.title} onChange={(e) => setEntry('projects', i, 'title', e.target.value)} /></Field>
              <Field label="Link"><input className="input" value={entry.link} placeholder="https://…" onChange={(e) => setEntry('projects', i, 'link', e.target.value)} /></Field>
              <Field label="Technologies (comma separated)">
                <input className="input" value={entry.technologiesText} placeholder="react, node.js, mongodb"
                  onChange={(e) => setEntry('projects', i, 'technologiesText', e.target.value)} />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Description">
                <textarea className="input" rows={3} value={entry.description}
                  onChange={(e) => setEntry('projects', i, 'description', e.target.value)} />
              </Field>
            </div>
            <div className="mt-3 flex justify-end"><RemoveButton label="Remove project" onClick={() => removeEntry('projects', i)} /></div>
          </div>
        ))}
        <AddButton onClick={() => addEntry('projects', { title: '', description: '', link: '', technologiesText: '' })}>
          Add project
        </AddButton>
      </Section>

      <Section title="Certifications">
        {form.certifications.map((entry, i) => (
          <div key={i} className="rounded-control border border-line p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Certification name"><input className="input" value={entry.name} onChange={(e) => setEntry('certifications', i, 'name', e.target.value)} /></Field>
              <Field label="Issuer"><input className="input" value={entry.issuer} onChange={(e) => setEntry('certifications', i, 'issuer', e.target.value)} /></Field>
              <Field label="Year"><input className="input metric" type="number" value={entry.year} onChange={(e) => setEntry('certifications', i, 'year', e.target.value)} /></Field>
              <Field label="Link"><input className="input" value={entry.link} placeholder="https://…" onChange={(e) => setEntry('certifications', i, 'link', e.target.value)} /></Field>
            </div>
            <div className="mt-3 flex justify-end"><RemoveButton label="Remove certification" onClick={() => removeEntry('certifications', i)} /></div>
          </div>
        ))}
        <AddButton onClick={() => addEntry('certifications', { name: '', issuer: '', year: '', link: '' })}>
          Add certification
        </AddButton>
      </Section>

      <Section title="Job preferences" description="Preferences count for 10% of every explainable match score.">
        <div>
          <p className="label">Job types</p>
          <div className="flex flex-wrap gap-2">
            {JOB_TYPES.map((type) => (
              <button key={type} type="button" onClick={() => togglePreference('jobTypes', type)}
                aria-pressed={form.preferences.jobTypes.includes(type)}
                className={`rounded-pill px-3.5 py-1.5 text-sm font-semibold capitalize transition duration-state ease-out ${
                  form.preferences.jobTypes.includes(type)
                    ? 'bg-primary text-white' : 'border border-line bg-card text-muted hover:text-ink'}`}>
                {type.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="label">Work modes</p>
          <div className="flex flex-wrap gap-2">
            {WORK_MODES.map((mode) => (
              <button key={mode} type="button" onClick={() => togglePreference('workModes', mode)}
                aria-pressed={form.preferences.workModes.includes(mode)}
                className={`rounded-pill px-3.5 py-1.5 text-sm font-semibold capitalize transition duration-state ease-out ${
                  form.preferences.workModes.includes(mode)
                    ? 'bg-primary text-white' : 'border border-line bg-card text-muted hover:text-ink'}`}>
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Preferred locations (comma separated)">
            <input className="input" value={locationsText} placeholder="bahawalpur, lahore, remote"
              onChange={(e) => setLocationsText(e.target.value)} />
          </Field>
          <Field label="Preferred industries (comma separated)">
            <input className="input" value={industriesText} placeholder="software, fintech"
              onChange={(e) => setIndustriesText(e.target.value)} />
          </Field>
        </div>
      </Section>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary">
          <Save size={16} className="mr-1.5" /> {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </form>
  );
}
