const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const bcrypt = require('bcryptjs');

// Test-only secret; never a real credential.
process.env.JWT_SECRET = 'phase4-test-secret';
process.env.NODE_ENV = 'test';
delete process.env.MONGODB_URI;

// ---- In-memory model stubs (no Atlas/network) ----
let seq = 0;
const nextId = () => String(++seq).padStart(24, '0');
function doc(fields) {
  return {
    _id: nextId(), createdAt: new Date(), updatedAt: new Date(), ...fields,
    async save() { this.updatedAt = new Date(); return this; },
  };
}
function query(result) {
  const q = {
    select: () => q, populate: () => q, sort: () => q, limit: () => q,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return q;
}

const User = require('../src/models/User');
const users = new Map();
User.findOne = ({ email }) => query(users.get(email) || null);
User.findById = (id) => query([...users.values()].find((u) => String(u._id) === String(id)) || null);
User.find = ({ role } = {}) => query([...users.values()].filter((u) => !role || u.role === role));
User.create = async (fields) => {
  if (users.has(fields.email)) { const e = new Error('duplicate'); e.code = 11000; throw e; }
  const user = doc({ isActive: true, ...fields });
  users.set(fields.email, user);
  return user;
};

const StudentProfile = require('../src/models/StudentProfile');
const profiles = new Map();
StudentProfile.findOne = ({ user }) => query(profiles.get(String(user)) || null);
StudentProfile.create = async (fields) => {
  if (profiles.has(String(fields.user))) { const e = new Error('duplicate'); e.code = 11000; throw e; }
  const profile = doc({
    headline: '', bio: '', phone: '', location: '', education: [], skills: [],
    experience: [], projects: [], certifications: [],
    preferences: { jobTypes: [], locations: [], workModes: [], industries: [] },
    savedJobs: [], profileCompletion: 0, ...fields,
  });
  profiles.set(String(fields.user), profile);
  return profile;
};

const Company = require('../src/models/Company');
const companies = [];
Company.findOne = ({ owner }) => query(companies.find((c) => String(c.owner) === String(owner)) || null);
Company.findById = (id) => query(companies.find((c) => String(c._id) === String(id)) || null);
Company.find = (filter = {}) => query(companies.filter(
  (c) => !filter.verificationStatus || c.verificationStatus === filter.verificationStatus));
Company.create = async (fields) => {
  if (companies.some((c) => String(c.owner) === String(fields.owner))) {
    const e = new Error('duplicate'); e.code = 11000; throw e;
  }
  const company = doc({ description: '', industry: '', website: '', location: '', logo: '', ...fields });
  companies.push(company);
  return company;
};

const Job = require('../src/models/Job');
const jobs = [];
function withPopulatedCompany(job) {
  const company = companies.find((c) => String(c._id) === String(job.company));
  return { ...job, company: company || job.company, save: job.save };
}
Job.find = (filter = {}) => {
  let result = jobs.filter((job) => Object.entries(filter).every(
    ([key, value]) => String(job[key]) === String(value)));
  const q = {
    populate: () => { result = result.map(withPopulatedCompany); return q; },
    sort: () => q,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return q;
};
Job.findById = (id) => query(jobs.find((j) => String(j._id) === String(id)) || null);
Job.create = async (fields) => {
  const job = doc({
    responsibilities: [], requiredSkills: [], preferredSkills: [], location: '',
    jobType: 'full-time', workMode: 'onsite', experienceLevel: 'entry',
    educationLevel: 'none', salary: { currency: 'PKR' }, status: 'draft', ...fields,
  });
  jobs.push(job);
  return job;
};
Job.deleteOne = async ({ _id }) => {
  const index = jobs.findIndex((j) => String(j._id) === String(_id));
  if (index >= 0) jobs.splice(index, 1);
  return { deletedCount: index >= 0 ? 1 : 0 };
};

const Notification = require('../src/models/Notification');
const notifications = [];
Notification.create = async (fields) => {
  const n = doc({ isRead: false, ...fields });
  notifications.push(n);
  return n;
};
Notification.find = ({ user }) => query(notifications.filter((n) => String(n.user) === String(user)));
Notification.findOne = ({ _id, user }) => query(
  notifications.find((n) => String(n._id) === String(_id) && String(n.user) === String(user)) || null);

const AuditLog = require('../src/models/AuditLog');
const auditLogs = [];
AuditLog.create = async (fields) => {
  const log = doc(fields);
  auditLogs.push(log);
  return log;
};

const app = require('../src/app');
const {
  computeMatch, MATCH_WEIGHTS,
} = require('../src/services/jobMatchingService');

function cookieFrom(res) {
  return (res.headers['set-cookie'] || []).find((c) => c.startsWith('nexahire_token='));
}
async function register(email, role, name) {
  const res = await request(app).post('/api/auth/register')
    .send({ name, email, password: 'password123', role });
  assert.strictEqual(res.status, 201, JSON.stringify(res.body));
  return { cookie: cookieFrom(res), user: res.body.user };
}

const future = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
let student; let pendingRecruiter; let verifiedRecruiter; let admin;
let frontendJobId; let backendJobId; let draftJobId;

test('setup: users, companies (one pending, one verified) and student profile', async () => {
  student = await register('student4@test.com', 'student', 'Phase Four Student');
  pendingRecruiter = await register('pending4@test.com', 'recruiter', 'Pending Recruiter');
  verifiedRecruiter = await register('verified4@test.com', 'recruiter', 'Verified Recruiter');
  const adminUser = await User.create({
    name: 'Platform Admin', email: 'admin4@test.com', role: 'admin',
    passwordHash: await bcrypt.hash('password123', 4),
  });
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'admin4@test.com', password: 'password123' });
  admin = { cookie: cookieFrom(login), user: { id: String(adminUser._id) } };

  await request(app).post('/api/recruiter/company').set('Cookie', pendingRecruiter.cookie)
    .send({ name: 'Pending Co', industry: 'software', location: 'Lahore' }).expect(201);
  const created = await request(app).post('/api/recruiter/company')
    .set('Cookie', verifiedRecruiter.cookie)
    .send({ name: 'Verified Co', industry: 'software', location: 'Bahawalpur' }).expect(201);
  await request(app).patch(`/api/admin/companies/${created.body.company.id}/verify`)
    .set('Cookie', admin.cookie).expect(200);

  const twoYearsAgo = new Date(Date.now() - 2 * 365.25 * 24 * 60 * 60 * 1000).toISOString();
  await request(app).put('/api/student/profile').set('Cookie', student.cookie).send({
    headline: 'Frontend developer', location: 'Bahawalpur',
    education: [{ degree: 'BS Software Engineering', institution: 'IUB' }],
    skills: ['React', 'JavaScript', 'CSS'],
    experience: [{ title: 'Frontend Intern', company: 'Techova', startDate: twoYearsAgo, current: true }],
    preferences: {
      jobTypes: ['full-time'], locations: ['bahawalpur'], workModes: ['remote'], industries: ['software'],
    },
  }).expect(200);
});

