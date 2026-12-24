const mongoose = require('mongoose');
// Schema kept for SRS/SDD consistency. Interview Practice UI/routes are Future Scope.
const interviewSessionSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: String,
  questions: [String],
  answers: [String],
  evaluation: { type: mongoose.Schema.Types.Mixed },
  score: { type: Number, min: 0, max: 100 },
  status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
}, { timestamps: true });
module.exports = mongoose.models.InterviewSession || mongoose.model('InterviewSession', interviewSessionSchema);
