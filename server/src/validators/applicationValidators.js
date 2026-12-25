const mongoose = require('mongoose');
const ApiError = require('../utils/apiError');

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, `${label} must be an object`);
  }
}
function rejectUnknown(body, allowed) {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) throw new ApiError(400, `Unexpected field: ${key}`);
  }
}
function optionalId(value, label) {
  if (value === undefined || value === null || value === '') return null;
  if (!mongoose.Types.ObjectId.isValid(value)) throw new ApiError(400, `Invalid ${label}`);
  return String(value);
}
function optionalText(value, label, max) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new ApiError(400, `${label} must be text`);
  const text = value.trim();
  if (text.length > max) throw new ApiError(400, `${label} must be ${max} characters or fewer`);
  return text;
}

function validateApply(body) {
  assertObject(body, 'Application');
  rejectUnknown(body, ['jobId', 'resumeId', 'coverNote']);
  const jobId = optionalId(body.jobId, 'job id');
  if (!jobId) throw new ApiError(400, 'Choose a job to apply to');
  return {
    jobId,
    resumeId: optionalId(body.resumeId, 'resume id'),
    coverNote: optionalText(body.coverNote, 'Cover note', 2000),
  };
}

const RECRUITER_STATUSES = ['shortlisted', 'interview', 'rejected', 'hired'];
function validateStatusChange(body) {
  assertObject(body, 'Status change');
  rejectUnknown(body, ['status', 'note']);
  if (!RECRUITER_STATUSES.includes(body.status)) {
    throw new ApiError(400, 'Status must be shortlisted, interview, rejected or hired');
  }
  return { status: body.status, note: optionalText(body.note, 'Note', 500) };
}

function validateWithdraw(body) {
  if (body === undefined || body === null) return { note: '' };
  assertObject(body, 'Withdraw');
  rejectUnknown(body, ['note']);
  return { note: optionalText(body.note, 'Note', 500) };
}

module.exports = { validateApply, validateStatusChange, validateWithdraw, RECRUITER_STATUSES };
