const normalizeSkills = require('../utils/normalizeSkills');

// Transparent weighted matching — deterministic, no AI, every point explained.
// Weights are configurable here in one place; they must sum to 100.
const MATCH_WEIGHTS = Object.freeze({
  skills: 60,
  education: 15,
  experience: 15,
  preferences: 10,
});

// Within the 60 skill points, required skills matter more than preferred.
const SKILL_SPLIT = Object.freeze({ required: 45, preferred: 15 });

const EDUCATION_RANKS = Object.freeze({
  none: 0, matric: 1, intermediate: 2, diploma: 3, bachelor: 4, master: 5, phd: 6,
});
const EDUCATION_LABELS = Object.freeze({
  none: 'No specific education', matric: 'Matric', intermediate: 'Intermediate',
  diploma: 'Diploma', bachelor: "Bachelor's degree", master: "Master's degree", phd: 'PhD',
});

// Years of experience each level expects.
const EXPERIENCE_YEARS = Object.freeze({ entry: 0, junior: 1, mid: 3, senior: 5 });

function round1(value) {
  return Math.round(value * 10) / 10;
}

function degreeRank(degreeText) {
  const text = String(degreeText || '').toLowerCase();
  if (!text) return 0;
  if (/(phd|ph\.d|doctorate|doctoral)/.test(text)) return EDUCATION_RANKS.phd;
  if (/(master|mphil|m\.phil|\bms\b|\bma\b|\bmba\b|\bmsc\b|m\.sc)/.test(text)) return EDUCATION_RANKS.master;
  if (/(bachelor|\bbs\b|\bba\b|\bbe\b|\bbba\b|\bbsc\b|b\.sc|b\.e|undergraduate)/.test(text)) return EDUCATION_RANKS.bachelor;
  if (/(diploma|associate|dae)/.test(text)) return EDUCATION_RANKS.diploma;
  if (/(intermediate|fsc|f\.sc|\bfa\b|a-level|a level|hssc)/.test(text)) return EDUCATION_RANKS.intermediate;
  if (/(matric|ssc|o-level|o level)/.test(text)) return EDUCATION_RANKS.matric;
  // An unrecognised degree entry still counts as some education.
  return EDUCATION_RANKS.intermediate;
}

function profileEducationRank(profile) {
  const entries = Array.isArray(profile.education) ? profile.education : [];
  return entries.reduce((best, entry) => Math.max(best, degreeRank(entry && entry.degree)), 0);
}

// Estimated years from dated experience entries; an entry without dates
// counts as one year so undated internships still register.
function profileExperienceYears(profile, now = new Date()) {
  const entries = Array.isArray(profile.experience) ? profile.experience : [];
  let years = 0;
  for (const entry of entries) {
    if (!entry) continue;
    const start = entry.startDate ? new Date(entry.startDate) : null;
    const end = entry.current ? now : (entry.endDate ? new Date(entry.endDate) : null);
    if (start && end && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end > start) {
      years += (end - start) / (365.25 * 24 * 60 * 60 * 1000);
    } else {
      years += 1;
    }
  }
  return Math.round(years * 10) / 10;
}

function scoreSkills(profile, job) {
  const have = new Set(normalizeSkills(profile.skills || []));
  const required = normalizeSkills(job.requiredSkills || []);
  const preferred = normalizeSkills(job.preferredSkills || []);
  const matchedRequired = required.filter((s) => have.has(s));
  const missingRequired = required.filter((s) => !have.has(s));
  const matchedPreferred = preferred.filter((s) => have.has(s));
  const missingPreferred = preferred.filter((s) => !have.has(s));

  // A category the job does not list earns its full share: nothing is missing.
  const requiredEarned = required.length === 0
    ? SKILL_SPLIT.required
    : (matchedRequired.length / required.length) * SKILL_SPLIT.required;
  const preferredEarned = preferred.length === 0
    ? SKILL_SPLIT.preferred
    : (matchedPreferred.length / preferred.length) * SKILL_SPLIT.preferred;

  const parts = [];
  if (required.length) parts.push(`${matchedRequired.length} of ${required.length} required skills matched`);
  if (preferred.length) parts.push(`${matchedPreferred.length} of ${preferred.length} preferred skills matched`);
  if (!parts.length) parts.push('This job lists no specific skills');

  return {
    earned: round1(requiredEarned + preferredEarned),
    max: MATCH_WEIGHTS.skills,
    matchedSkills: [...matchedRequired, ...matchedPreferred],
    missingSkills: [...missingRequired, ...missingPreferred],
    matchedRequired,
    missingRequired,
    matchedPreferred,
    missingPreferred,
    explanation: `${parts.join('; ')}. Required skills carry ${SKILL_SPLIT.required} of the ${MATCH_WEIGHTS.skills} skill points, preferred skills ${SKILL_SPLIT.preferred}.`,
  };
}

