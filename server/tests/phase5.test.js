const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const bcrypt = require('bcryptjs');

// Test-only secret; never a real credential.
process.env.JWT_SECRET = 'phase5-test-secret';
process.env.NODE_ENV = 'test';
delete process.env.MONGODB_URI;
process.env.RESUME_UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'nexahire-resumes-'));

// ---- In-memory model stubs (no Atlas/network) ----
let seq = 1000;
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
function matches(item, filter) {
  return Object.entries(filter || {}).every(
    ([key, value]) => String(item[key]) === String(value));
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
Company.find = (filter = {}) => query(companies.filter((c) => matches(c, filter)));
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
Job.find = (filter = {}) => query(jobs.filter((job) => matches(job, filter)));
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

const Resume = require('../src/models/Resume');
const resumes = [];
Resume.find = (filter = {}) => query(resumes.filter((r) => matches(r, filter)));
Resume.findById = (id) => query(resumes.find((r) => String(r._id) === String(id)) || null);
Resume.create = async (fields) => {
  const resume = doc({ version: 1, isPrimary: false, ...fields });
  resumes.push(resume);
  return resume;
};
Resume.deleteOne = async ({ _id }) => {
  const index = resumes.findIndex((r) => String(r._id) === String(_id));
  if (index >= 0) resumes.splice(index, 1);
  return { deletedCount: index >= 0 ? 1 : 0 };
};

const Application = require('../src/models/Application');
const applications = [];
Application.find = (filter = {}) => query(applications.filter((a) => matches(a, filter)));
Application.findOne = (filter = {}) => query(applications.find((a) => matches(a, filter)) || null);
Application.findById = (id) => query(applications.find((a) => String(a._id) === String(id)) || null);
Application.create = async (fields) => {
  if (applications.some((a) => String(a.job) === String(fields.job)
    && String(a.student) === String(fields.student))) {
    const e = new Error('duplicate'); e.code = 11000; throw e;
  }
  const application = doc({ status: 'applied', statusHistory: [], coverNote: '', ...fields });
  applications.push(application);
  return application;
};

const Notification = require('../src/models/Notification');
const notifications = [];
Notification.create = async (fields) => {
  const n = doc({ isRead: false, ...fields });
  notifications.push(n);
  return n;
};
Notification.find = ({ user }) => query(notifications.filter((n) => String(n.user) === String(user)));
Notification.findOne = (filter) => query(notifications.find((n) => matches(n, filter)) || null);

const AuditLog = require('../src/models/AuditLog');
const auditLogs = [];
AuditLog.create = async (fields) => {
  const log = doc(fields);
  auditLogs.push(log);
  return log;
};

const app = require('../src/app');

function cookieFrom(res) {
  return (res.headers['set-cookie'] || []).find((c) => c.startsWith('nexahire_token='));
}
async function register(email, role, name) {
  const res = await request(app).post('/api/auth/register')
    .send({ name, email, password: 'password123', role });
  assert.strictEqual(res.status, 201, JSON.stringify(res.body));
  return { cookie: cookieFrom(res), user: res.body.user };
}
function makePdf(text) {
  const content = `BT /F1 24 Tf 72 720 Td (${text}) Tj ET`;
  const objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
  objs[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>';
  objs[4] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  objs[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 1; i <= 5; i += 1) {
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i += 1) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}
const future = (days) => new Date(Date.now() + days * 86400000).toISOString();

let student; let student2; let recruiter; let otherRecruiter; let admin;
let jobId; let draftJobId; let closedJobId; let expiredJobId;
let resume1; let resume2; let applicationId;

test('setup: users, verified company, published/draft/closed/expired jobs, profile', async () => {
  student = await register('student5@test.com', 'student', 'Phase Five Student');
  student2 = await register('student5b@test.com', 'student', 'Second Student');
  recruiter = await register('recruiter5@test.com', 'recruiter', 'Hiring Recruiter');
  otherRecruiter = await register('other5@test.com', 'recruiter', 'Other Recruiter');
  const adminUser = await User.create({
    name: 'Platform Admin', email: 'admin5@test.com', role: 'admin',
    passwordHash: await bcrypt.hash('password123', 4),
  });
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'admin5@test.com', password: 'password123' });
  admin = { cookie: cookieFrom(login), user: { id: String(adminUser._id) } };

  const company = await request(app).post('/api/recruiter/company')
    .set('Cookie', recruiter.cookie)
    .send({ name: 'Hiring Co', industry: 'software', location: 'Bahawalpur' }).expect(201);
  await request(app).patch(`/api/admin/companies/${company.body.company.id}/verify`)
    .set('Cookie', admin.cookie).expect(200);
  await request(app).post('/api/recruiter/company').set('Cookie', otherRecruiter.cookie)
    .send({ name: 'Other Co', industry: 'software', location: 'Lahore' }).expect(201);

  async function makeJob(title, publish) {
    const created = await request(app).post('/api/recruiter/jobs')
      .set('Cookie', recruiter.cookie).send({
        title,
        description: 'Build React interfaces for a recruitment platform used by students.',
        requiredSkills: ['React', 'JavaScript'],
        preferredSkills: ['TypeScript'],
        location: 'Bahawalpur', jobType: 'full-time', workMode: 'remote',
        experienceLevel: 'junior', educationLevel: 'bachelor',
        deadline: future(20),
      }).expect(201);
    if (publish) {
      await request(app).patch(`/api/recruiter/jobs/${created.body.job.id}/publish`)
        .set('Cookie', recruiter.cookie).expect(200);
    }
    return created.body.job.id;
  }
  jobId = await makeJob('Frontend Developer', true);
  draftJobId = await makeJob('Draft Role', false);
  closedJobId = await makeJob('Closed Role', true);
  await request(app).patch(`/api/recruiter/jobs/${closedJobId}/close`)
    .set('Cookie', recruiter.cookie).expect(200);
  expiredJobId = await makeJob('Expired Role', true);
  jobs.find((j) => String(j._id) === expiredJobId).deadline = new Date(Date.now() - 86400000);

  await request(app).put('/api/student/profile').set('Cookie', student.cookie).send({
    headline: 'Frontend developer', location: 'Bahawalpur',
    education: [{ degree: 'BS Software Engineering', institution: 'IUB' }],
    skills: ['React', 'JavaScript'],
    preferences: {
      jobTypes: ['full-time'], locations: ['bahawalpur'], workModes: ['remote'], industries: ['software'],
    },
  }).expect(200);
});

