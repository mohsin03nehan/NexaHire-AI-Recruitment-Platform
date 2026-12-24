const mongoose = require('mongoose');
const resumeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalName: { type: String, required: true },
  fileName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  storagePath: { type: String, required: true },
  extractedText: { type: String, select: false },
  version: { type: Number, default: 1 },
  isPrimary: { type: Boolean, default: false },
}, { timestamps: true });
module.exports = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
