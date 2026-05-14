// Common tech stop-words to filter out
const STOP_WORDS = new Set([
  'the','and','for','with','using','our','you','are','will','have','this',
  'that','from','your','all','can','any','new','its','not','has','but','was',
  'also','more','been','they','their','into','able','must','well','use',
  'good','like','work','strong','team','based','year','years','experience',
  'ability','knowledge','understanding','proficiency','familiarity',
]);

const TECH_PATTERNS = [
  // Languages
  /\b(python|java(?:script)?|typescript|c\+\+|c#|ruby|golang|go|rust|kotlin|swift|php|scala|r\b)/gi,
  // Frameworks
  /\b(react(?:\.js)?|angular|vue(?:\.js)?|next(?:\.js)?|node(?:\.js)?|express(?:\.js)?|django|flask|spring|laravel|rails|fastapi)/gi,
  // Cloud / DevOps
  /\b(aws|azure|gcp|docker|kubernetes|k8s|terraform|ansible|jenkins|ci\/cd|github actions|gitlab)/gi,
  // Data / AI
  /\b(sql|mysql|postgresql|mongodb|redis|elasticsearch|pandas|numpy|tensorflow|pytorch|scikit-learn|machine learning|deep learning|nlp)/gi,
  // SAP
  /\b(sap\s?\w*|ui5|fiori|odata|abap|hana|btp)/gi,
  // Misc
  /\b(rest(?:ful)? api|graphql|microservices|agile|scrum|linux|git|html5?|css3?|tailwind|bootstrap)/gi,
];

/**
 * Extract tech keywords from any text (JD or resume).
 * Returns deduplicated lowercase array.
 */
function extractKeywords(text = '') {
  const found = new Set();
  TECH_PATTERNS.forEach(pattern => {
    const matches = text.match(pattern) || [];
    matches.forEach(m => found.add(m.toLowerCase().trim()));
  });
  // Also tokenise words 2-20 chars, not stop-words
  text.split(/[\s,;|•·\n]+/).forEach(word => {
    const w = word.toLowerCase().replace(/[^a-z0-9.#+]/g, '');
    if (w.length >= 2 && w.length <= 20 && !STOP_WORDS.has(w) && /[a-z]/.test(w)) {
      found.add(w);
    }
  });
  return [...found];
}

module.exports = { extractKeywords };
