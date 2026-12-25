export const JOB_TYPE_LABELS = {
  'full-time': 'Full-time', 'part-time': 'Part-time', internship: 'Internship', contract: 'Contract',
};
export const WORK_MODE_LABELS = { onsite: 'On-site', remote: 'Remote', hybrid: 'Hybrid' };
export const EXPERIENCE_LABELS = {
  entry: 'Entry level', junior: 'Junior', mid: 'Mid level', senior: 'Senior',
};
export const EDUCATION_LABELS = {
  none: 'No specific education', matric: 'Matric', intermediate: 'Intermediate',
  diploma: 'Diploma', bachelor: "Bachelor's degree", master: "Master's degree", phd: 'PhD',
};

export function formatSalary(salary) {
  if (!salary || (salary.min == null && salary.max == null)) return 'Salary not disclosed';
  const amount = (value) => Number(value).toLocaleString('en-PK');
  const currency = salary.currency || 'PKR';
  if (salary.min != null && salary.max != null) return `${currency} ${amount(salary.min)} – ${amount(salary.max)}`;
  if (salary.min != null) return `${currency} ${amount(salary.min)}+`;
  return `Up to ${currency} ${amount(salary.max)}`;
}

export function formatDate(value) {
  if (!value) return 'No deadline';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

// Match score badge: emerald for strong matches, amber while skills are
// missing, muted for weak matches. Score is always shown with its label.
export function MatchBadge({ match, large = false }) {
  if (!match) return null;
  const score = Math.round(match.total);
  const tone = score >= 70
    ? 'bg-verified-bg text-verified-text'
    : score >= 40
      ? 'bg-pending-bg text-pending-text'
      : 'bg-canvas text-muted';
  return (
    <span className={`metric inline-flex shrink-0 items-center gap-1 rounded-pill font-semibold ${tone} ${large ? 'px-3.5 py-1.5 text-base' : 'px-2.5 py-0.5 text-xs'}`}>
      {score}% match
    </span>
  );
}

export function SkillChips({ matched = [], missing = [], limit = 8 }) {
  const chips = [
    ...matched.map((skill) => ({ skill, kind: 'matched' })),
    ...missing.map((skill) => ({ skill, kind: 'missing' })),
  ].slice(0, limit);
  if (!chips.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Skills">
      {chips.map(({ skill, kind }) => (
        <li
          key={`${kind}-${skill}`}
          className={`rounded-pill px-2.5 py-0.5 text-xs font-medium ${
            kind === 'matched' ? 'bg-verified-bg text-verified-text' : 'bg-pending-bg text-pending-text'
          }`}
          title={kind === 'matched' ? 'You have this skill' : 'Missing from your profile'}
        >
          {skill}
        </li>
      ))}
    </ul>
  );
}
