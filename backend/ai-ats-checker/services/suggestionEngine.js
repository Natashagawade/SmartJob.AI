/**
 * Generate actionable improvement suggestions based on analysis results.
 */
function generateSuggestions({ missingKeywords = [], missingSections = [], keywordMatchPercentage = 0, resumeText = '' }) {
  const suggestions = [];

  if (missingKeywords.length > 0) {
    suggestions.push(`Add these missing keywords to your resume: ${missingKeywords.slice(0, 6).join(', ')}.`);
  }
  if (keywordMatchPercentage < 50) {
    suggestions.push('Your keyword match is below 50%. Tailor your resume more closely to the job description.');
  }
  missingSections.forEach(sec => {
    const map = {
      summary:        'Add a professional summary at the top to introduce yourself and highlight your value.',
      skills:         'Add a dedicated Skills section listing your technical and soft skills.',
      projects:       'Include a Projects section with 2–4 relevant projects and quantified outcomes.',
      experience:     'Add a Work Experience section. Include internships, part-time, or freelance work.',
      certifications: 'Add a Certifications section to showcase relevant credentials.',
    };
    if (map[sec]) suggestions.push(map[sec]);
  });
  if (!/(increased|reduced|improved|saved|built|led|designed|deployed)/i.test(resumeText)) {
    suggestions.push('Use action verbs and measurable achievements (e.g., "Reduced load time by 40%").');
  }
  if (resumeText.length < 1500) {
    suggestions.push('Your resume appears short. Expand project descriptions and responsibilities.');
  }
  if (suggestions.length === 0) {
    suggestions.push('Great resume! Consider adding a GitHub profile link and a short summary if missing.');
  }
  return suggestions;
}

module.exports = { generateSuggestions };
