const Company = require('../models/Company');
const ApiError = require('../utils/apiError');
const { validateCompany } = require('../validators/coreValidators');
const { publicCompany } = require('../utils/serializers');
const { writeAudit, notifyAdmins } = require('../services/auditNotifyService');

async function createCompany(req, res, next) {
  try {
    const data = validateCompany(req.body);
    const existing = await Company.findOne({ owner: req.user._id });
    if (existing) {
      throw new ApiError(409, 'You already have a company profile. Edit it instead');
    }
    let company;
    try {
      company = await Company.create({ ...data, owner: req.user._id, verificationStatus: 'pending' });
    } catch (err) {
      if (err.code === 11000) {
        throw new ApiError(409, 'You already have a company profile. Edit it instead');
      }
      throw err;
    }
    await writeAudit({
      actor: req.user._id, action: 'company.created', entityType: 'Company',
      entityId: company._id, details: { name: company.name, verificationStatus: 'pending' },
    });
    await notifyAdmins({
      type: 'company_pending_verification',
      title: 'Company waiting for verification',
      message: `${company.name} registered and is waiting for admin verification.`,
      link: '/admin/companies',
      metadata: { companyId: String(company._id) },
    });
    return res.status(201).json({ success: true, company: publicCompany(company) });
  } catch (err) { return next(err); }
}

async function getMyCompany(req, res, next) {
  try {
    const company = await Company.findOne({ owner: req.user._id });
    return res.json({ success: true, company: company ? publicCompany(company) : null });
  } catch (err) { return next(err); }
}

// Verification-reset rule (documented decision): a verified company that
// changes its core identity (name or website) returns to pending and must
// be re-verified; a rejected company that edits is resubmitted as pending.
// Other edits keep the current status. Every reset/resubmit is audited and
// admins are notified.
async function updateMyCompany(req, res, next) {
  try {
    const data = validateCompany(req.body, { partial: true });
    const company = await Company.findOne({ owner: req.user._id });
    if (!company) throw new ApiError(404, 'Register your company first');

    const previousStatus = company.verificationStatus;
    const identityChanged =
      (data.name !== undefined && data.name !== company.name) ||
      (data.website !== undefined && (data.website || '') !== (company.website || ''));

    Object.assign(company, data);
    let verificationReset = false;
    if (previousStatus === 'verified' && identityChanged) {
      company.verificationStatus = 'pending';
      company.verifiedBy = undefined;
      company.verifiedAt = undefined;
      verificationReset = true;
    } else if (previousStatus === 'rejected') {
      company.verificationStatus = 'pending';
      company.rejectionReason = '';
      company.verifiedBy = undefined;
      company.verifiedAt = undefined;
      verificationReset = true;
    }
    await company.save();

    if (verificationReset) {
      await writeAudit({
        actor: req.user._id,
        action: previousStatus === 'rejected' ? 'company.resubmitted' : 'company.verification_reset',
        entityType: 'Company', entityId: company._id,
        details: { name: company.name, previousStatus, newStatus: 'pending', identityChanged },
      });
      await notifyAdmins({
        type: 'company_pending_verification',
        title: 'Company waiting for verification',
        message: `${company.name} ${previousStatus === 'rejected' ? 'was updated and resubmitted' : 'changed its identity details'} and needs verification again.`,
        link: '/admin/companies',
        metadata: { companyId: String(company._id) },
      });
    }

    return res.json({
      success: true,
      company: publicCompany(company),
      verificationReset,
      message: verificationReset
        ? 'Saved. Your company is pending verification again because its identity details changed or it was resubmitted.'
        : 'Company profile saved',
    });
  } catch (err) { return next(err); }
}

module.exports = { createCompany, getMyCompany, updateMyCompany };
