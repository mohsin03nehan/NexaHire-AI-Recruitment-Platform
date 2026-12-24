const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');

test('GET /api/health returns ok and honest db status', async () => {
  delete process.env.MONGODB_URI;
  const app = require('../src/app');
  const res = await request(app).get('/api/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.status, 'ok');
  assert.strictEqual(res.body.db, 'not-configured');
  assert.ok(res.headers['x-content-type-options'], 'helmet header present');
  assert.strictEqual(res.headers['x-powered-by'], undefined);
});

test('connectDB without URI fails gracefully, does not crash', async () => {
  const { connectDB } = require('../src/config/db');
  assert.strictEqual(await connectDB(''), false);
});

test('unknown route returns clean 404 without stack leak', async () => {
  const app = require('../src/app');
  const res = await request(app).get('/api/does-not-exist');
  assert.strictEqual(res.status, 404);
  assert.strictEqual(res.body.success, false);
  assert.ok(!JSON.stringify(res.body).includes('node_modules'));
});

test('all 10 models load with security-critical schema rules', () => {
  const models = require('../src/models');
  assert.strictEqual(Object.keys(models).length, 10);
  assert.strictEqual(models.User.schema.path('passwordHash').options.select, false);
  assert.strictEqual(models.Resume.schema.path('extractedText').options.select, false);
  assert.deepStrictEqual(models.Company.schema.path('verificationStatus').enumValues, ['pending', 'verified', 'rejected']);
  const indexes = models.Application.schema.indexes();
  assert.ok(indexes.some(([fields, opts]) => fields.job === 1 && fields.student === 1 && opts.unique));
});

test('skills are normalized lowercase, trimmed, deduplicated', () => {
  const normalizeSkills = require('../src/utils/normalizeSkills');
  assert.deepStrictEqual(normalizeSkills([' React ', 'react', 'Node.js', '', 'CSS']), ['react', 'node.js', 'css']);
});
