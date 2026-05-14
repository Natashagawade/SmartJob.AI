/**
 * LinkedIn Profile Evaluator
 * Evaluates a manually entered LinkedIn headline and skills list.
 * Returns missingKeywords, profileStrengthEstimate, visibilityScore, linkedinScore.
 */

// High-value keywords for engineering/placement profiles
const HIGH_VALUE_KEYWORDS = [
  'software engineer', 'full stack', 'backend', 'frontend', 'machine learning',
  'data science', 'artificial intelligence', 'cloud', 'aws', 'azure', 'gcp',
  'devops', 'python', 'java', 'javascript', 'node', 'react', 'angular',
  'docker', 'kubernetes', 'system design', 'open source', 'github',
  'problem solving', 'competitive programming', 'intern', 'fresher',
  'placement', 'sap', 'cybersecurity', 'blockchain', 'flutter', 'android',
];

const STRENGTH_LEVELS = {
  BEGINNER:     { label: 'Beginner',     minScore: 0  },
  INTERMEDIATE: { label: 'Intermediate', minScore: 30 },
  STRONG:       { label: 'Strong',       minScore: 55 },
  ALL_STAR:     { label: 'All-Star',     minScore: 80 },
};

/**
 * @param {string} headline  - User's LinkedIn headline
 * @param {string[]} skills  - User's listed skills array
 * @param {string} summary   - About section text (optional)
 */
function evaluateLinkedin({ headline = '', skills = [], summary = '' }) {
  const combinedText = `${headline} ${skills.join(' ')} ${summary}`.toLowerCase();

  const presentKeywords = HIGH_VALUE_KEYWORDS.filter(kw => combinedText.includes(kw));
  const missingKeywords = HIGH_VALUE_KEYWORDS
    .filter(kw => !combinedText.includes(kw))
    .slice(0, 10); // top 10 suggestions

  // Base scoring
  let score = 0;
  score += Math.min(presentKeywords.length * 4, 40);  // keyword richness – max 40
  score += headline.length > 20 ? 15 : (headline.length > 8 ? 8 : 0); // headline quality
  score += skills.length >= 10 ? 20 : skills.length * 2;               // skills count – max 20
  score += summary.length > 150 ? 20 : Math.round(summary.length / 10); // summary depth

  const visibilityScore  = Math.min(score, 100);
  const strengthEstimate = getStrengthLabel(visibilityScore);
  const linkedinScore    = visibilityScore;

  return {
    missingKeywords,
    strengthEstimate,
    visibilityScore,
    linkedinScore,
    presentKeywords,
  };
}

function getStrengthLabel(score) {
  if (score >= STRENGTH_LEVELS.ALL_STAR.minScore)     return STRENGTH_LEVELS.ALL_STAR.label;
  if (score >= STRENGTH_LEVELS.STRONG.minScore)       return STRENGTH_LEVELS.STRONG.label;
  if (score >= STRENGTH_LEVELS.INTERMEDIATE.minScore) return STRENGTH_LEVELS.INTERMEDIATE.label;
  return STRENGTH_LEVELS.BEGINNER.label;
}

module.exports = { evaluateLinkedin };
