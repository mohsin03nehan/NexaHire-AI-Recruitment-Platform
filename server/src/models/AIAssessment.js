const mongoose = require('mongoose');
const aiAssessmentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['resume_analysis', 'skill_gap'], required: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
  result: { type: mongoose.Schema.Types.Mixed, required: true },
  provider: String,
  model: String,
}, { timestamps: true });
module.exports = mongoose.models.AIAssessment || mongoose.model('AIAssessment', aiAssessmentSchema);
