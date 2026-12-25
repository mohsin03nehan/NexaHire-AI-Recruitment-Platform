const express = require('express');
const { protect, requireRole } = require('../middleware/auth');
const {
  createJob, listMyJobs, getMyJob, updateMyJob, publishJob, closeJob, deleteJob,
} = require('../controllers/recruiterJobController');
const { listJobs, getJob } = require('../controllers/jobController');

// Recruiter job management, mounted under /api/recruiter.
const recruiterJobRoutes = express.Router();
recruiterJobRoutes.use(protect, requireRole('recruiter'));
recruiterJobRoutes.post('/jobs', createJob);
recruiterJobRoutes.get('/jobs', listMyJobs);
recruiterJobRoutes.get('/jobs/:id', getMyJob);
recruiterJobRoutes.put('/jobs/:id', updateMyJob);
recruiterJobRoutes.patch('/jobs/:id', updateMyJob);
recruiterJobRoutes.patch('/jobs/:id/publish', publishJob);
recruiterJobRoutes.patch('/jobs/:id/close', closeJob);
recruiterJobRoutes.delete('/jobs/:id', deleteJob);

// Signed-in job browsing, mounted under /api/jobs. Students receive match
// scores; recruiters/admins can open a published job (owner/admin also
// drafts and closed jobs) through the detail route.
const jobRoutes = express.Router();
jobRoutes.use(protect);
jobRoutes.get('/', listJobs);
jobRoutes.get('/:id', getJob);

module.exports = { recruiterJobRoutes, jobRoutes };