test('matching: weights sum to 100, perfect match scores 100, breakdown sums to total', () => {
  assert.strictEqual(Object.values(MATCH_WEIGHTS).reduce((a, b) => a + b, 0), 100);
  const profile = {
    skills: ['react', 'javascript', 'typescript'],
    education: [{ degree: 'BS Software Engineering' }],
    experience: [{ startDate: new Date(Date.now() - 3 * 365.25 * 86400000), current: true }],
    preferences: {
      jobTypes: ['full-time'], workModes: ['remote'], locations: ['bahawalpur'], industries: ['software'],
    },
  };
  const job = {
    requiredSkills: ['react', 'javascript'], preferredSkills: ['typescript'],
    educationLevel: 'bachelor', experienceLevel: 'mid', jobType: 'full-time',
    workMode: 'remote', location: 'Bahawalpur', company: { industry: 'software' },
  };
  const match = computeMatch(profile, job);
  assert.strictEqual(match.total, 100);
  const sum = Object.values(match.breakdown).reduce((s, f) => s + f.earned, 0);
  assert.ok(Math.abs(sum - match.total) < 0.11, `breakdown ${sum} vs total ${match.total}`);
  assert.deepStrictEqual(match.breakdown.skills.missingSkills, []);
});

test('matching: no skills scores low and missing skills are listed', () => {
  const match = computeMatch(
    { skills: [], education: [], experience: [], preferences: {} },
    {
      requiredSkills: ['react', 'node.js'], preferredSkills: ['typescript'],
      educationLevel: 'master', experienceLevel: 'senior', jobType: 'contract',
      workMode: 'onsite', location: 'Karachi', company: { industry: 'fintech' },
    },
  );
  assert.strictEqual(match.breakdown.skills.earned, 0);
  assert.deepStrictEqual(
    match.breakdown.skills.missingSkills, ['react', 'node.js', 'typescript']);
  assert.ok(match.total < 20, `expected low total, got ${match.total}`);
  for (const factor of Object.values(match.breakdown)) {
    assert.ok(factor.explanation.length > 10, 'every factor explains itself');
  }
});

