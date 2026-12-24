const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const bcrypt = require('bcryptjs');

// Test-only secret; never a real credential.
process.env.JWT_SECRET = 'phase3-test-only-secret';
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
const profiles = new Map(); // userId -> profile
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
Company.find = (filter = {}) => {
  let result = companies.filter(
    (c) => !filter.verificationStatus || c.verificationStatus === filter.verificationStatus);
  const q = {
    populate: () => {
      result = result.map((c) => ({
        ...c,
        owner: [...users.values()].find((u) => String(u._id) === String(c.owner)) || c.owner,
      }));
      return q;
    },
    sort: () => q,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return q;
};
Company.create = async (fields) => {
  if (companies.some((c) => String(c.owner) === String(fields.owner))) {
    const e = new Error('duplicate'); e.code = 11000; throw e;
  }
  const company = doc({ description: '', industry: '', website: '', location: '', logo: '', ...fields });
  companies.push(company);
  return company;
};

const Notification = require('../src/models/Notification');
const notifications = [];
Notification.create = async (fields) => {
  const n = doc({ isRead: false, ...fields });
  notifications.push(n);
  return n;
};
Notification.find = ({ user }) => query(
  notifications.filter((n) => String(n.user) === String(user))
    .sort((a, b) => b.createdAt - a.createdAt));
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
const { computeProfileCompletion } = require('../src/utils/profileCompletion');

function cookieFrom(res) {
  return (res.headers['set-cookie'] || []).find((c) => c.startsWith('nexahire_token='));
}
async function register(email, role, name) {
  const res = await request(app).post('/api/auth/register')
    .send({ name, email, password: 'password123', role });
  assert.strictEqual(res.status, 201, JSON.stringify(res.body));
  return { cookie: cookieFrom(res), user: res.body.user };
}

let student; let recruiter; let recruiter2; let admin; let companyId;

test('setup: register student/recruiters and seed an admin directly', async () => {
  student = await register('student3@test.com', 'student', 'Phase Three Student');
  recruiter = await register('recruiter3@test.com', 'recruiter', 'Phase Three Recruiter');
  recruiter2 = await register('recruiter3b@test.com', 'recruiter', 'Other Recruiter');
  const adminUser = await User.create({
    name: 'Platform Admin', email: 'admin3@test.com', role: 'admin',
    passwordHash: await bcrypt.hash('password123', 4),
  });
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'admin3@test.com', password: 'password123' });
  assert.strictEqual(login.status, 200);
  admin = { cookie: cookieFrom(login), user: { id: String(adminUser._id) } };
});

test('completion calculation is deterministic and weights sum to 100', () => {
  const empty = computeProfileCompletion({});
  assert.strictEqual(empty.total, 0);
  assert.strictEqual(empty.breakdown.reduce((s, p) => s + p.max, 0), 100);
  const full = computeProfileCompletion({
    headline: 'Dev', bio: 'Bio', phone: '03001234567', location: 'Bahawalpur',
    education: [{ degree: 'BSSE', institution: 'IUB' }],
    skills: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    experience: [{}], projects: [{}], certifications: [{}],
    preferences: { jobTypes: ['full-time'], locations: ['remote'], workModes: ['remote'], industries: ['tech'] },
  });
  assert.strictEqual(full.total, 100);
});

test('student gets an auto-created empty profile, then updates it', async () => {
  const first = await request(app).get('/api/student/profile').set('Cookie', student.cookie);
  assert.strictEqual(first.status, 200);
  assert.strictEqual(first.body.profile.profileCompletion, 0);
  assert.deepStrictEqual(first.body.profile.skills, []);

  const res = await request(app).put('/api/student/profile').set('Cookie', student.cookie).send({
    headline: 'Frontend developer', bio: 'BSSE student who builds web apps',
    phone: '+92 300 1234567', location: 'Bahawalpur',
    education: [{ degree: 'BS Software Engineering', institution: 'IUB', startYear: 2023, endYear: 2027 }],
    skills: [' React ', 'react', 'Node.js', 'CSS'],
    experience: [{ title: 'Intern', company: 'Techova', current: true }],
    projects: [{ title: 'ReFind', technologies: ['React', 'Supabase'] }],
    preferences: { jobTypes: ['full-time'], workModes: ['remote'] },
  });
  assert.strictEqual(res.status, 200, JSON.stringify(res.body));
  assert.deepStrictEqual(res.body.profile.skills, ['react', 'node.js', 'css']);
  // basic 25 + education 20 + skills 3 unique/8*20=8 (rounded) + experience 8 + project 8 + prefs 2/4*15=8
  assert.strictEqual(res.body.profile.profileCompletion, 77);
  assert.strictEqual(
    res.body.profile.completionBreakdown.reduce((s, p) => s + p.earned, 0), 77);
});

