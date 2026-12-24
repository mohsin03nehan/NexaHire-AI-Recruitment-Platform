const express = require('express');
const { protect, requireRole } = require('../middleware/auth');
const { getMyProfile, updateMyProfile } = require('../controllers/studentProfileController');
const { createCompany, getMyCompany, updateMyCompany } = require('../controllers/companyController');
const { listCompanies, verifyCompany, rejectCompany } = require('../controllers/adminCompanyController');
const { listMyNotifications, markNotificationRead } = require('../controllers/notificationController');

const studentRoutes = express.Router();
studentRoutes.use(protect, requireRole('student'));
studentRoutes.get('/profile', getMyProfile);
studentRoutes.put('/profile', updateMyProfile);
studentRoutes.patch('/profile', updateMyProfile);

const recruiterRoutes = express.Router();
recruiterRoutes.use(protect, requireRole('recruiter'));
recruiterRoutes.post('/company', createCompany);
recruiterRoutes.get('/company', getMyCompany);
recruiterRoutes.put('/company', updateMyCompany);
recruiterRoutes.patch('/company', updateMyCompany);

const adminRoutes = express.Router();
adminRoutes.use(protect, requireRole('admin'));
adminRoutes.get('/companies', listCompanies);
adminRoutes.patch('/companies/:id/verify', verifyCompany);
adminRoutes.patch('/companies/:id/reject', rejectCompany);

const notificationRoutes = express.Router();
notificationRoutes.use(protect);
notificationRoutes.get('/', listMyNotifications);
notificationRoutes.patch('/:id/read', markNotificationRead);

module.exports = { studentRoutes, recruiterRoutes, adminRoutes, notificationRoutes };
