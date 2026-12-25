const ApiError = require('../utils/apiError');
const normalizeSkills = require('../utils/normalizeSkills');

const JOB_TYPES = ['full-time', 'part-time', 'internship', 'contract'];
const WORK_MODES = ['onsite', 'remote', 'hybrid'];
const EXPERIENCE_LEVELS = ['entry', 'junior', 'mid', 'senior'];
const EDUCATION_LEVELS = ['none', 'matric', 'intermediate', 'diploma', 'bachelor', 'master', 'phd'];
const SORTS = ['newest', 'deadline', 'salary', 'match'];

function fail(message) { throw new ApiError(400, message); }

function cleanString(value, field, max, { required = false, min = 0 } = {}) {
  if (value === undefined || value === null) {
    if (required) fail(`${field} is required`);
    return undefined;
  }
  if (typeof value !== 'string') fail(`${field} must be text`);
  const clean = value.trim();
  if (required && !clean) fail(`${field} is required`);
  if (clean && clean.length < min) fail(`${field} must be at least ${min} characters`);
  if (clean.length > max) fail(`${field} must be at most ${max} characters`);
  return clean;
}

function cleanEnum(value, field, allowed) {
  if (value === undefined || value === null || value === '') return undefined;
  const clean = String(value).trim().toLowerCase();
  if (!allowed.includes(clean)) fail(`${field} must be one of: ${allowed.join(', ')}`);
  return clean;
}

function rejectUnknownFields(body, allowed) {
  const unknown = Object.keys(body || {}).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(`Unexpected field(s): ${unknown.join(', ')}`);
}

function cleanSkillList(value, field) {
  if (!Array.isArray(value)) fail(`${field} must be a list`);
  if (value.length > 30) fail(`${field} can have at most 30 entries`);
  for (const skill of value) {
    if (typeof skill !== 'string' || skill.trim().length > 60) {
      fail('Each skill must be text of at most 60 characters');
    }
  }
  return normalizeSkills(value);
}

function cleanResponsibilities(value) {
  if (!Array.isArray(value)) fail('Responsibilities must be a list');
  if (value.length > 20) fail('Responsibilities can have at most 20 entries');
  return value.map((item) => {
    if (typeof item !== 'string') fail('Responsibilities entries must be text');
    const clean = item.trim();
    if (clean.length > 300) fail('Each responsibility must be at most 300 characters');
    return clean;
  }).filter(Boolean);
}

function cleanSalary(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('Salary must be an object');
  rejectUnknownFields(value, ['min', 'max', 'currency']);
  const salary = {};
  for (const key of ['min', 'max']) {
    if (value[key] !== undefined && value[key] !== null && value[key] !== '') {
      const amount = Number(value[key]);
      if (!Number.isFinite(amount) || amount < 0) fail(`Salary ${key} must be a non-negative number`);
      if (amount > 100000000) fail(`Salary ${key} is too large`);
      salary[key] = amount;
    }
  }
  if (salary.min !== undefined && salary.max !== undefined && salary.min > salary.max) {
    fail('Salary minimum cannot be greater than the maximum');
  }
  if (value.currency !== undefined) {
    const currency = cleanString(value.currency, 'Salary currency', 10).toUpperCase();
    if (currency && !/^[A-Z]{3}$/.test(currency)) fail('Salary currency must be a 3-letter code such as PKR');
    salary.currency = currency || 'PKR';
  }
  return salary;
}

function cleanDeadline(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) fail('Deadline must be a valid date');
  if (date.getTime() <= Date.now()) fail('Deadline must be a future date');
  return date;
}

const JOB_FIELDS = [
  'title', 'description', 'responsibilities', 'requiredSkills', 'preferredSkills',
  'location', 'jobType', 'workMode', 'experienceLevel', 'educationLevel',
  'salary', 'deadline',
];

// company/createdBy/status/publishedAt are set by the server from the
// session and lifecycle actions — sending them is rejected as unknown.
function validateJob(body = {}, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Job data is invalid');
  rejectUnknownFields(body, JOB_FIELDS);
  const data = {};
  if (!partial || body.title !== undefined) {
    data.title = cleanString(body.title, 'Job title', 150, { required: true, min: 3 });
  }
  if (!partial || body.description !== undefined) {
    data.description = cleanString(body.description, 'Description', 8000, { required: true, min: 20 });
  }
  if (body.responsibilities !== undefined) data.responsibilities = cleanResponsibilities(body.responsibilities);
  if (body.requiredSkills !== undefined) data.requiredSkills = cleanSkillList(body.requiredSkills, 'Required skills');
  if (body.preferredSkills !== undefined) data.preferredSkills = cleanSkillList(body.preferredSkills, 'Preferred skills');
  if (body.location !== undefined) data.location = cleanString(body.location, 'Location', 120);
  if (body.jobType !== undefined) data.jobType = cleanEnum(body.jobType, 'Job type', JOB_TYPES);
  if (body.workMode !== undefined) data.workMode = cleanEnum(body.workMode, 'Work mode', WORK_MODES);
  if (body.experienceLevel !== undefined) {
    data.experienceLevel = cleanEnum(body.experienceLevel, 'Experience level', EXPERIENCE_LEVELS);
  }
  if (body.educationLevel !== undefined) {
    data.educationLevel = cleanEnum(body.educationLevel, 'Education level', EDUCATION_LEVELS);
  }
  if (body.salary !== undefined) data.salary = cleanSalary(body.salary);
  if (body.deadline !== undefined) data.deadline = cleanDeadline(body.deadline);
  // A skill cannot be both required and preferred.
  if (data.requiredSkills && data.preferredSkills) {
    data.preferredSkills = data.preferredSkills.filter((s) => !data.requiredSkills.includes(s));
  }
  return data;
}

function validateJobQuery(query = {}) {
  const clean = {};
  if (query.q !== undefined) clean.q = cleanString(String(query.q), 'Search', 120).toLowerCase();
  if (query.location !== undefined) clean.location = cleanString(String(query.location), 'Location', 120).toLowerCase();
  if (query.skill !== undefined) clean.skill = cleanString(String(query.skill), 'Skill', 60).toLowerCase();
  if (query.jobType !== undefined) clean.jobType = cleanEnum(query.jobType, 'Job type', JOB_TYPES);
  if (query.workMode !== undefined) clean.workMode = cleanEnum(query.workMode, 'Work mode', WORK_MODES);
  if (query.experienceLevel !== undefined) {
    clean.experienceLevel = cleanEnum(query.experienceLevel, 'Experience level', EXPERIENCE_LEVELS);
  }
  clean.sort = query.sort === undefined ? 'newest' : cleanEnum(query.sort, 'Sort', SORTS);
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 12 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1) fail('Page must be a positive number');
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) fail('Limit must be between 1 and 50');
  clean.page = page;
  clean.limit = limit;
  return clean;
}

module.exports = {
  validateJob, validateJobQuery,
  JOB_TYPES, WORK_MODES, EXPERIENCE_LEVELS, EDUCATION_LEVELS, SORTS,
};
