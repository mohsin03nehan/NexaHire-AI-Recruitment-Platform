const test = require('node:test');
const assert = require('node:assert');
// Runs only when a real Atlas URI is provided via MONGODB_URI_TEST.
// Never put a real URI in code or Git; pass it through the environment.
test('Atlas connection (integration)', { skip: !process.env.MONGODB_URI_TEST }, async () => {
  const mongoose = require('mongoose');
  const { connectDB, dbStatus } = require('../src/config/db');
  assert.strictEqual(await connectDB(process.env.MONGODB_URI_TEST), true);
  assert.strictEqual(dbStatus(), 'connected');
  await mongoose.disconnect();
});