test('pending company can draft but publish is blocked with 403', async () => {
  const created = await request(app).post('/api/recruiter/jobs')
    .set('Cookie', pendingRecruiter.cookie).send({
      title: 'Draft Role',
      description: 'A draft role prepared while verification is pending.',
      requiredSkills: ['React'],
      deadline: future(30),
    });
  assert.strictEqual(created.status, 201, JSON.stringify(created.body));
  assert.strictEqual(created.body.job.status, 'draft');
  const publish = await request(app)
    .patch(`/api/recruiter/jobs/${created.body.job.id}/publish`)
    .set('Cookie', pendingRecruiter.cookie);
  assert.strictEqual(publish.status, 403);
  assert.match(publish.body.message, /verified/);
});

test('verified company publishes jobs; draft and expired jobs stay hidden', async () => {
  const frontend = await request(app).post('/api/recruiter/jobs')
    .set('Cookie', verifiedRecruiter.cookie).send({
      title: 'Frontend Developer',
      description: 'Build React interfaces for a recruitment platform used by students.',
      responsibilities: ['Build React interfaces', 'Review pull requests'],
      requiredSkills: ['React', 'JavaScript'],
      preferredSkills: ['TypeScript'],
      location: 'Bahawalpur', jobType: 'full-time', workMode: 'remote',
      experienceLevel: 'junior', educationLevel: 'bachelor',
      salary: { min: 80000, max: 120000, currency: 'PKR' },
      deadline: future(20),
    });
  assert.strictEqual(frontend.status, 201, JSON.stringify(frontend.body));
  frontendJobId = frontend.body.job.id;
  assert.deepStrictEqual(frontend.body.job.requiredSkills, ['react', 'javascript']);

  const published = await request(app)
    .patch(`/api/recruiter/jobs/${frontendJobId}/publish`)
    .set('Cookie', verifiedRecruiter.cookie);
  assert.strictEqual(published.status, 200);
  assert.strictEqual(published.body.job.status, 'published');
  assert.ok(published.body.job.publishedAt, 'publishedAt is set');
  assert.ok(auditLogs.some((l) => l.action === 'job.published'));

  const backend = await request(app).post('/api/recruiter/jobs')
    .set('Cookie', verifiedRecruiter.cookie).send({
      title: 'Backend Developer',
      description: 'Build Node.js APIs and MongoDB data models for the platform.',
      requiredSkills: ['Node.js', 'MongoDB'],
      location: 'Lahore', jobType: 'full-time', workMode: 'hybrid',
      experienceLevel: 'mid', educationLevel: 'bachelor',
      salary: { min: 150000, max: 220000, currency: 'PKR' },
      deadline: future(5),
    }).expect(201);
  backendJobId = backend.body.job.id;
  await request(app).patch(`/api/recruiter/jobs/${backendJobId}/publish`)
    .set('Cookie', verifiedRecruiter.cookie).expect(200);

  const draft = await request(app).post('/api/recruiter/jobs')
    .set('Cookie', verifiedRecruiter.cookie).send({
      title: 'Secret Draft Role',
      description: 'This draft must never appear in the student listing.',
      deadline: future(10),
    }).expect(201);
  draftJobId = draft.body.job.id;

  // Seed an expired published job directly in the stub store.
  const company = companies.find((c) => c.name === 'Verified Co');
  jobs.push(doc({
    company: company._id, createdBy: verifiedRecruiter.user.id,
    title: 'Expired Role', description: 'Deadline already passed.',
    requiredSkills: ['react'], preferredSkills: [], location: 'Bahawalpur',
    jobType: 'full-time', workMode: 'remote', experienceLevel: 'entry',
    educationLevel: 'none', salary: { currency: 'PKR' },
    deadline: new Date(Date.now() - 86400000), status: 'published',
    publishedAt: new Date(Date.now() - 10 * 86400000),
  }));
});

