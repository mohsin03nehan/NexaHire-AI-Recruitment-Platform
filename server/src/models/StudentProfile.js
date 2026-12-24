const mongoose = require('mongoose');
const normalizeSkills = require('../utils/normalizeSkills');
const educationSchema = new mongoose.Schema({ degree: String, institution: String, field: String, startYear: Number, endYear: Number, grade: String }, { _id: false });
const experienceSchema = new mongoose.Schema({ title: String, company: String, location: String, startDate: Date, endDate: Date, current: { type: Boolean, default: false }, description: String }, { _id: false });
const projectSchema = new mongoose.Schema({ title: String, description: String, technologies: [String], link: String }, { _id: false });
const certificationSchema = new mongoose.Schema({ name: String, issuer: String, year: Number, link: String }, { _id: false });
const studentProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  headline: { type: String, trim: true, maxlength: 150 },
  bio: { type: String, trim: true, maxlength: 2000 },
  phone: { type: String, trim: true },
  location: { type: String, trim: true },
  education: [educationSchema],
  skills: { type: [String], default: [], set: normalizeSkills },
  experience: [experienceSchema],
  projects: [projectSchema],
  certifications: [certificationSchema],
  preferences: {
    jobTypes: [String], locations: [String], workModes: [String], industries: [String],
  },
  savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Job' }],
  profileCompletion: { type: Number, default: 0, min: 0, max: 100 },
}, { timestamps: true });
module.exports = mongoose.models.StudentProfile || mongoose.model('StudentProfile', studentProfileSchema);