test('resume upload: non-PDF and oversized files are rejected', async () => {
  const textFile = await request(app).post('/api/student/resumes')
    .set('Cookie', student.cookie)
    .attach('resume', Buffer.from('not a pdf'), { filename: 'resume.txt', contentType: 'text/plain' });
  assert.strictEqual(textFile.status, 400);

  const fakePdf = await request(app).post('/api/student/resumes')
    .set('Cookie', student.cookie)
    .attach('resume', Buffer.from('plain text renamed'), {
      filename: 'resume.pdf', contentType: 'application/pdf',
    });
  assert.strictEqual(fakePdf.status, 400, 'magic bytes are checked, not just the name');

  const big = Buffer.concat([makePdf('Big Resume'), Buffer.alloc(5 * 1024 * 1024, 32)]);
  const oversized = await request(app).post('/api/student/resumes')
    .set('Cookie', student.cookie)
    .attach('resume', big, { filename: 'big.pdf', contentType: 'application/pdf' });
  assert.strictEqual(oversized.status, 400);
  assert.match(oversized.body.message, /5MB/);
});

test('resume upload: versions increment, first is primary, text extracted, metadata only', async () => {
  const first = await request(app).post('/api/student/resumes')
    .set('Cookie', student.cookie)
    .attach('resume', makePdf('Mohsin Frontend Resume React JavaScript'), {
      filename: 'mohsin-resume.pdf', contentType: 'application/pdf',
    });
  assert.strictEqual(first.status, 201, JSON.stringify(first.body));
  resume1 = first.body.resume;
  assert.strictEqual(resume1.version, 1);
  assert.strictEqual(resume1.isPrimary, true);
  assert.strictEqual(resume1.extractedText, undefined);
  assert.strictEqual(resume1.storagePath, undefined);
  const stored = resumes.find((r) => String(r._id) === resume1.id);
  assert.match(stored.extractedText, /Mohsin Frontend Resume/);
  assert.ok(fs.existsSync(path.join(process.env.RESUME_UPLOAD_DIR, stored.fileName)));

  const second = await request(app).post('/api/student/resumes')
    .set('Cookie', student.cookie)
    .attach('resume', makePdf('Mohsin Resume Version Two TypeScript'), {
      filename: 'mohsin-resume-v2.pdf', contentType: 'application/pdf',
    }).expect(201);
  resume2 = second.body.resume;
  assert.strictEqual(resume2.version, 2);
  assert.strictEqual(resume2.isPrimary, false);

  const list = await request(app).get('/api/student/resumes')
    .set('Cookie', student.cookie).expect(200);
  assert.strictEqual(list.body.resumes.length, 2);
  assert.ok(!JSON.stringify(list.body).includes('extractedText'));

  const primary = await request(app).patch(`/api/student/resumes/${resume2.id}/primary`)
    .set('Cookie', student.cookie).expect(200);
  assert.strictEqual(primary.body.resume.isPrimary, true);
  const after = await request(app).get('/api/student/resumes')
    .set('Cookie', student.cookie).expect(200);
  assert.strictEqual(after.body.resumes.filter((r) => r.isPrimary).length, 1);

  // Another student cannot touch this resume.
  await request(app).patch(`/api/student/resumes/${resume2.id}/primary`)
    .set('Cookie', student2.cookie).expect(404);
  await request(app).delete(`/api/student/resumes/${resume2.id}`)
    .set('Cookie', student2.cookie).expect(404);
});