test('student listing: published only, match scores, search/filter/sort/pagination', async () => {
  const anon = await request(app).get('/api/jobs');
  assert.strictEqual(anon.status, 401);

  const list = await request(app).get('/api/jobs').set('Cookie', student.cookie);
  assert.strictEqual(list.status, 200);
  const titles = list.body.jobs.map((j) => j.title);
  assert.ok(titles.includes('Frontend Developer'));
  assert.ok(titles.includes('Backend Developer'));
  assert.ok(!titles.includes('Secret Draft Role'), 'draft hidden');
  assert.ok(!titles.includes('Expired Role'), 'expired hidden');
  const frontend = list.body.jobs.find((j) => j.title === 'Frontend Developer');
  assert.strictEqual(frontend.company.verificationStatus, 'verified');
  assert.ok(frontend.match.total > 70, `frontend match ${frontend.match.total}`);
  assert.deepStrictEqual(frontend.match.breakdown.skills.missingSkills, ['typescript']);

  const search = await request(app).get('/api/jobs?q=react').set('Cookie', student.cookie);
  assert.deepStrictEqual(search.body.jobs.map((j) => j.title), ['Frontend Developer']);

  const bySkill = await request(app).get('/api/jobs?skill=mongodb').set('Cookie', student.cookie);
  assert.deepStrictEqual(bySkill.body.jobs.map((j) => j.title), ['Backend Developer']);

  const byMode = await request(app).get('/api/jobs?workMode=hybrid').set('Cookie', student.cookie);
  assert.deepStrictEqual(byMode.body.jobs.map((j) => j.title), ['Backend Developer']);

  const bySalary = await request(app).get('/api/jobs?sort=salary').set('Cookie', student.cookie);
  assert.strictEqual(bySalary.body.jobs[0].title, 'Backend Developer');

  const byDeadline = await request(app).get('/api/jobs?sort=deadline').set('Cookie', student.cookie);
  assert.strictEqual(byDeadline.body.jobs[0].title, 'Backend Developer');

  const byMatch = await request(app).get('/api/jobs?sort=match').set('Cookie', student.cookie);
  assert.strictEqual(byMatch.body.jobs[0].title, 'Frontend Developer');

  const page1 = await request(app).get('/api/jobs?limit=1&page=1').set('Cookie', student.cookie);
  assert.strictEqual(page1.body.jobs.length, 1);
  assert.strictEqual(page1.body.pagination.total, 2);
  assert.strictEqual(page1.body.pagination.totalPages, 2);
  const page2 = await request(app).get('/api/jobs?limit=1&page=2').set('Cookie', student.cookie);
  assert.strictEqual(page2.body.jobs.length, 1);
  assert.notStrictEqual(page1.body.jobs[0].id, page2.body.jobs[0].id);
});

