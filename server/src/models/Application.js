const mongoose = require('mongoose');
const statusHistorySchema = new mongoose.Schema({
  status: { type: String, required: true },
  note: String,
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });
const applicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
  coverNote: { type: String, maxlength: 2000 },
  status: { type: String, enum: ['applied', 'shortlisted', 'interview', 'rejected', 'hired', 'withdrawn'], default: 'applied' },
  statusHistory: [statusHistorySchema],
  matchScore: { type: Number, min: 0, max: 100 },
  matchBreakdown: { type: mongoose.Schema.Types.Mixed },
  profileSnapshot: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });
applicationSchema.index({ job: 1, student: 1 }, { unique: true });
module.exports = mongoose.models.Application || mongoose.model('Application', applicationSchema);
