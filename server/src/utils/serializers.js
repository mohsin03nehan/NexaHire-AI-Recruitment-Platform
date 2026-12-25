const { computeProfileCompletion } = require('./profileCompletion');

function plain(doc) {
  if (!doc) return null;
  return typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
}

function publicProfile(profile) {
  const data = plain(profile);
  if (!data) return null;
  const { total, breakdown } = computeProfileCompletion(data);
  return {
    id: String(data._id),
    headline: data.headline || '',
    bio: data.bio || '',
    phone: data.phone || '',
    location: data.location || '',
    education: data.education || [],
    skills: data.skills || [],
    experience: data.experience || [],
    projects: data.projects || [],
    certifications: data.certifications || [],
    preferences: {
      jobTypes: [], locations: [], workModes: [], industries: [],
      ...(data.preferences || {}),
    },
    profileCompletion: total,
    completionBreakdown: breakdown,
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
}

function publicCompany(company) {
  const data = plain(company);
  if (!data) return null;
  const owner = data.owner && typeof data.owner === 'object' && data.owner.email
    ? { id: String(data.owner._id), name: data.owner.name, email: data.owner.email }
    : { id: data.owner ? String(data.owner) : null };
  return {
    id: String(data._id),
    owner,
    name: data.name,
    description: data.description || '',
    industry: data.industry || '',
    website: data.website || '',
    location: data.location || '',
    logo: data.logo || '',
    verificationStatus: data.verificationStatus,
    verifiedAt: data.verifiedAt || null,
    rejectionReason: data.rejectionReason || '',
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
}

function publicNotification(notification) {
  const data = plain(notification);
  if (!data) return null;
  return {
    id: String(data._id),
    type: data.type,
    title: data.title,
    message: data.message,
    link: data.link || '',
    isRead: data.isRead === true,
    metadata: data.metadata || null,
    createdAt: data.createdAt || null,
  };
}

function publicJob(job, match) {
  const data = plain(job);
  if (!data) return null;
  const company = data.company && typeof data.company === 'object' && data.company.name
    ? {
      id: String(data.company._id),
      name: data.company.name,
      industry: data.company.industry || '',
      location: data.company.location || '',
      logo: data.company.logo || '',
      verificationStatus: data.company.verificationStatus,
    }
    : { id: data.company ? String(data.company) : null };
  const result = {
    id: String(data._id),
    company,
    createdBy: data.createdBy ? String(data.createdBy._id || data.createdBy) : null,
    title: data.title,
    description: data.description || '',
    responsibilities: data.responsibilities || [],
    requiredSkills: data.requiredSkills || [],
    preferredSkills: data.preferredSkills || [],
    location: data.location || '',
    jobType: data.jobType,
    workMode: data.workMode,
    experienceLevel: data.experienceLevel,
    educationLevel: data.educationLevel || 'none',
    salary: {
      min: data.salary && data.salary.min !== undefined ? data.salary.min : null,
      max: data.salary && data.salary.max !== undefined ? data.salary.max : null,
      currency: (data.salary && data.salary.currency) || 'PKR',
    },
    deadline: data.deadline || null,
    status: data.status,
    publishedAt: data.publishedAt || null,
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
  if (match) result.match = match;
  return result;
}


// Resume metadata only: extractedText and storagePath never leave the API.
function publicResume(resume) {
  const data = plain(resume);
  if (!data) return null;
  return {
    id: String(data._id),
    originalName: data.originalName,
    mimeType: data.mimeType,
    size: data.size,
    version: data.version || 1,
    isPrimary: data.isPrimary === true,
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
}

function publicApplication(application, extras = {}) {
  const data = plain(application);
  if (!data) return null;
  const result = {
    id: String(data._id),
    job: extras.job || { id: data.job ? String(data.job._id || data.job) : null },
    student: extras.student || { id: data.student ? String(data.student._id || data.student) : null },
    resume: extras.resume !== undefined
      ? extras.resume
      : (data.resume ? { id: String(data.resume._id || data.resume) } : null),
    coverNote: data.coverNote || '',
    status: data.status,
    statusHistory: (data.statusHistory || []).map((entry) => ({
      status: entry.status,
      note: entry.note || '',
      changedBy: entry.changedBy ? String(entry.changedBy._id || entry.changedBy) : null,
      createdAt: entry.createdAt || null,
    })),
    matchScore: data.matchScore ?? null,
    matchBreakdown: data.matchBreakdown || null,
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
  if (extras.profileSnapshot !== undefined) result.profileSnapshot = extras.profileSnapshot;
  if (extras.profileSummary !== undefined) result.profileSummary = extras.profileSummary;
  return result;
}

module.exports = {
  publicProfile, publicCompany, publicNotification, publicJob, publicResume, publicApplication,
};