test('profile update rejects mass assignment and invalid data', async () => {
  const mass = await request(app).put('/api/student/profile').set('Cookie', student.cookie)
    .send({ profileCompletion: 100, user: 'someone-else' });
  assert.strictEqual(mass.status, 400);
  const badYear = await request(app).put('/api/student/profile').set('Cookie', student.cookie)
    .send({ education: [{ degree: 'BS', institution: 'IUB', startYear: 2027, endYear: 2023 }] });
  assert.strictEqual(badYear.status, 400);
  const badUrl = await request(app).put('/api/student/profile').set('Cookie', student.cookie)
    .send({ projects: [{ title: 'X', link: 'not a url' }] });
  assert.strictEqual(badUrl.status, 400);
});

test('recruiter cannot access student profile and student cannot access company', async () => {
  const asRecruiter = await request(app).get('/api/student/profile').set('Cookie', recruiter.cookie);
  assert.strictEqual(asRecruiter.status, 403);
  const asStudent = await request(app).get('/api/recruiter/company').set('Cookie', student.cookie);
  assert.strictEqual(asStudent.status, 403);
  const anon = await request(app).get('/api/student/profile');
  assert.strictEqual(anon.status, 401);
});

test('recruiter creates a pending company; duplicate is 409', async () => {
  const none = await request(app).get('/api/recruiter/company').set('Cookie', recruiter.cookie);
  assert.strictEqual(none.status, 200);
  assert.strictEqual(none.body.company, null);

  const res = await request(app).post('/api/recruiter/company').set('Cookie', recruiter.cookie)
    .send({ name: 'Techova', industry: 'Software', website: 'https://example.com', location: 'Bahawalpur' });
  assert.strictEqual(res.status, 201, JSON.stringify(res.body));
  assert.strictEqual(res.body.company.verificationStatus, 'pending');
  companyId = res.body.company.id;

  const duplicate = await request(app).post('/api/recruiter/company').set('Cookie', recruiter.cookie)
    .send({ name: 'Techova Two' });
  assert.strictEqual(duplicate.status, 409);
  assert.ok(auditLogs.some((l) => l.action === 'company.created'));
  assert.ok(notifications.some((n) => String(n.user) === admin.user.id
    && n.type === 'company_pending_verification'));
});

test('another recruiter cannot see or edit the first company', async () => {
  const own = await request(app).get('/api/recruiter/company').set('Cookie', recruiter2.cookie);
  assert.strictEqual(own.body.company, null);
  const edit = await request(app).put('/api/recruiter/company').set('Cookie', recruiter2.cookie)
    .send({ name: 'Hijacked' });
  assert.strictEqual(edit.status, 404);
  const mine = await request(app).get('/api/recruiter/company').set('Cookie', recruiter.cookie);
  assert.strictEqual(mine.body.company.name, 'Techova');
});

test('non-admin cannot use admin company endpoints', async () => {
  const list = await request(app).get('/api/admin/companies').set('Cookie', recruiter.cookie);
  assert.strictEqual(list.status, 403);
  const verify = await request(app).patch(`/api/admin/companies/${companyId}/verify`)
    .set('Cookie', student.cookie);
  assert.strictEqual(verify.status, 403);
});

test('admin lists companies filtered by status with owner info', async () => {
  const pending = await request(app).get('/api/admin/companies?status=pending')
    .set('Cookie', admin.cookie);
  assert.strictEqual(pending.status, 200);
  assert.strictEqual(pending.body.companies.length, 1);
  assert.strictEqual(pending.body.companies[0].owner.email, 'recruiter3@test.com');
  const verified = await request(app).get('/api/admin/companies?status=verified')
    .set('Cookie', admin.cookie);
  assert.strictEqual(verified.body.companies.length, 0);
  const bad = await request(app).get('/api/admin/companies?status=nope').set('Cookie', admin.cookie);
  assert.strictEqual(bad.status, 400);
});

