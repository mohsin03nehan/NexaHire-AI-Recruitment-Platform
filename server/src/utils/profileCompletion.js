// Transparent profile completion: fixed, documented weights that always sum
// to 100. The breakdown is returned to the client so the UI can explain
// exactly which sections earned points. No hidden or invented numbers.
const WEIGHTS = {
  basic: 25, // headline 8 + bio 7 + phone 5 + location 5
  education: 20, // at least one complete education entry
  skills: 20, // scaled: 8+ skills earns full points
  experienceProjects: 20, // experience 8 + projects 8 + certifications 4
  preferences: 15, // jobTypes/locations/workModes/industries, proportional
};
const SKILLS_FOR_FULL_POINTS = 8;

function filled(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function computeProfileCompletion(profile = {}) {
  const breakdown = [];

  const basicParts = [
    ['headline', 8], ['bio', 7], ['phone', 5], ['location', 5],
  ];
  const basicEarned = basicParts.reduce(
    (sum, [field, points]) => sum + (filled(profile[field]) ? points : 0), 0);
  breakdown.push({
    key: 'basic', label: 'Basic information', earned: basicEarned, max: WEIGHTS.basic,
    hint: 'Add a headline, bio, phone and location',
  });

  const education = Array.isArray(profile.education) ? profile.education : [];
  const hasCompleteEducation = education.some((e) => e && filled(e.degree) && filled(e.institution));
  const educationEarned = hasCompleteEducation ? WEIGHTS.education : (education.length ? 10 : 0);
  breakdown.push({
    key: 'education', label: 'Education', earned: educationEarned, max: WEIGHTS.education,
    hint: 'Add at least one degree with its institution',
  });

  const skills = Array.isArray(profile.skills) ? profile.skills : [];
  const skillsEarned = Math.round(
    Math.min(skills.length / SKILLS_FOR_FULL_POINTS, 1) * WEIGHTS.skills);
  breakdown.push({
    key: 'skills', label: 'Skills', earned: skillsEarned, max: WEIGHTS.skills,
    hint: `List ${SKILLS_FOR_FULL_POINTS} or more skills for full points`,
  });

  const experience = Array.isArray(profile.experience) ? profile.experience : [];
  const projects = Array.isArray(profile.projects) ? profile.projects : [];
  const certifications = Array.isArray(profile.certifications) ? profile.certifications : [];
  const experienceProjectsEarned =
    (experience.length ? 8 : 0) + (projects.length ? 8 : 0) + (certifications.length ? 4 : 0);
  breakdown.push({
    key: 'experienceProjects', label: 'Experience, projects and certifications',
    earned: experienceProjectsEarned, max: WEIGHTS.experienceProjects,
    hint: 'Add experience (8), a project (8) and a certification (4)',
  });

  const prefs = profile.preferences || {};
  const prefGroups = ['jobTypes', 'locations', 'workModes', 'industries'];
  const filledGroups = prefGroups.filter(
    (key) => Array.isArray(prefs[key]) && prefs[key].length > 0).length;
  const preferencesEarned = Math.round((filledGroups / prefGroups.length) * WEIGHTS.preferences);
  breakdown.push({
    key: 'preferences', label: 'Job preferences', earned: preferencesEarned, max: WEIGHTS.preferences,
    hint: 'Set job types, locations, work modes and industries',
  });

  const total = breakdown.reduce((sum, part) => sum + part.earned, 0);
  return { total: Math.max(0, Math.min(100, total)), breakdown, weights: WEIGHTS };
}

module.exports = { computeProfileCompletion, WEIGHTS, SKILLS_FOR_FULL_POINTS };