test('apply: snapshot + match captured, duplicate 409, recruiter notified + audit', async () => {
  const applied = await request(app).post('/api/student/applications')
    .set('Cookie', student.cookie)
    .send({ jobId, resumeId: resume2.id, coverNote: 'I build React interfaces.' });
  assert.strictEqual(applied.status, 201, JSON.stringify(applied.body));
  applicationId = applied.body.application.id;
  assert.strictEqual(applied.body.application.status, 'applied');
  assert.strictEqual(applied.body.application.resume.id, resume2.id);
  assert.ok(applied.body.application.matchScore > 50, 'real match score captured');
  assert.ok(applied.body.application.matchBreakdown.breakdown.skills);
  assert.strictEqual(applied.body.application.statusHistory.length, 1);
  assert.ok(notifications.some((n) => n.type === 'application.received'
    && String(n.user) === String(recruiter.user.id)));
  assert.ok(auditLogs.some((l) => l.action === 'application.created'));

  const stored = applications.find((a) => String(a._id) === applicationId);
  assert.strictEqual(stored.profileSnapshot.headline, 'Frontend developer');
  assert.deepStrictEqual(stored.profileSnapshot.skills, ['react', 'javascript']);

  const duplicate = await request(app).post('/api/student/applications')
    .set('Cookie', student.cookie).send({ jobId });
  assert.strictEqual(duplicate.status, 409);
});

test('apply: draft, closed and expired jobs are rejected', async () => {
  for (const id of [draftJobId, closedJobId, expiredJobId]) {
    const res = await request(app).post('/api/student/applications')
      .set('Cookie', student2.cookie).send({ jobId: id });
    assert.strictEqual(res.status, 400, `job ${id} should reject applications`);
  }
  const missing = await request(app).post('/api/student/applications')
    .set('Cookie', student2.cookie).send({ jobId: '000000000000000000009999' });
  assert.strictEqual(missing.status, 404);
});

test('resume download: owner and admin allowed, other student and unrelated recruiter 403', async () => {
  const owner = await request(app).get(`/api/resumes/${resume2.id}/download`)
    .set('Cookie', student.cookie).buffer(true).parse((res, cb) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => cb(null, Buffer.concat(chunks)));
    });
  assert.strictEqual(owner.status, 200);
  assert.match(owner.headers['content-disposition'], /attachment/);
  assert.strictEqual(owner.body.subarray(0, 5).toString(), '%PDF-');

  await request(app).get(`/api/resumes/${resume2.id}/download`)
    .set('Cookie', admin.cookie).expect(200);
  await request(app).get(`/api/resumes/${resume2.id}/download`)
    .set('Cookie', student2.cookie).expect(403);
  await request(app).get(`/api/resumes/${resume2.id}/download`)
    .set('Cookie', otherRecruiter.cookie).expect(403);
  // The recruiter who received the application with this resume can download.
  await request(app).get(`/api/resumes/${resume2.id}/download`)
    .set('Cookie', recruiter.cookie).expect(200);
  await request(app).get(`/api/resumes/${resume2.id}/download`).expect(401);
});

