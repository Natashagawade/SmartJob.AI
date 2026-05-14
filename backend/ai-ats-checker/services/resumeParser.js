const pdfParse = require('pdf-parse');

/**
 * Extract plain text from a PDF buffer.
 * Returns { text, pages }
 */
async function parseResume(buffer) {
  try {
    const result = await pdfParse(buffer);
    return { text: result.text || '', pages: result.numpages || 1 };
  } catch (err) {
    console.error('resumeParser error:', err.message);
    return { text: '', pages: 0 };
  }
}

/**
 * Extract structured sections from raw resume text.
 * Returns { skills, education, experience, projects, certifications, rawText }
 */
function extractSections(text) {
  const lower = text.toLowerCase();
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  const between = (start, end) => {
    const si = lower.indexOf(start);
    if (si === -1) return '';
    const ei = end ? lower.indexOf(end, si + start.length) : lower.length;
    return text.slice(si, ei === -1 ? undefined : ei);
  };

  return {
    rawText: text,
    skills:         between('skill', 'education') || between('skill', 'experience') || between('skill', 'project') || '',
    education:      between('education', 'experience') || between('education', 'project') || '',
    experience:     between('experience', 'project') || between('experience', 'certification') || '',
    projects:       between('project', 'certification') || between('project', 'award') || '',
    certifications: between('certification', 'award') || between('certification', 'language') || '',
  };
}

module.exports = { parseResume, extractSections };
