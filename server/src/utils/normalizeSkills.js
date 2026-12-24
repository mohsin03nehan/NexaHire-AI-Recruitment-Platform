function normalizeSkills(skills = []) {
  if (!Array.isArray(skills)) return [];
  const seen = new Set();
  const result = [];
  for (const skill of skills) {
    const clean = String(skill).trim().toLowerCase();
    if (clean && !seen.has(clean)) { seen.add(clean); result.push(clean); }
  }
  return result;
}
module.exports = normalizeSkills;
