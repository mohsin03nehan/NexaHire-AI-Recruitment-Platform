const mongoose = require('mongoose');
const Job = require('../models/Job');
const Company = require('../models/Company');
const ApiError = require('../utils/apiError');
const { validateJob } = require('../validators/jobValidators');
const { publicJob } = require('../utils/serializers');
const { writeAudit } = require('../services/auditNotifyService');

// Lifecycle rules (documented decisions):
// - A recruiter may create/edit drafts while their company is still pending,
//   so they can prepare postings during verification.
// - Publishing is blocked (403) unless the company is admin-verified.
// - A published job must be closed before it can be deleted; only draft or
//   closed jobs are deletable. A closed job may be re-published.
// company/createdBy always come from the session, never from the body.

async function myCompanyOr409(userId) {
  const company = await Company.findOne({ owner: userId });
  if (!company) throw new ApiError(409, 'Register your company before creating jobs');
  return company;
}

async function findOwnJobOr404(id, userId) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new ApiError(400, 'Invalid job id');
  const job = await Job.findById(id);
  // Another recruiter's job is reported as not found, not forbidden, so
  // job ids cannot be probed for ownership.
  if (!job || String(job.createdBy) !== String(userId)) {
    throw new ApiError(404, 'Job not found');
  }
  return job;
}

async function withCompany(job) {
  const company = await Company.findById(job.company);
  return publicJob({ ...(typeof job.toObject === 'function' ? job.toObject() : job), company });
}

async function createJob(req, res, next) {
  try {
    const data = validateJob(req.body);
    const company = await myCompanyOr409(req.user._id);
    const job = await Job.create({
      ...data,
      company: company._id,
      createdBy: req.user._id,
      status: 'draft',
    });
    return res.status(201).json({ success: true, job: await withCompany(job) });
  } catch (err) { return next(err); }
}

async function listMyJobs(req, res, next) {
  try {
    let query = Job.find({ createdBy: req.user._id });
    if (query && typeof query.populate === 'function') {
      query = query.populate('company', 'name industry location logo verificationStatus');
    }
    if (query && typeof query.sort === 'function') query = query.sort({ createdAt: -1 });
    const jobs = await query;
    const sorted = [...jobs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ success: true, jobs: sorted.map((job) => publicJob(job)) });
  } catch (err) { return next(err); }
}

async function getMyJob(req, res, next) {
  try {
    const job = await findOwnJobOr404(req.params.id, req.user._id);
    return res.json({ success: true, job: await withCompany(job) });
  } catch (err) { return next(err); }
}

async function updateMyJob(req, res, next) {
  try {
    const data = validateJob(req.body, { partial: true });
    const job = await findOwnJobOr404(req.params.id, req.user._id);
    Object.assign(job, data);
    if (job.requiredSkills && job.preferredSkills) {
      job.preferredSkills = job.preferredSkills.filter((s) => !job.requiredSkills.includes(s));
    }
    await job.save();
    return res.json({ success: true, job: await withCompany(job), message: 'Job saved' });
  } catch (err) { return next(err); }
}

async function publishJob(req, res, next) {
  try {
    const job = await findOwnJobOr404(req.params.id, req.user._id);
    if (job.status === 'published') throw new ApiError(409, 'This job is already published');
    const company = await myCompanyOr409(req.user._id);
    if (company.verificationStatus !== 'verified') {
      throw new ApiError(403, 'Your company must be verified by an admin before you can publish jobs');
    }
    if (job.deadline && new Date(job.deadline).getTime() <= Date.now()) {
      throw new ApiError(400, 'The application deadline has passed. Set a future deadline before publishing');
    }
    job.status = 'published';
    job.publishedAt = new Date();
    await job.save();
    await writeAudit({
      actor: req.user._id, action: 'job.published', entityType: 'Job',
      entityId: job._id, details: { title: job.title, company: String(company._id) },
    });
    return res.json({ success: true, job: await withCompany(job), message: 'Job published' });
  } catch (err) { return next(err); }
}

async function closeJob(req, res, next) {
  try {
    const job = await findOwnJobOr404(req.params.id, req.user._id);
    if (job.status !== 'published') {
      throw new ApiError(409, 'Only a published job can be closed');
    }
    job.status = 'closed';
    await job.save();
    await writeAudit({
      actor: req.user._id, action: 'job.closed', entityType: 'Job',
      entityId: job._id, details: { title: job.title },
    });
    return res.json({ success: true, job: await withCompany(job), message: 'Job closed' });
  } catch (err) { return next(err); }
}

async function deleteJob(req, res, next) {
  try {
    const job = await findOwnJobOr404(req.params.id, req.user._id);
    if (job.status === 'published') {
      throw new ApiError(409, 'Close this job before deleting it');
    }
    if (typeof Job.deleteOne === 'function') await Job.deleteOne({ _id: job._id });
    else if (typeof job.deleteOne === 'function') await job.deleteOne();
    await writeAudit({
      actor: req.user._id, action: 'job.deleted', entityType: 'Job',
      entityId: job._id, details: { title: job.title, previousStatus: job.status },
    });
    return res.json({ success: true, message: 'Job deleted' });
  } catch (err) { return next(err); }
}

module.exports = {
  createJob, listMyJobs, getMyJob, updateMyJob, publishJob, closeJob, deleteJob,
};
