const { extractKeywords } = require('./jdComparator');

/**
 * Match resume keywords against JD keywords.
 * Returns { matchedKeywords, missingKeywords, keywordMatchPercentage }
 */
function matchKeywords(resumeText = '', jdKeywords = []) {
  const resumeKws = new Set(extractKeywords(resumeText));
  const matched  = jdKeywords.filter(k => resumeKws.has(k));
  const missing  = jdKeywords.filter(k => !resumeKws.has(k));
  const pct      = jdKeywords.length ? Math.round((matched.length / jdKeywords.length) * 100) : 0;
  return { matchedKeywords: matched, missingKeywords: missing, keywordMatchPercentage: pct };
}

module.exports = { matchKeywords };
