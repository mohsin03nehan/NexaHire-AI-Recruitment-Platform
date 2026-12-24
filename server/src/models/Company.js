const mongoose = require('mongoose');
const companySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 3000 },
  industry: { type: String, trim: true },
  website: { type: String, trim: true },
  location: { type: String, trim: true },
  logo: { type: String, trim: true },
  verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date,
  rejectionReason: String,
}, { timestamps: true });
module.exports = mongoose.models.Company || mongoose.model('Company', companySchema);
