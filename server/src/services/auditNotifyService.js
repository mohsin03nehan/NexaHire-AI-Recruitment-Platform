const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Single place for the audit + notification side effects of critical
// actions, so every decision is traceable and the affected user is told.
async function writeAudit({ actor, action, entityType, entityId, details }) {
  return AuditLog.create({ actor, action, entityType, entityId, details });
}

async function notifyUser({ user, type, title, message, link, metadata }) {
  return Notification.create({ user, type, title, message, link, metadata });
}

async function notifyAdmins({ type, title, message, link, metadata }) {
  const admins = await User.find({ role: 'admin', isActive: true });
  await Promise.all((admins || []).map((admin) => notifyUser({
    user: admin._id, type, title, message, link, metadata,
  })));
  return (admins || []).length;
}

module.exports = { writeAudit, notifyUser, notifyAdmins };