test('admin reject requires a reason and writes audit + notification', async () => {
  const noReason = await request(app).patch(`/api/admin/companies/${companyId}/reject`)
    .set('Cookie', admin.cookie).send({});
  assert.strictEqual(noReason.status, 400);

  const res = await request(app).patch(`/api/admin/companies/${companyId}/reject`)
    .set('Cookie', admin.cookie).send({ reason: 'Website does not match the company name' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.company.verificationStatus, 'rejected');
  assert.match(res.body.company.rejectionReason, /Website/);
  const audit = auditLogs.find((l) => l.action === 'company.rejected');
  assert.ok(audit);
  assert.strictEqual(audit.details.previousStatus, 'pending');
  assert.strictEqual(audit.details.newStatus, 'rejected');
  assert.ok(notifications.some((n) => String(n.user) === recruiter.user.id
    && n.type === 'company_rejected'));
});

test('rejected company edits and resubmits as pending', async () => {
  const res = await request(app).put('/api/recruiter/company').set('Cookie', recruiter.cookie)
    .send({ website: 'https://techova.example.com', description: 'Software studio' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.company.verificationStatus, 'pending');
  assert.strictEqual(res.body.company.rejectionReason, '');
  assert.strictEqual(res.body.verificationReset, true);
  assert.ok(auditLogs.some((l) => l.action === 'company.resubmitted'));
});

test('admin verify writes audit + notification; re-verify is 409', async () => {
  const res = await request(app).patch(`/api/admin/companies/${companyId}/verify`)
    .set('Cookie', admin.cookie);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.company.verificationStatus, 'verified');
  assert.ok(res.body.company.verifiedAt);
  const audit = auditLogs.find((l) => l.action === 'company.verified');
  assert.ok(audit);
  assert.strictEqual(audit.details.newStatus, 'verified');
  assert.ok(notifications.some((n) => String(n.user) === recruiter.user.id
    && n.type === 'company_verified'));

  const again = await request(app).patch(`/api/admin/companies/${companyId}/verify`)
    .set('Cookie', admin.cookie);
  assert.strictEqual(again.status, 409);
  const missing = await request(app)
    .patch('/api/admin/companies/000000000000000000000999/verify').set('Cookie', admin.cookie);
  assert.strictEqual(missing.status, 404);
  const invalid = await request(app).patch('/api/admin/companies/not-an-id/verify')
    .set('Cookie', admin.cookie);
  assert.strictEqual(invalid.status, 400);
});

test('verified company name change resets verification to pending', async () => {
  const cosmetic = await request(app).put('/api/recruiter/company').set('Cookie', recruiter.cookie)
    .send({ description: 'Updated description only' });
  assert.strictEqual(cosmetic.body.company.verificationStatus, 'verified');
  assert.strictEqual(cosmetic.body.verificationReset, false);

  const renamed = await request(app).put('/api/recruiter/company').set('Cookie', recruiter.cookie)
    .send({ name: 'Techova Labs' });
  assert.strictEqual(renamed.status, 200);
  assert.strictEqual(renamed.body.company.verificationStatus, 'pending');
  assert.strictEqual(renamed.body.verificationReset, true);
  assert.ok(auditLogs.some((l) => l.action === 'company.verification_reset'));

  const reverify = await request(app).patch(`/api/admin/companies/${companyId}/verify`)
    .set('Cookie', admin.cookie);
  assert.strictEqual(reverify.body.company.verificationStatus, 'verified');
});

test('notifications are own-only and can be marked read', async () => {
  const mine = await request(app).get('/api/notifications').set('Cookie', recruiter.cookie);
  assert.strictEqual(mine.status, 200);
  assert.ok(mine.body.notifications.length >= 2);
  assert.ok(mine.body.unreadCount >= 2);
  const target = mine.body.notifications[0];

  const studentsList = await request(app).get('/api/notifications').set('Cookie', student.cookie);
  assert.strictEqual(studentsList.body.notifications.length, 0);

  const notMine = await request(app).patch(`/api/notifications/${target.id}/read`)
    .set('Cookie', student.cookie);
  assert.strictEqual(notMine.status, 404);

  const read = await request(app).patch(`/api/notifications/${target.id}/read`)
    .set('Cookie', recruiter.cookie);
  assert.strictEqual(read.status, 200);
  assert.strictEqual(read.body.notification.isRead, true);
});
