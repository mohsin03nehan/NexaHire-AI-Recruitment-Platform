const ApiError = require('../utils/apiError');
const normalizeSkills = require('../utils/normalizeSkills');

const JOB_TYPES = ['full-time', 'part-time', 'internship', 'contract', 'freelance'];
const WORK_MODES = ['remote', 'hybrid', 'on-site'];

function fail(message) { throw new ApiError(400, message); }

function cleanString(value, field, max, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) fail(`${field} is required`);
    return undefined;
  }
  if (typeof value !== 'string') fail(`${field} must be text`);
  const clean = value.trim();
  if (required && !clean) fail(`${field} is required`);
  if (clean.length > max) fail(`${field} must be at most ${max} characters`);
  return clean;
}

function cleanUrl(value, field) {
  const clean = cleanString(value, field, 500);
  if (clean === undefined || clean === '') return clean;
  let parsed;
  try { parsed = new URL(clean); } catch { fail(`${field} must be a valid URL`); }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    fail(`${field} must start with http:// or https://`);
  }
  return clean;
}

function cleanYear(value, field) {
  if (value === undefined || value === null || value === '') return undefined;
  const year = Number(value);
  const maxYear = new Date().getFullYear() + 10;
  if (!Number.isInteger(year) || year < 1950 || year > maxYear) {
    fail(`${field} must be a year between 1950 and ${maxYear}`);
  }
  return year;
}

function cleanDate(value, field) {
  if (value === undefined || value === null || value === '') return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) fail(`${field} must be a valid date`);
  return date;
}

function cleanArray(value, field, max) {
  if (!Array.isArray(value)) fail(`${field} must be a list`);
  if (value.length > max) fail(`${field} can have at most ${max} entries`);
  return value;
}

function cleanStringList(value, field, maxItems, maxLength) {
  const items = cleanArray(value, field, maxItems).map((item) => {
    if (typeof item !== 'string') fail(`${field} entries must be text`);
    return item.trim().toLowerCase();
  }).filter(Boolean);
  for (const item of items) {
    if (item.length > maxLength) fail(`${field} entries must be at most ${maxLength} characters`);
  }
  return [...new Set(items)];
}

function rejectUnknownFields(body, allowed) {
  const unknown = Object.keys(body || {}).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(`Unexpected field(s): ${unknown.join(', ')}`);
}

const PROFILE_FIELDS = [
  'headline', 'bio', 'phone', 'location', 'education', 'skills',
  'experience', 'projects', 'certifications', 'preferences',
];

function validateEducation(value) {
  return cleanArray(value, 'Education', 10).map((entry, i) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) fail(`Education entry ${i + 1} is invalid`);
    rejectUnknownFields(entry, ['degree', 'institution', 'field', 'startYear', 'endYear', 'grade']);
    const clean = {
      degree: cleanString(entry.degree, 'Degree', 150, { required: true }),
      institution: cleanString(entry.institution, 'Institution', 200, { required: true }),
      field: cleanString(entry.field, 'Field of study', 150),
      startYear: cleanYear(entry.startYear, 'Education start year'),
      endYear: cleanYear(entry.endYear, 'Education end year'),
      grade: cleanString(entry.grade, 'Grade', 50),
    };
    if (clean.startYear && clean.endYear && clean.endYear < clean.startYear) {
      fail('Education end year cannot be before the start year');
    }
    return clean;
  });
}

function validateExperience(value) {
  return cleanArray(value, 'Experience', 10).map((entry, i) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) fail(`Experience entry ${i + 1} is invalid`);
    rejectUnknownFields(entry, ['title', 'company', 'location', 'startDate', 'endDate', 'current', 'description']);
    const current = entry.current === true;
    const clean = {
      title: cleanString(entry.title, 'Job title', 150, { required: true }),
      company: cleanString(entry.company, 'Company', 200, { required: true }),
      location: cleanString(entry.location, 'Experience location', 120),
      startDate: cleanDate(entry.startDate, 'Experience start date'),
      endDate: current ? undefined : cleanDate(entry.endDate, 'Experience end date'),
      current,
      description: cleanString(entry.description, 'Experience description', 2000),
    };
    if (clean.startDate && clean.endDate && clean.endDate < clean.startDate) {
      fail('Experience end date cannot be before the start date');
    }
    return clean;
  });
}

function validateProjects(value) {
  return cleanArray(value, 'Projects', 10).map((entry, i) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) fail(`Project entry ${i + 1} is invalid`);
    rejectUnknownFields(entry, ['title', 'description', 'technologies', 'link']);
    return {
      title: cleanString(entry.title, 'Project title', 200, { required: true }),
      description: cleanString(entry.description, 'Project description', 2000),
      technologies: entry.technologies === undefined
        ? [] : normalizeSkills(cleanStringList(entry.technologies, 'Project technologies', 30, 60)),
      link: cleanUrl(entry.link, 'Project link'),
    };
  });
}