test('job detail embeds match; draft detail hidden from students', async () => {
  const detail = await request(app).get(`/api/jobs/${frontendJobId}`).set('Cookie', student.cookie);
  assert.strictEqual(detail.status, 200);
  assert.ok(detail.body.job.match.breakdown.skills.explanation.includes('required skills'));
  const draft = await request(app).get(`/api/jobs/${draftJobId}`).set('Cookie', student.cookie);
  assert.strictEqual(draft.status, 404);
  const ownerView = await request(app).get(`/api/jobs/${draftJobId}`)
    .set('Cookie', verifiedRecruiter.cookie);
  assert.strictEqual(ownerView.status, 200);
});

test('ownership isolation and role guards', async () => {
  const other = await request(app).get(`/api/recruiter/jobs/${frontendJobId}`)
    .set('Cookie', pendingRecruiter.cookie);
  assert.strictEqual(other.status, 404);
  const otherUpdate = await request(app).put(`/api/recruiter/jobs/${frontendJobId}`)
    .set('Cookie', pendingRecruiter.cookie).send({ title: 'Hijacked Title' });
  assert.strictEqual(otherUpdate.status, 404);
  const studentCreate = await request(app).post('/api/recruiter/jobs')
    .set('Cookie', student.cookie).send({
      title: 'Student Job', description: 'Students cannot create jobs on NexaHire.',
    });
  assert.strictEqual(studentCreate.status, 403);
  const mine = await request(app).get('/api/recruiter/jobs').set('Cookie', verifiedRecruiter.cookie);
  assert.ok(mine.body.jobs.length >= 3);
  assert.ok(mine.body.jobs.every((j) => j.company.name === 'Verified Co'));
});

test('validation rejects bad salary, past deadline and server-owned fields', async () => {
  const base = {
    title: 'Valid Title',
    description: 'A sufficiently long description for a valid job posting.',
  };
  const badSalary = await request(app).post('/api/recruiter/jobs')
    .set('Cookie', verifiedRecruiter.cookie)
    .send({ ...base, salary: { min: 200000, max: 100000 } });
  assert.strictEqual(badSalary.status, 400);
  const pastDeadline = await request(app).post('/api/recruiter/jobs')
    .set('Cookie', verifiedRecruiter.cookie)
    .send({ ...base, deadline: new Date(Date.now() - 86400000).toISOString() });
  assert.strictEqual(pastDeadline.status, 400);
  const massAssign = await request(app).post('/api/recruiter/jobs')
    .set('Cookie', verifiedRecruiter.cookie)
    .send({ ...base, status: 'published', company: '000000000000000000000001' });
  assert.strictEqual(massAssign.status, 400);
  const badQuery = await request(app).get('/api/jobs?sort=random').set('Cookie', student.cookie);
  assert.strictEqual(badQuery.status, 400);
});

test('close removes from listing; published cannot be deleted; audit written', async () => {
  const deletePublished = await request(app).delete(`/api/recruiter/jobs/${backendJobId}`)
    .set('Cookie', verifiedRecruiter.cookie);
  assert.strictEqual(deletePublished.status, 409);

  const closed = await request(app).patch(`/api/recruiter/jobs/${frontendJobId}/close`)
    .set('Cookie', verifiedRecruiter.cookie);
  assert.strictEqual(closed.status, 200);
  assert.strictEqual(closed.body.job.status, 'closed');
  assert.ok(auditLogs.some((l) => l.action === 'job.closed'));

  const list = await request(app).get('/api/jobs').set('Cookie', student.cookie);
  assert.ok(!list.body.jobs.some((j) => j.title === 'Frontend Developer'), 'closed hidden');

  await request(app).patch(`/api/recruiter/jobs/${backendJobId}/close`)
    .set('Cookie', verifiedRecruiter.cookie).expect(200);
  const deleted = await request(app).delete(`/api/recruiter/jobs/${backendJobId}`)
    .set('Cookie', verifiedRecruiter.cookie);
  assert.strictEqual(deleted.status, 200);
  assert.ok(auditLogs.some((l) => l.action === 'job.deleted'));
  const gone = await request(app).get(`/api/recruiter/jobs/${backendJobId}`)
    .set('Cookie', verifiedRecruiter.cookie);
  assert.strictEqual(gone.status, 404);
});
