const mongoose = require('mongoose');
const Application = require('../models/Application');
const Job = require('../models/Job');
const Company = require('../models/Company');
const Resume = require('../models/Resume');
const StudentProfile = require('../models/StudentProfile');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { publicApplication, publicJob, publicResume, publicProfile } = require('../utils/serializers');
const { computeMatch } = require('../services/jobMatchingService');
const { writeAudit, notifyUser } = require('../services/auditNotifyService');
const {
  validateApply, validateStatusChange, validateWithdraw,
} = require('../validators/applicationValidators');

// Valid recruiter transitions. Terminal: hired, rejected, withdrawn.
// Every transition is a manual recruiter action — AI never auto-rejects.
const TRANSITIONS = Object.freeze({
  applied: ['shortlisted', 'rejected'],
  shortlisted: ['interview', 'rejected'],
  interview: ['hired', 'rejected'],
  hired: [],
  rejected: [],
  withdrawn: [],
});
const WITHDRAWABLE = ['applied', 'shortlisted', 'interview'];

function plain(doc) {
  return doc && typeof doc.toObject === 'function' ? doc.toObject() : doc;
}

async function jobWithCompany(jobDoc) {
  const job = plain(jobDoc);
  if (job && (!job.company || typeof job.company !== 'object' || !job.company.name)) {
    job.company = await Company.findById(job.company);
  }
  return job;
}

function profileSnapshot(user, profile) {
  const data = profile ? plain(profile) : {};
  return {
    name: user.name,
    email: user.email,
    headline: data.headline || '',
    bio: data.bio || '',
    phone: data.phone || '',
    location: data.location || '',
    education: data.education || [],
    skills: data.skills || [],
    experience: data.experience || [],
    projects: data.projects || [],
    certifications: data.certifications || [],
    preferences: data.preferences || {},
    profileCompletion: profile ? publicProfile(profile).profileCompletion : 0,
    capturedAt: new Date(),
  };
}

async function serializeForStudent(application) {
  const data = plain(application);
  const job = await jobWithCompany(await Job.findById(data.job));
  const resume = data.resume ? await Resume.findById(data.resume) : null;
  return publicApplication(data, {
    job: job ? publicJob(job) : { id: String(data.job) },
    resume: resume ? publicResume(resume) : null,
  });
}

async function applyToJob(req, res, next) {
  try {
    const { jobId, resumeId, coverNote } = validateApply(req.body);
    const jobDoc = await Job.findById(jobId);
    if (!jobDoc) throw new ApiError(404, 'Job not found');
    const job = await jobWithCompany(jobDoc);
    const deadlinePassed = job.deadline && new Date(job.deadline).getTime() <= Date.now();
    if (job.status !== 'published' || deadlinePassed) {
      throw new ApiError(400, 'This job is not open for applications');
    }
    const existing = await Application.findOne({ job: jobId, student: req.user._id });
    if (existing) throw new ApiError(409, 'You have already applied to this job');

    let resume = null;
    if (resumeId) {
      resume = await Resume.findById(resumeId);
      if (!resume || String(resume.student) !== String(req.user._id)) {
        throw new ApiError(404, 'Resume not found');
      }
    } else {
      // Default to the primary resume, else the newest version. Applying
      // without any resume is allowed; the UI prompts to upload one.
      const mine = await Resume.find({ student: req.user._id });
      resume = [...mine].sort((a, b) => (b.isPrimary === true) - (a.isPrimary === true)
        || (b.version || 0) - (a.version || 0))[0] || null;
    }

    const profile = await StudentProfile.findOne({ user: req.user._id });
    const match = computeMatch(profile ? plain(profile) : {}, job);
    let application;
    try {
      application = await Application.create({
        job: jobId,
        student: req.user._id,
        resume: resume ? resume._id : undefined,
        coverNote,
        status: 'applied',
        statusHistory: [{ status: 'applied', note: 'Application submitted', changedBy: req.user._id, createdAt: new Date() }],
        matchScore: match.total,
        matchBreakdown: match,
        profileSnapshot: profileSnapshot(req.user, profile),
      });
    } catch (err) {
      if (err.code === 11000) throw new ApiError(409, 'You have already applied to this job');
      throw err;
    }
    await writeAudit({
      actor: req.user._id, action: 'application.created', entityType: 'Application',
      entityId: application._id, details: { job: jobId, matchScore: match.total },
    });
    await notifyUser({
      user: job.createdBy,
      type: 'application.received',
      title: 'New application received',
      message: `${req.user.name} applied to ${job.title}.`,
      link: `/recruiter/jobs/${jobId}/applicants`,
      metadata: { applicationId: String(application._id), jobId },
    });
    return res.status(201).json({
      success: true,
      application: await serializeForStudent(application),
    });
  } catch (err) { return next(err); }
}

async function listMyApplications(req, res, next) {
  try {
    const applications = await Application.find({ student: req.user._id });
    const sorted = [...applications].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const result = [];
    for (const application of sorted) result.push(await serializeForStudent(application));
    return res.json({ success: true, applications: result });
  } catch (err) { return next(err); }
}

