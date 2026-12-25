const mongoose = require('mongoose');
const Job = require('../models/Job');
const Company = require('../models/Company');
const StudentProfile = require('../models/StudentProfile');
const ApiError = require('../utils/apiError');
const { validateJobQuery } = require('../validators/jobValidators');
const { publicJob } = require('../utils/serializers');
const { computeMatch } = require('../services/jobMatchingService');

// Decision: job browsing requires sign-in (any role). Students get an
// explainable match score per job computed from their own profile; the
// public landing page shows no job data. Only published jobs whose
// deadline has not passed are listed. Filtering/sorting/pagination run
// in-process over the published set — fine at FYP scale and keeps the
// match sort consistent with the other sorts.

function plain(doc) {
  return doc && typeof doc.toObject === 'function' ? doc.toObject() : doc;
}

async function publishedJobsWithCompany() {
  let query = Job.find({ status: 'published' });
  if (query && typeof query.populate === 'function') {
    query = query.populate('company', 'name industry location logo verificationStatus');
  }
  const jobs = await query;
  const now = Date.now();
  const result = [];
  for (const job of jobs) {
    const data = plain(job);
    if (data.deadline && new Date(data.deadline).getTime() <= now) continue;
    if (!data.company || typeof data.company !== 'object' || !data.company.name) {
      data.company = await Company.findById(data.company);
    }
    result.push(data);
  }
  return result;
}

async function studentProfileFor(user) {
  if (!user || user.role !== 'student') return null;
  const profile = await StudentProfile.findOne({ user: user._id });
  return profile ? plain(profile) : {};
}

function matchesFilters(job, filters) {
  const company = job.company || {};
  if (filters.jobType && job.jobType !== filters.jobType) return false;
  if (filters.workMode && job.workMode !== filters.workMode) return false;
  if (filters.experienceLevel && job.experienceLevel !== filters.experienceLevel) return false;
  if (filters.location
    && !String(job.location || '').toLowerCase().includes(filters.location)) return false;
  if (filters.skill) {
    const skills = [...(job.requiredSkills || []), ...(job.preferredSkills || [])];
    if (!skills.some((s) => s.includes(filters.skill))) return false;
  }
  if (filters.q) {
    const haystack = [
      job.title, job.description, job.location, company.name, company.industry,
      ...(job.requiredSkills || []), ...(job.preferredSkills || []),
    ].join(' ').toLowerCase();
    if (!filters.q.split(/\s+/).every((word) => haystack.includes(word))) return false;
  }
  return true;
}

function sortJobs(entries, sort) {
  const byNewest = (a, b) => new Date(b.job.publishedAt || b.job.createdAt)
    - new Date(a.job.publishedAt || a.job.createdAt);
  if (sort === 'deadline') {
    return entries.sort((a, b) => {
      const da = a.job.deadline ? new Date(a.job.deadline).getTime() : Infinity;
      const db = b.job.deadline ? new Date(b.job.deadline).getTime() : Infinity;
      return da - db || byNewest(a, b);
    });
  }
  if (sort === 'salary') {
    const top = (job) => (job.salary && (job.salary.max ?? job.salary.min)) || 0;
    return entries.sort((a, b) => top(b.job) - top(a.job) || byNewest(a, b));
  }
  if (sort === 'match') {
    return entries.sort((a, b) => (b.match ? b.match.total : -1) - (a.match ? a.match.total : -1)
      || byNewest(a, b));
  }
  return entries.sort(byNewest);
}

async function listJobs(req, res, next) {
  try {
    const filters = validateJobQuery(req.query);
    const profile = await studentProfileFor(req.user);
    const jobs = await publishedJobsWithCompany();
    let entries = jobs
      .filter((job) => matchesFilters(job, filters))
      .map((job) => ({ job, match: profile ? computeMatch(profile, job) : null }));
    entries = sortJobs(entries, filters.sort);
    const total = entries.length;
    const start = (filters.page - 1) * filters.limit;
    const pageEntries = entries.slice(start, start + filters.limit);
    return res.json({
      success: true,
      jobs: pageEntries.map(({ job, match }) => publicJob(job, match || undefined)),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / filters.limit)),
      },
    });
  } catch (err) { return next(err); }
}

async function getJob(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid job id');
    }
    const found = await Job.findById(req.params.id);
    if (!found) throw new ApiError(404, 'Job not found');
    const job = plain(found);
    const isOwner = String(job.createdBy) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    const deadlinePassed = job.deadline && new Date(job.deadline).getTime() <= Date.now();
    const visible = job.status === 'published' && !deadlinePassed;
    if (!visible && !isOwner && !isAdmin) throw new ApiError(404, 'Job not found');
    if (!job.company || typeof job.company !== 'object' || !job.company.name) {
      job.company = await Company.findById(job.company);
    }
    const profile = await studentProfileFor(req.user);
    const match = profile ? computeMatch(profile, job) : null;
    return res.json({ success: true, job: publicJob(job, match || undefined) });
  } catch (err) { return next(err); }
}

module.exports = { listJobs, getJob };
