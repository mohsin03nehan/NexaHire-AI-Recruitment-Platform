const mongoose = require('mongoose');
const normalizeSkills = require('../utils/normalizeSkills');
const jobSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, required: true, maxlength: 8000 },
  responsibilities: [String],
  requiredSkills: { type: [String], default: [], set: normalizeSkills },
  preferredSkills: { type: [String], default: [], set: normalizeSkills },
  location: { type: String, trim: true },
  jobType: { type: String, enum: ['full-time', 'part-time', 'internship', 'contract'], default: 'full-time' },
  workMode: { type: String, enum: ['onsite', 'remote', 'hybrid'], default: 'onsite' },
  experienceLevel: { type: String, enum: ['entry', 'junior', 'mid', 'senior'], default: 'entry' },
  educationLevel: { type: String, trim: true },
  salary: { min: Number, max: Number, currency: { type: String, default: 'PKR' } },
  deadline: Date,
  status: { type: String, enum: ['draft', 'published', 'closed'], default: 'draft' },
  publishedAt: Date,
}, { timestamps: true });
jobSchema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.models.Job || mongoose.model('Job', jobSchema);