function validateCertifications(value) {
  return cleanArray(value, 'Certifications', 10).map((entry, i) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) fail(`Certification entry ${i + 1} is invalid`);
    rejectUnknownFields(entry, ['name', 'issuer', 'year', 'link']);
    return {
      name: cleanString(entry.name, 'Certification name', 200, { required: true }),
      issuer: cleanString(entry.issuer, 'Certification issuer', 200),
      year: cleanYear(entry.year, 'Certification year'),
      link: cleanUrl(entry.link, 'Certification link'),
    };
  });
}

function validatePreferences(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('Preferences must be an object');
  rejectUnknownFields(value, ['jobTypes', 'locations', 'workModes', 'industries']);
  const prefs = {};
  if (value.jobTypes !== undefined) {
    prefs.jobTypes = cleanStringList(value.jobTypes, 'Preferred job types', 10, 40);
    const invalid = prefs.jobTypes.filter((t) => !JOB_TYPES.includes(t));
    if (invalid.length) fail(`Job types must be one of: ${JOB_TYPES.join(', ')}`);
  }
  if (value.workModes !== undefined) {
    prefs.workModes = cleanStringList(value.workModes, 'Preferred work modes', 10, 40);
    const invalid = prefs.workModes.filter((t) => !WORK_MODES.includes(t));
    if (invalid.length) fail(`Work modes must be one of: ${WORK_MODES.join(', ')}`);
  }
  if (value.locations !== undefined) {
    prefs.locations = cleanStringList(value.locations, 'Preferred locations', 10, 100);
  }
  if (value.industries !== undefined) {
    prefs.industries = cleanStringList(value.industries, 'Preferred industries', 10, 100);
  }
  return prefs;
}

// Partial update: only fields present in the body are returned, so callers
// can merge safely. Protected fields (user, profileCompletion, savedJobs)
// are rejected as unknown — no mass assignment.
function validateProfileUpdate(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Profile data is invalid');
  rejectUnknownFields(body, PROFILE_FIELDS);
  const update = {};
  if (body.headline !== undefined) update.headline = cleanString(body.headline, 'Headline', 150);
  if (body.bio !== undefined) update.bio = cleanString(body.bio, 'Bio', 2000);
  if (body.phone !== undefined) {
    update.phone = cleanString(body.phone, 'Phone', 30);
    if (update.phone && !/^[+()\-.\s\d]{7,30}$/.test(update.phone)) fail('Enter a valid phone number');
  }
  if (body.location !== undefined) update.location = cleanString(body.location, 'Location', 120);
  if (body.education !== undefined) update.education = validateEducation(body.education);
  if (body.skills !== undefined) {
    const skills = cleanArray(body.skills, 'Skills', 50);
    for (const skill of skills) {
      if (typeof skill !== 'string' || skill.trim().length > 60) {
        fail('Each skill must be text of at most 60 characters');
      }
    }
    update.skills = normalizeSkills(skills);
  }
  if (body.experience !== undefined) update.experience = validateExperience(body.experience);
  if (body.projects !== undefined) update.projects = validateProjects(body.projects);
  if (body.certifications !== undefined) update.certifications = validateCertifications(body.certifications);
  if (body.preferences !== undefined) update.preferences = validatePreferences(body.preferences);
  return update;
}

const COMPANY_FIELDS = ['name', 'description', 'industry', 'website', 'location', 'logo'];

function validateCompany(body = {}, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Company data is invalid');
  rejectUnknownFields(body, COMPANY_FIELDS);
  const data = {};
  if (!partial || body.name !== undefined) {
    data.name = cleanString(body.name, 'Company name', 150, { required: true });
    if (data.name.length < 2) fail('Company name must be at least 2 characters');
  }
  if (body.description !== undefined) data.description = cleanString(body.description, 'Description', 3000);
  if (body.industry !== undefined) data.industry = cleanString(body.industry, 'Industry', 100);
  if (body.website !== undefined) data.website = cleanUrl(body.website, 'Website');
  if (body.location !== undefined) data.location = cleanString(body.location, 'Location', 120);
  if (body.logo !== undefined) data.logo = cleanUrl(body.logo, 'Logo URL');
  return data;
}

function validateRejectReason(body = {}) {
  const reason = cleanString(body.reason, 'Rejection reason', 500, { required: true });
  if (reason.length < 5) fail('Give a rejection reason of at least 5 characters');
  return reason;
}

module.exports = {
  validateProfileUpdate, validateCompany, validateRejectReason, JOB_TYPES, WORK_MODES,
};
