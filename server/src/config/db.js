const mongoose = require('mongoose');

let lastError = null;

async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    lastError = 'MONGODB_URI is not configured';
    console.warn('[db] MONGODB_URI not configured; API running without database.');
    return false;
  }
  if (mongoose.connection.readyState === 1) return true;
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    lastError = null;
    console.log('[db] MongoDB connected');
    return true;
  } catch (err) {
    lastError = err.message;
    console.error('[db] MongoDB connection failed:', err.message);
    return false;
  }
}

function dbStatus() {
  if (!process.env.MONGODB_URI && mongoose.connection.readyState === 0) return 'not-configured';
  return ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, dbStatus, getLastDbError: () => lastError };
