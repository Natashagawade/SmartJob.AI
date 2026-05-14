/**
 * Placement Readiness Score Calculator
 *
 * Weights (must sum to 1.0):
 *   GitHub activity      – 0.25
 *   LeetCode progress    – 0.25
 *   CodeChef rating      – 0.15
 *   HackerRank badges    – 0.10
 *   Certifications       – 0.15
 *   LinkedIn strength    – 0.10
 */

const WEIGHTS = {
  github:        0.25,
  leetcode:      0.25,
  codechef:      0.15,
  hackerrank:    0.10,
  certification: 0.15,
  linkedin:      0.10,
};

/**
 * @param {Object} scores
 * @param {number} scores.githubScore        (0-100)
 * @param {number} scores.leetcodeScore      (0-100)
 * @param {number} scores.codechefScore      (0-100)
 * @param {number} scores.hackerrankScore    (0-100)
 * @param {number} scores.certificationScore (0-100) average completion %
 * @param {number} scores.linkedinScore      (0-100)
 * @returns {{ overallReadinessScore: number, breakdown: Object }}
 */
function calculateReadinessScore({
  githubScore       = 0,
  leetcodeScore     = 0,
  codechefScore     = 0,
  hackerrankScore   = 0,
  certificationScore = 0,
  linkedinScore     = 0,
} = {}) {
  // Clamp each to [0,100]
  const clamp = v => Math.min(Math.max(Number(v) || 0, 0), 100);

  const g  = clamp(githubScore);
  const lc = clamp(leetcodeScore);
  const cc = clamp(codechefScore);
  const hr = clamp(hackerrankScore);
  const ct = clamp(certificationScore);
  const li = clamp(linkedinScore);

  const overallReadinessScore = Math.round(
    g  * WEIGHTS.github        +
    lc * WEIGHTS.leetcode      +
    cc * WEIGHTS.codechef      +
    hr * WEIGHTS.hackerrank    +
    ct * WEIGHTS.certification +
    li * WEIGHTS.linkedin
  );

  const breakdown = {
    github:        { score: g,  weight: WEIGHTS.github,        contribution: Math.round(g  * WEIGHTS.github)  },
    leetcode:      { score: lc, weight: WEIGHTS.leetcode,      contribution: Math.round(lc * WEIGHTS.leetcode) },
    codechef:      { score: cc, weight: WEIGHTS.codechef,      contribution: Math.round(cc * WEIGHTS.codechef) },
    hackerrank:    { score: hr, weight: WEIGHTS.hackerrank,    contribution: Math.round(hr * WEIGHTS.hackerrank) },
    certification: { score: ct, weight: WEIGHTS.certification, contribution: Math.round(ct * WEIGHTS.certification) },
    linkedin:      { score: li, weight: WEIGHTS.linkedin,      contribution: Math.round(li * WEIGHTS.linkedin) },
  };

  return { overallReadinessScore, breakdown, weights: WEIGHTS };
}

/**
 * Compute average certification completion from an array of cert objects.
 * @param {Array<{completionPercentage: number}>} certifications
 * @returns {number} 0-100
 */
function certificationAvgScore(certifications = []) {
  if (!certifications.length) return 0;
  const avg = certifications.reduce((s, c) => s + (c.completionPercentage || 0), 0) / certifications.length;
  return Math.round(avg);
}

module.exports = { calculateReadinessScore, certificationAvgScore, WEIGHTS };
