const mongoose = require('mongoose');
const Company = require('../models/Company');
const ApiError = require('../utils/apiError');
const { validateRejectReason } = require('../validators/coreValidators');
const { publicCompany } = require('../utils/serializers');
const { writeAudit, notifyUser } = require('../services/auditNotifyService');

const STATUSES = ['pending', 'verified', 'rejected'];

async function listCompanies(req, res, next) {
  try {
    const { status } = req.query;
    if (status !== undefined && !STATUSES.includes(status)) {
      throw new ApiError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    }
    let query = Company.find(status ? { verificationStatus: status } : {});
    if (query && typeof query.populate === 'function') query = query.populate('owner', 'name email role');
    if (query && typeof query.sort === 'function') query = query.sort({ createdAt: -1 });
    const companies = await query;
    return res.json({ success: true, companies: companies.map(publicCompany) });
  } catch (err) { return next(err); }
}

async function findCompanyOr404(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid company id');
  }
  const company = await Company.findById(id);
  if (!company) throw new ApiError(404, 'Company not found');
  return company;
}

async function verifyCompany(req, res, next) {
  try {
    const company = await findCompanyOr404(req.params.id);
    if (company.verificationStatus === 'verified') {
      throw new ApiError(409, 'This company is already verified');
    }
    const previousStatus = company.verificationStatus;
    company.verificationStatus = 'verified';
    company.verifiedBy = req.user._id;
    company.verifiedAt = new Date();
    company.rejectionReason = '';
    await company.save();

    await writeAudit({
      actor: req.user._id, action: 'company.verified', entityType: 'Company',
      entityId: company._id,
      details: { name: company.name, owner: String(company.owner), previousStatus, newStatus: 'verified' },
    });
    await notifyUser({
      user: company.owner, type: 'company_verified',
      title: 'Company verified',
      message: `${company.name} is verified. You can publish jobs once job posting opens.`,
      link: '/recruiter/company',
      metadata: { companyId: String(company._id) },
    });
    return res.json({ success: true, company: publicCompany(company) });
  } catch (err) { return next(err); }
}

async function rejectCompany(req, res, next) {
  try {
    const reason = validateRejectReason(req.body);
    const company = await findCompanyOr404(req.params.id);
    if (company.verificationStatus === 'rejected') {
      throw new ApiError(409, 'This company is already rejected');
    }
    const previousStatus = company.verificationStatus;
    company.verificationStatus = 'rejected';
    company.rejectionReason = reason;
    company.verifiedBy = undefined;
    company.verifiedAt = undefined;
    await company.save();

    await writeAudit({
      actor: req.user._id, action: 'company.rejected', entityType: 'Company',
      entityId: company._id,
      details: { name: company.name, owner: String(company.owner), previousStatus, newStatus: 'rejected', reason },
    });
    await notifyUser({
      user: company.owner, type: 'company_rejected',
      title: 'Company verification rejected',
      message: `${company.name} was not verified. Reason: ${reason}`,
      link: '/recruiter/company',
      metadata: { companyId: String(company._id), reason },
    });
    return res.json({ success: true, company: publicCompany(company) });
  } catch (err) { return next(err); }
}

module.exports = { listCompanies, verifyCompany, rejectCompany };
