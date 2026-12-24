const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'recruiter', 'admin'], required: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.models.User || mongoose.model('User', userSchema);