test('recruiter pipeline: sorted by match, ownership isolation, transitions enforced', async () => {
  // Second student applies with no profile skills: lower match, listed second.
  const second = await request(app).post('/api/student/applications')
    .set('Cookie', student2.cookie).send({ jobId }).expect(201);

  const list = await request(app).get(`/api/recruiter/jobs/${jobId}/applications`)
    .set('Cookie', recruiter.cookie).expect(200);
  assert.strictEqual(list.body.applications.length, 2);
  assert.ok(list.body.applications[0].matchScore >= list.body.applications[1].matchScore);
  assert.strictEqual(list.body.applications[0].id, applicationId);
  assert.strictEqual(list.body.applications[0].student.email, 'student5@test.com');
  assert.strictEqual(list.body.applications[0].resume.id, resume2.id);
  assert.ok(!JSON.stringify(list.body).includes('extractedText'));

  await request(app).get(`/api/recruiter/jobs/${jobId}/applications`)
    .set('Cookie', otherRecruiter.cookie).expect(404);
  await request(app).patch(`/api/recruiter/applications/${applicationId}/status`)
    .set('Cookie', otherRecruiter.cookie).send({ status: 'shortlisted' }).expect(404);

  // Invalid jump applied -> hired is rejected.
  const invalid = await request(app)
    .patch(`/api/recruiter/applications/${applicationId}/status`)
    .set('Cookie', recruiter.cookie).send({ status: 'hired' });
  assert.strictEqual(invalid.status, 409);

  const shortlisted = await request(app)
    .patch(`/api/recruiter/applications/${applicationId}/status`)
    .set('Cookie', recruiter.cookie).send({ status: 'shortlisted', note: 'Strong React profile' });
  assert.strictEqual(shortlisted.status, 200);
  assert.strictEqual(shortlisted.body.application.status, 'shortlisted');
  assert.strictEqual(shortlisted.body.application.statusHistory.length, 2);
  assert.ok(notifications.some((n) => n.type === 'application.status_changed'
    && String(n.user) === String(student.user.id)));
  assert.ok(auditLogs.some((l) => l.action === 'application.status_changed'));

  await request(app).patch(`/api/recruiter/applications/${applicationId}/status`)
    .set('Cookie', recruiter.cookie).send({ status: 'interview' }).expect(200);
  const hired = await request(app)
    .patch(`/api/recruiter/applications/${applicationId}/status`)
    .set('Cookie', recruiter.cookie).send({ status: 'hired' }).expect(200);
  assert.strictEqual(hired.body.application.status, 'hired');
  // Terminal state cannot move again.
  await request(app).patch(`/api/recruiter/applications/${applicationId}/status`)
    .set('Cookie', recruiter.cookie).send({ status: 'rejected' }).expect(409);

  // Keep the second application id for the withdraw test.
  global.__secondApplicationId = second.body.application.id;
});

test('student applications: list, timeline detail, withdraw rules', async () => {
  const mine = await request(app).get('/api/student/applications')
    .set('Cookie', student.cookie).expect(200);
  assert.strictEqual(mine.body.applications.length, 1);
  assert.strictEqual(mine.body.applications[0].status, 'hired');

  const detail = await request(app).get(`/api/student/applications/${applicationId}`)
    .set('Cookie', student.cookie).expect(200);
  assert.deepStrictEqual(
    detail.body.application.statusHistory.map((entry) => entry.status),
    ['applied', 'shortlisted', 'interview', 'hired'],
  );

  // Another student cannot see it; hired cannot be withdrawn.
  await request(app).get(`/api/student/applications/${applicationId}`)
    .set('Cookie', student2.cookie).expect(404);
  await request(app).patch(`/api/student/applications/${applicationId}/withdraw`)
    .set('Cookie', student.cookie).send({}).expect(409);

  const secondId = global.__secondApplicationId;
  const withdrawn = await request(app)
    .patch(`/api/student/applications/${secondId}/withdraw`)
    .set('Cookie', student2.cookie).send({});
  assert.strictEqual(withdrawn.status, 200);
  assert.strictEqual(withdrawn.body.application.status, 'withdrawn');
  assert.ok(notifications.some((n) => n.type === 'application.withdrawn'));
  // Withdrawn is terminal for the recruiter too.
  await request(app).patch(`/api/recruiter/applications/${secondId}/status`)
    .set('Cookie', recruiter.cookie).send({ status: 'shortlisted' }).expect(409);
});

test('resume delete: attached resume protected, unattached deletes file', async () => {
  const attached = await request(app).delete(`/api/student/resumes/${resume2.id}`)
    .set('Cookie', student.cookie);
  assert.strictEqual(attached.status, 409);

  const stored = resumes.find((r) => String(r._id) === resume1.id);
  const filePath = path.join(process.env.RESUME_UPLOAD_DIR, stored.fileName);
  assert.ok(fs.existsSync(filePath));
  await request(app).delete(`/api/student/resumes/${resume1.id}`)
    .set('Cookie', student.cookie).expect(200);
  assert.ok(!fs.existsSync(filePath), 'file removed from private storage');
  const list = await request(app).get('/api/student/resumes')
    .set('Cookie', student.cookie).expect(200);
  assert.strictEqual(list.body.resumes.length, 1);
});
