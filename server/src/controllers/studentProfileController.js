const StudentProfile = require('../models/StudentProfile');
const { validateProfileUpdate } = require('../validators/coreValidators');
const { computeProfileCompletion } = require('../utils/profileCompletion');
const { publicProfile } = require('../utils/serializers');

async function getOrCreateProfile(userId) {
  let profile = await StudentProfile.findOne({ user: userId });
  if (!profile) {
    try {
      profile = await StudentProfile.create({ user: userId, profileCompletion: 0 });
    } catch (err) {
      if (err.code !== 11000) throw err;
      profile = await StudentProfile.findOne({ user: userId });
    }
  }
  return profile;
}

async function getMyProfile(req, res, next) {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    return res.json({ success: true, profile: publicProfile(profile) });
  } catch (err) { return next(err); }
}

async function updateMyProfile(req, res, next) {
  try {
    const update = validateProfileUpdate(req.body);
    const profile = await getOrCreateProfile(req.user._id);
    for (const [field, value] of Object.entries(update)) {
      if (field === 'preferences') {
        profile.preferences = { ...(profile.preferences || {}), ...value };
      } else {
        profile[field] = value;
      }
    }
    profile.profileCompletion = computeProfileCompletion(profile).total;
    await profile.save();
    return res.json({ success: true, profile: publicProfile(profile) });
  } catch (err) { return next(err); }
}

module.exports = { getMyProfile, updateMyProfile };
