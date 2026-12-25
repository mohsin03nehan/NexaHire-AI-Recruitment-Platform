const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { dbStatus } = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const { studentRoutes, recruiterRoutes, adminRoutes, notificationRoutes } = require('./routes/coreRoutes');
const { recruiterJobRoutes, jobRoutes } = require('./routes/jobRoutes');
const {
  studentApplicationRoutes, recruiterApplicationRoutes, resumeDownloadRoutes,
} = require('./routes/applicationRoutes');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',').map((o) => o.trim()).filter(Boolean);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());

app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later' },
}));

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    db: dbStatus(),
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/student', studentApplicationRoutes);
app.use('/api/recruiter', recruiterRoutes);
app.use('/api/recruiter', recruiterJobRoutes);
app.use('/api/recruiter', recruiterApplicationRoutes);
app.use('/api/resumes', resumeDownloadRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
