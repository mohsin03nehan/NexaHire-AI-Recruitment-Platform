const express = require('express');
const multer = require('multer');
const { protect, requireRole } = require('../middleware/auth');
const ApiError = require('../utils/apiError');
const {
  uploadResume, listMyResumes, setPrimaryResume, deleteResume, downloadResume,
  MAX_RESUME_BYTES,
} = require('../controllers/resumeController');
const {
  applyToJob, listMyApplications, getMyApplication, withdrawApplication,
  listJobApplications, updateApplicationStatus,
} = require('../controllers/applicationController');

// Memory storage: the controller validates magic bytes before anything is
// written to private disk storage. 5MB hard limit at the multer layer.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_BYTES, files: 1 },
  fileFilter(req, file, cb) {
    const name = String(file.originalname || '').toLowerCase();
    if (file.mimetype !== 'application/pdf' || !name.endsWith('.pdf')) {
      return cb(new ApiError(400, 'Only PDF resumes are accepted'));
    }
    return cb(null, true);
  },
});

function handleUpload(req, res, next) {
  upload.single('resume')(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(400, 'Resume must be 5MB or smaller'));
    }
    if (err) return next(err);
    return next();
  });
}

// Mounted under /api/student.
const studentApplicationRoutes = express.Router();
studentApplicationRoutes.use(protect, requireRole('student'));
studentApplicationRoutes.post('/resumes', handleUpload, uploadResume);
studentApplicationRoutes.get('/resumes', listMyResumes);
studentApplicationRoutes.patch('/resumes/:id/primary', setPrimaryResume);
studentApplicationRoutes.delete('/resumes/:id', deleteResume);
studentApplicationRoutes.post('/applications', applyToJob);
studentApplicationRoutes.get('/applications', listMyApplications);
studentApplicationRoutes.get('/applications/:id', getMyApplication);
studentApplicationRoutes.patch('/applications/:id/withdraw', withdrawApplication);

// Mounted under /api/recruiter.
const recruiterApplicationRoutes = express.Router();
recruiterApplicationRoutes.use(protect, requireRole('recruiter'));
recruiterApplicationRoutes.get('/jobs/:jobId/applications', listJobApplications);
recruiterApplicationRoutes.patch('/applications/:id/status', updateApplicationStatus);

// Mounted under /api/resumes. Any signed-in role may attempt; the
// controller authorizes owner/admin/applicant-recruiter only.
const resumeDownloadRoutes = express.Router();
resumeDownloadRoutes.use(protect);
resumeDownloadRoutes.get('/:id/download', downloadResume);

module.exports = {
  studentApplicationRoutes, recruiterApplicationRoutes, resumeDownloadRoutes,
};
