const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const express = require('express');
const cookieParser = require('cookie-parser');

// Test-only secret; never a real credential.
process.env.JWT_SECRET = 'phase2-test-secret-not-for-production';
process.env.NODE_ENV = 'test';
delete process.env.MONGODB_URI;

// Stub the User model with an in-memory store so tests need no Atlas/network.
const User = require('../src/models/User');
const store = new Map(); // email -> user
let seq = 0;

function query(result) {
  return {
    select: () => Promise.resolve(result),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
}
User.findOne = ({ email }) => query(store.get(email) || null);
User.findById = (id) => query([...store.values()].find((u) => String(u._id) === String(id)) || null);
User.create = async (doc) => {
  if (store.has(doc.email)) {
    const err = new Error('duplicate');
    err.code = 11000;
    throw err;
  }
  const user = { _id: `user-${++seq}`, isActive: true, createdAt: new Date(), ...doc };
  store.set(doc.email, user);
  return user;
};

const app = require('../src/app');
const { protect, requireRole } = require('../src/middleware/auth');
const { errorHandler } = require('../src/middleware/errorHandler');

function cookieFrom(res) {
  const raw = res.headers['set-cookie'] || [];
  return raw.find((c) => c.startsWith('nexahire_token='));
}

test('student register succeeds, sets httpOnly cookie, hides passwordHash', async () => {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Test Student', email: 'Student@Test.com', password: 'password123', role: 'student' });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.user.email, 'student@test.com');
  assert.strictEqual(res.body.user.role, 'student');
  assert.strictEqual(res.body.user.passwordHash, undefined);
  const cookie = cookieFrom(res);
  assert.ok(cookie, 'auth cookie set');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
});

test('recruiter register succeeds', async () => {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Test Recruiter', email: 'recruiter@test.com', password: 'password123', role: 'recruiter' });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.user.role, 'recruiter');
});

test('public admin registration is rejected with 403', async () => {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Sneaky Admin', email: 'admin@test.com', password: 'password123', role: 'admin' });
  assert.strictEqual(res.status, 403);
  assert.strictEqual(store.has('admin@test.com'), false);
});

test('duplicate email returns 409', async () => {
  const res = await request(app).post('/api/auth/register')
    .send({ name: 'Copy Cat', email: 'student@test.com', password: 'password123', role: 'student' });
  assert.strictEqual(res.status, 409);
});

test('register validation rejects short password and bad email', async () => {
  const short = await request(app).post('/api/auth/register')
    .send({ name: 'Short Pass', email: 'short@test.com', password: '123', role: 'student' });
  assert.strictEqual(short.status, 400);
  const badEmail = await request(app).post('/api/auth/register')
    .send({ name: 'Bad Email', email: 'not-an-email', password: 'password123', role: 'student' });
  assert.strictEqual(badEmail.status, 400);
});

test('login succeeds with correct password and sets cookie', async () => {
  const res = await request(app).post('/api/auth/login')
    .send({ email: 'STUDENT@test.com', password: 'password123' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.user.role, 'student');
  assert.ok(cookieFrom(res));
});

test('login failure is generic for wrong password and unknown email', async () => {
  const wrong = await request(app).post('/api/auth/login')
    .send({ email: 'student@test.com', password: 'wrong-password' });
  assert.strictEqual(wrong.status, 401);
  const unknown = await request(app).post('/api/auth/login')
    .send({ email: 'nobody@test.com', password: 'password123' });
  assert.strictEqual(unknown.status, 401);
  assert.strictEqual(wrong.body.message, unknown.body.message);
});

test('GET /me is 401 without cookie and 200 with cookie', async () => {
  const anon = await request(app).get('/api/auth/me');
  assert.strictEqual(anon.status, 401);
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'student@test.com', password: 'password123' });
  const me = await request(app).get('/api/auth/me').set('Cookie', cookieFrom(login));
  assert.strictEqual(me.status, 200);
  assert.strictEqual(me.body.user.email, 'student@test.com');
  assert.strictEqual(me.body.user.passwordHash, undefined);
});

test('GET /me is 401 with a tampered cookie', async () => {
  const res = await request(app).get('/api/auth/me')
    .set('Cookie', 'nexahire_token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyLTEiLCJyb2xlIjoiYWRtaW4ifQ.invalidsignature');
  assert.strictEqual(res.status, 401);
});

test('requireRole returns 403 for wrong role and allows right role', async () => {
  const probe = express();
  probe.use(cookieParser());
  probe.get('/admin-only', protect, requireRole('admin'), (req, res) => res.json({ ok: true }));
  probe.get('/student-only', protect, requireRole('student'), (req, res) => res.json({ ok: true }));
  probe.use(errorHandler);

  const login = await request(app).post('/api/auth/login')
    .send({ email: 'student@test.com', password: 'password123' });
  const cookie = cookieFrom(login);

  const forbidden = await request(probe).get('/admin-only').set('Cookie', cookie);
  assert.strictEqual(forbidden.status, 403);
  const allowed = await request(probe).get('/student-only').set('Cookie', cookie);
  assert.strictEqual(allowed.status, 200);
  const anon = await request(probe).get('/student-only');
  assert.strictEqual(anon.status, 401);
});

test('logout clears the auth cookie', async () => {
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'student@test.com', password: 'password123' });
  const res = await request(app).post('/api/auth/logout').set('Cookie', cookieFrom(login));
  assert.strictEqual(res.status, 200);
  const cleared = cookieFrom(res);
  assert.ok(cleared, 'clear-cookie header present');
  assert.match(cleared, /nexahire_token=;/);
  assert.match(cleared, /Expires=Thu, 01 Jan 1970/i);
});
