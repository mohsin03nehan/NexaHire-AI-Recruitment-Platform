const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Resume = require('../models/Resume');
const Application = require('../models/Application');
const Job = require('../models/Job');
const ApiError = require('../utils/apiError');
const { publicResume } = require('../utils/serializers');
const { writeAudit } = require('../services/auditNotifyService');
const {
  ensureUploadDir, randomFileName, resolveStoredFile, extractPdfText,
} = require('../services/resumeStorageService');

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

function plain(doc) {
  return doc && typeof doc.toObject === 'function' ? doc.toObject() : doc;
}

function isPdfUpload(file) {
  const name = String(file.originalname || '').toLowerCase();
  const mimeOk = file.mimetype === 'application/pdf';
  const extOk = name.endsWith('.pdf');
  const magicOk = file.buffer && file.buffer.length >= 5
    && file.buffer.subarray(0, 5).toString('latin1') === '%PDF-';
  return mimeOk && extOk && magicOk;
}

async function ownResumes(studentId) {
  const resumes = await Resume.find({ student: studentId });
  return [...resumes].sort((a, b) => (b.version || 0) - (a.version || 0)
    || new Date(b.createdAt) - new Date(a.createdAt));
}

async function uploadResume(req, res, next) {
  let writtenPath = null;
  try {
    if (!req.file) throw new ApiError(400, 'Choose a PDF resume to upload');
    if (!isPdfUpload(req.file)) {
      throw new ApiError(400, 'Only PDF resumes are accepted');
    }
    const existing = await ownResumes(req.user._id);
    const version = existing.reduce((max, r) => Math.max(max, r.version || 0), 0) + 1;
    const fileName = randomFileName();
    const dir = ensureUploadDir();
    writtenPath = path.join(dir, fileName);
    fs.writeFileSync(writtenPath, req.file.buffer);
    const extractedText = await extractPdfText(req.file.buffer);
    const resume = await Resume.create({
      student: req.user._id,
      originalName: path.basename(String(req.file.originalname)).slice(0, 255),
      fileName,
      mimeType: 'application/pdf',
      size: req.file.size,
      storagePath: fileName,
      extractedText,
      version,
      // First resume becomes primary automatically.
      isPrimary: existing.length === 0,
    });
    await writeAudit({
      actor: req.user._id, action: 'resume.uploaded', entityType: 'Resume',
      entityId: resume._id, details: { version },
    });
    return res.status(201).json({ success: true, resume: publicResume(resume) });
  } catch (err) {
    if (writtenPath) fs.rmSync(writtenPath, { force: true });
    return next(err);
  }
}

async function listMyResumes(req, res, next) {
  try {
    const resumes = await ownResumes(req.user._id);
    return res.json({ success: true, resumes: resumes.map(publicResume) });
  } catch (err) { return next(err); }
}

async function ownResumeOr404(req) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid resume id');
  }
  const resume = await Resume.findById(req.params.id);
  if (!resume || String(resume.student) !== String(req.user._id)) {
    throw new ApiError(404, 'Resume not found');
  }
  return resume;
}

async function setPrimaryResume(req, res, next) {
  try {
    const resume = await ownResumeOr404(req);
    const all = await Resume.find({ student: req.user._id });
    for (const item of all) {
      const shouldBePrimary = String(item._id) === String(resume._id);
      if (item.isPrimary !== shouldBePrimary) {
        item.isPrimary = shouldBePrimary;
        await item.save();
      }
    }
    resume.isPrimary = true;
    return res.json({ success: true, resume: publicResume(resume) });
  } catch (err) { return next(err); }
}

async function deleteResume(req, res, next) {
  try {
    const resume = await ownResumeOr404(req);
    // Decision: a resume attached to any application cannot be deleted, so
    // the application record the recruiter reviewed stays intact.
    const attached = await Application.find({ resume: resume._id });
    if (attached.length > 0) {
      throw new ApiError(409, 'This resume is attached to an application and cannot be deleted');
    }
    const filePath = resolveStoredFile(resume.fileName);
    if (filePath) fs.rmSync(filePath, { force: true });
    if (typeof Resume.deleteOne === 'function') {
      await Resume.deleteOne({ _id: resume._id });
    }
    await writeAudit({
      actor: req.user._id, action: 'resume.deleted', entityType: 'Resume',
      entityId: resume._id, details: { version: resume.version },
    });
    // If the primary was deleted, promote the newest remaining version.
    if (resume.isPrimary) {
      const remaining = await ownResumes(req.user._id);
      const nextPrimary = remaining.find((r) => String(r._id) !== String(resume._id));
      if (nextPrimary && !nextPrimary.isPrimary) {
        nextPrimary.isPrimary = true;
        await nextPrimary.save();
      }
    }
    return res.json({ success: true, message: 'Resume deleted' });
  } catch (err) { return next(err); }
}

// Authorized download only: owning student, admin, or a recruiter who owns
// a job this student applied to with this exact resume attached.
async function downloadResume(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid resume id');
    }
    const found = await Resume.findById(req.params.id);
    if (!found) throw new ApiError(404, 'Resume not found');
    const resume = plain(found);
    let allowed = String(resume.student) === String(req.user._id)
      || req.user.role === 'admin';
    if (!allowed && req.user.role === 'recruiter') {
      const applications = await Application.find({ resume: resume._id });
      for (const application of applications) {
        const job = await Job.findById(application.job);
        if (job && String(job.createdBy) === String(req.user._id)) {
          allowed = true;
          break;
        }
      }
    }
    if (!allowed) throw new ApiError(403, 'You do not have access to this resume');
    const filePath = resolveStoredFile(resume.fileName);
    if (!filePath || !fs.existsSync(filePath)) {
      throw new ApiError(404, 'Resume file not found');
    }
    const safeName = path.basename(String(resume.originalName || 'resume.pdf'))
      .replace(/[^a-zA-Z0-9._ -]/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return fs.createReadStream(filePath).pipe(res);
  } catch (err) { return next(err); }
}

module.exports = {
  uploadResume, listMyResumes, setPrimaryResume, deleteResume, downloadResume,
  MAX_RESUME_BYTES,
};