function scoreEducation(profile, job) {
  const requiredRank = EDUCATION_RANKS[job.educationLevel] ?? 0;
  const haveRank = profileEducationRank(profile);
  let earned;
  let explanation;
  if (requiredRank === 0) {
    earned = MATCH_WEIGHTS.education;
    explanation = 'This job asks for no specific education level, so full education points are given.';
  } else if (haveRank >= requiredRank) {
    earned = MATCH_WEIGHTS.education;
    explanation = `Your education meets the ${EDUCATION_LABELS[job.educationLevel]} requirement.`;
  } else if (haveRank === requiredRank - 1) {
    earned = 10;
    explanation = `Your education is one level below the ${EDUCATION_LABELS[job.educationLevel]} requirement, so partial points are given.`;
  } else if (haveRank > 0 && haveRank === requiredRank - 2) {
    earned = 5;
    explanation = `Your education is two levels below the ${EDUCATION_LABELS[job.educationLevel]} requirement, so partial points are given.`;
  } else {
    earned = 0;
    explanation = haveRank === 0
      ? `Add your education to your profile; this job asks for ${EDUCATION_LABELS[job.educationLevel]}.`
      : `Your education is below the ${EDUCATION_LABELS[job.educationLevel]} requirement for this job.`;
  }
  return { earned, max: MATCH_WEIGHTS.education, explanation };
}

function scoreExperience(profile, job, now) {
  const requiredYears = EXPERIENCE_YEARS[job.experienceLevel] ?? 0;
  const years = profileExperienceYears(profile, now);
  if (requiredYears === 0) {
    return {
      earned: MATCH_WEIGHTS.experience, max: MATCH_WEIGHTS.experience,
      explanation: 'This is an entry-level role, so full experience points are given.',
    };
  }
  const ratio = Math.min(years / requiredYears, 1);
  return {
    earned: round1(ratio * MATCH_WEIGHTS.experience),
    max: MATCH_WEIGHTS.experience,
    explanation: `This ${job.experienceLevel} role expects about ${requiredYears} year${requiredYears === 1 ? '' : 's'} of experience; your profile shows about ${years}.`,
  };
}

function normalizeWorkMode(mode) {
  const value = String(mode || '').toLowerCase().trim();
  return value === 'on-site' ? 'onsite' : value;
}

function scorePreferences(profile, job) {
  const prefs = profile.preferences || {};
  const company = job.company && typeof job.company === 'object' ? job.company : {};
  const groups = [
    {
      label: 'job type',
      wanted: (prefs.jobTypes || []).map((v) => String(v).toLowerCase()),
      actual: String(job.jobType || '').toLowerCase(),
    },
    {
      label: 'work mode',
      wanted: (prefs.workModes || []).map(normalizeWorkMode),
      actual: normalizeWorkMode(job.workMode),
    },
    {
      label: 'location',
      wanted: (prefs.locations || []).map((v) => String(v).toLowerCase().trim()).filter(Boolean),
      actual: String(job.location || '').toLowerCase().trim(),
      // A remote job can be done from any preferred location.
      forceMatch: normalizeWorkMode(job.workMode) === 'remote',
    },
    {
      label: 'industry',
      wanted: (prefs.industries || []).map((v) => String(v).toLowerCase().trim()).filter(Boolean),
      actual: String(company.industry || job.industry || '').toLowerCase().trim(),
    },
  ];
  const perGroup = MATCH_WEIGHTS.preferences / groups.length;
  let earned = 0;
  const notes = [];
  for (const group of groups) {
    if (!group.wanted.length) {
      // No stated preference: neutral half points, neither rewarded nor punished.
      earned += perGroup / 2;
      notes.push(`no ${group.label} preference set`);
    } else if (group.forceMatch || group.wanted.some(
      (w) => group.actual && (group.actual.includes(w) || w.includes(group.actual)))) {
      earned += perGroup;
      notes.push(`${group.label} matches your preference`);
    } else {
      notes.push(`${group.label} differs from your preference`);
    }
  }
  return {
    earned: round1(earned),
    max: MATCH_WEIGHTS.preferences,
    explanation: `Preferences are split equally across job type, work mode, location and industry: ${notes.join('; ')}.`,
  };
}

// profile: plain student profile object; job: plain job object (company may
// be populated for the industry preference). Returns total 0-100 plus a
// per-factor breakdown whose earned points sum to the total.
function computeMatch(profile = {}, job = {}, now = new Date()) {
  const breakdown = {
    skills: scoreSkills(profile, job),
    education: scoreEducation(profile, job),
    experience: scoreExperience(profile, job, now),
    preferences: scorePreferences(profile, job),
  };
  const total = round1(
    breakdown.skills.earned + breakdown.education.earned
    + breakdown.experience.earned + breakdown.preferences.earned,
  );
  return { total, max: 100, weights: { ...MATCH_WEIGHTS }, breakdown };
}

module.exports = {
  computeMatch,
  MATCH_WEIGHTS,
  SKILL_SPLIT,
  EDUCATION_RANKS,
  EXPERIENCE_YEARS,
  profileExperienceYears,
  profileEducationRank,
};
