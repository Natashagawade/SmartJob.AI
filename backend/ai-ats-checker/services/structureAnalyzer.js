const REQUIRED_SECTIONS = ['summary','skills','projects','experience','certifications'];

/**
 * Detect which standard resume sections are present / missing.
 * Returns { presentSections, missingSections, structureScore }
 */
function analyzeStructure(text = '') {
  const lower = text.toLowerCase();
  const present = REQUIRED_SECTIONS.filter(s => lower.includes(s));
  const missing = REQUIRED_SECTIONS.filter(s => !lower.includes(s));
  const structureScore = Math.round((present.length / REQUIRED_SECTIONS.length) * 100);
  return { presentSections: present, missingSections: missing, structureScore };
}

module.exports = { analyzeStructure };