async function ownApplicationOr404(req) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid application id');
  }
  const application = await Application.findById(req.params.id);
  if (!application || String(application.student) !== String(req.user._id)) {
    throw new ApiError(404, 'Application not found');
  }
  return application;
}

async function getMyApplication(req, res, next) {
  try {
    const application = await ownApplicationOr404(req);
    const serialized = await serializeForStudent(application);
    serialized.profileSnapshot = plain(application).profileSnapshot || null;
    return res.json({ success: true, application: serialized });
  } catch (err) { return next(err); }
}

async function withdrawApplication(req, res, next) {
  try {
    const { note } = validateWithdraw(req.body);
    const application = await ownApplicationOr404(req);
    if (!WITHDRAWABLE.includes(application.status)) {
      throw new ApiError(409, `An application that is ${application.status} cannot be withdrawn`);
    }
    const previous = application.status;
    application.status = 'withdrawn';
    application.statusHistory = [...(application.statusHistory || []), {
      status: 'withdrawn', note: note || 'Withdrawn by student',
      changedBy: req.user._id, createdAt: new Date(),
    }];
    await application.save();
    const job = await Job.findById(application.job);
    await writeAudit({
      actor: req.user._id, action: 'application.withdrawn', entityType: 'Application',
      entityId: application._id, details: { previousStatus: previous },
    });
    if (job) {
      await notifyUser({
        user: job.createdBy,
        type: 'application.withdrawn',
        title: 'Application withdrawn',
        message: `${req.user.name} withdrew their application for ${job.title}.`,
        link: `/recruiter/jobs/${job._id}/applicants`,
        metadata: { applicationId: String(application._id) },
      });
    }
    return res.json({ success: true, application: await serializeForStudent(application) });
  } catch (err) { return next(err); }
}

async function listJobApplications(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.jobId)) {
      throw new ApiError(400, 'Invalid job id');
    }
    const jobDoc = await Job.findById(req.params.jobId);
    if (!jobDoc || String(jobDoc.createdBy) !== String(req.user._id)) {
      throw new ApiError(404, 'Job not found');
    }
    const job = await jobWithCompany(jobDoc);
    const applications = await Application.find({ job: req.params.jobId });
    const sorted = [...applications].sort(
      (a, b) => (b.matchScore || 0) - (a.matchScore || 0)
        || new Date(a.createdAt) - new Date(b.createdAt));
    const result = [];
    for (const application of sorted) {
      const data = plain(application);
      const student = await User.findById(data.student);
      const profile = await StudentProfile.findOne({ user: data.student });
      const resume = data.resume ? await Resume.findById(data.resume) : null;
      const snapshot = data.profileSnapshot || {};
      result.push(publicApplication(data, {
        job: publicJob(job),
        student: student
          ? { id: String(student._id), name: student.name, email: student.email }
          : { id: String(data.student) },
        resume: resume ? publicResume(resume) : null,
        profileSummary: {
          headline: snapshot.headline || (profile ? plain(profile).headline || '' : ''),
          location: snapshot.location || '',
          skills: snapshot.skills || [],
          profileCompletion: snapshot.profileCompletion ?? null,
        },
      }));
    }
    return res.json({ success: true, job: publicJob(job), applications: result });
  } catch (err) { return next(err); }
}

async function updateApplicationStatus(req, res, next) {
  try {
    const { status, note } = validateStatusChange(req.body);
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid application id');
    }
    const application = await Application.findById(req.params.id);
    if (!application) throw new ApiError(404, 'Application not found');
    const job = await Job.findById(application.job);
    if (!job || String(job.createdBy) !== String(req.user._id)) {
      throw new ApiError(404, 'Application not found');
    }
    const allowed = TRANSITIONS[application.status] || [];
    if (!allowed.includes(status)) {
      throw new ApiError(
        409,
        `Cannot move an application from ${application.status} to ${status}`,
      );
    }
    const previous = application.status;
    application.status = status;
    application.statusHistory = [...(application.statusHistory || []), {
      status, note: note || '', changedBy: req.user._id, createdAt: new Date(),
    }];
    await application.save();
    await writeAudit({
      actor: req.user._id, action: 'application.status_changed',
      entityType: 'Application', entityId: application._id,
      details: { previousStatus: previous, newStatus: status },
    });
    await notifyUser({
      user: application.student,
      type: 'application.status_changed',
      title: 'Application update',
      message: `Your application for ${job.title} is now ${status}.`,
      link: `/student/applications/${application._id}`,
      metadata: { applicationId: String(application._id), status },
    });
    const student = await User.findById(application.student);
    const resume = application.resume ? await Resume.findById(application.resume) : null;
    return res.json({
      success: true,
      application: publicApplication(application, {
        job: publicJob(await jobWithCompany(job)),
        student: student
          ? { id: String(student._id), name: student.name, email: student.email }
          : { id: String(application.student) },
        resume: resume ? publicResume(resume) : null,
      }),
    });
  } catch (err) { return next(err); }
}

module.exports = {
  applyToJob, listMyApplications, getMyApplication, withdrawApplication,
  listJobApplications, updateApplicationStatus, TRANSITIONS,
};
