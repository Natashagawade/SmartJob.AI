/**
 * ATS Score = 40% keyword match + 25% structure + 20% skills relevance + 15% experience/projects strength
 */
function calculateATSScore({ keywordMatchPercentage = 0, structureScore = 0, resumeText = '' }) {
  const kwScore  = keywordMatchPercentage;                                         // 0-100
  const strScore = structureScore;                                                 // 0-100

  // Skills relevance: ratio of tech keywords in resume vs 50 expected
  const techCount = (resumeText.match(/\b(python|java|javascript|typescript|react|node|sql|aws|docker|git|linux|css|html|c\+\+|mongodb|redis|kubernetes|angular|vue|spring|django|flask)\b/gi) || []).length;
  const skillScore = Math.min(techCount * 5, 100);

  // Experience strength: action verbs + numbers
  const actionCount = (resumeText.match(/\b(built|designed|led|developed|improved|created|deployed|reduced|increased|managed|automated|implemented)\b/gi) || []).length;
  const numCount    = (resumeText.match(/\d+%|\d+ years?|\d+\+/gi) || []).length;
  const expScore    = Math.min((actionCount * 6) + (numCount * 4), 100);

  const atsScore = Math.round(
    kwScore  * 0.40 +
    strScore * 0.25 +
    skillScore * 0.20 +
    expScore * 0.15
  );

  return { atsScore: Math.min(atsScore, 100), kwScore, strScore, skillScore, expScore };
}

module.exports = { calculateATSScore };
