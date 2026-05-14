const multer             = require('multer');
const { parseResume, extractSections } = require('../services/resumeParser');
const { extractKeywords }              = require('../services/jdComparator');
const { matchKeywords }                = require('../services/keywordMatcher');
const { analyzeStructure }             = require('../services/structureAnalyzer');
const { generateSuggestions }          = require('../services/suggestionEngine');
const { calculateATSScore }            = require('../utils/atsScoreCalculator');
const ATSAnalysis                      = require('../models/atsModel');

// Multer memory storage (no disk writes)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const uploadMiddleware = upload.single('resume');

// ─── POST /api/ats/analyze ────────────────────────────────────────────────
async function analyze(req, res) {
  uploadMiddleware(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      if (!req.file) return res.status(400).json({ error: 'No resume file uploaded.' });
      const jd = (req.body.jobDescription || '').trim();
      if (!jd) return res.status(400).json({ error: 'Job description is required.' });

      // 1. Parse resume
      const { text: resumeText } = await parseResume(req.file.buffer);
      if (!resumeText) return res.status(422).json({ error: 'Could not extract text from PDF.' });

      // 2. JD keyword extraction
      const jdKeywords = extractKeywords(jd);

      // 3. Keyword matching
      const { matchedKeywords, missingKeywords, keywordMatchPercentage } = matchKeywords(resumeText, jdKeywords);

      // 4. Structure analysis
      const { missingSections, structureScore } = analyzeStructure(resumeText);

      // 5. ATS score
      const { atsScore } = calculateATSScore({ keywordMatchPercentage, structureScore, resumeText });

      // 6. Suggestions
      const suggestions = generateSuggestions({ missingKeywords, missingSections, keywordMatchPercentage, resumeText });

      // 7. Persist to DB
      await ATSAnalysis.create({
        userId:               req.user._id.toString(),
        resumeFilename:       req.file.originalname,
        jobDescriptionSnippet: jd.slice(0, 300),
        atsScore,
        keywordMatchPercentage,
        matchedKeywords,
        missingKeywords,
        missingSections,
        suggestions,
      });

      res.json({
        atsScore,
        keywordMatchPercentage,
        matchedKeywords,
        missingKeywords,
        missingSections,
        suggestions,
        structureScore,
        totalJdKeywords: jdKeywords.length,
      });
    } catch (e) {
      console.error('atsController.analyze:', e);
      res.status(500).json({ error: e.message });
    }
  });
}

// ─── GET /api/ats/history ─────────────────────────────────────────────────
async function getHistory(req, res) {
  try {
    const history = await ATSAnalysis.find({ userId: req.user._id.toString() })
      .sort({ analyzedAt: -1 }).limit(20).lean();
    res.json({ success: true, history });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

module.exports = { analyze, getHistory };
