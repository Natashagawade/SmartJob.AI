const Progress                = require('../models/progressModel');
const { analyzeGithub }       = require('../services/githubService');
const { analyzeLeetcode }     = require('../services/leetcodeService');
const { analyzeCodechef }     = require('../services/codechefService');
const { analyzeHackerrank }   = require('../services/hackerrankService');
const { evaluateLinkedin }    = require('../services/linkedinEvaluator');
const {
  calculateReadinessScore,
  certificationAvgScore,
} = require('../utils/readinessScoreCalculator');

// ─── Helper ────────────────────────────────────────────────────────────────
function userId(req) { return req.user._id.toString(); }

// ─── GET /api/progress/profile ────────────────────────────────────────────
async function getProfile(req, res) {
  try {
    const doc = await Progress.findOne({ userId: userId(req) });
    res.json({ success: true, data: doc || {} });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── PUT /api/progress/profile ────────────────────────────────────────────
async function saveProfile(req, res) {
  try {
    const { usernames, linkedin, certifications } = req.body;
    const doc = await Progress.findOneAndUpdate(
      { userId: userId(req) },
      { $set: { usernames, linkedin, certifications } },
      { upsert: true, new: true }
    );
    res.json({ success: true, data: doc });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── GET /api/progress/analyze ───────────────────────────────────────────
async function analyze(req, res) {
  try {
    let doc = await Progress.findOne({ userId: userId(req) });
    if (!doc) return res.status(404).json({ error: 'Profile not found. Please save usernames first.' });

    const { usernames = {}, linkedin = {}, certifications = [] } = doc;

    // Run all platform analyzers in parallel
    const [githubData, leetcodeData, codechefData, hackerrankData] = await Promise.all([
      analyzeGithub(usernames.github),
      analyzeLeetcode(usernames.leetcode),
      analyzeCodechef(usernames.codechef),
      analyzeHackerrank(usernames.hackerrank),
    ]);

    const linkedinData       = evaluateLinkedin(linkedin);
    const certAvg            = certificationAvgScore(certifications);
    const { overallReadinessScore, breakdown } = calculateReadinessScore({
      githubScore:        githubData.githubStrengthScore,
      leetcodeScore:      leetcodeData.leetcodeScore,
      codechefScore:      codechefData.codechefScore,
      hackerrankScore:    hackerrankData.hackerrankScore,
      certificationScore: certAvg,
      linkedinScore:      linkedinData.linkedinScore,
    });

    // Build score snapshot for history
    const snapshot = {
      takenAt:              new Date(),
      githubScore:          githubData.githubStrengthScore,
      leetcodeScore:        leetcodeData.leetcodeScore,
      codechefScore:        codechefData.codechefScore,
      hackerrankScore:      hackerrankData.hackerrankScore,
      linkedinScore:        linkedinData.linkedinScore,
      certificationScore:   certAvg,
      overallReadinessScore,
    };

    // Persist latest scores + push snapshot (keep last 52 weeks)
    doc = await Progress.findOneAndUpdate(
      { userId: userId(req) },
      {
        $set: {
          'scores.github.repoCount':              githubData.repoCount,
          'scores.github.topLanguages':           githubData.topLanguages,
          'scores.github.commitFrequency':        githubData.commitFrequency,
          'scores.github.strengthScore':          githubData.githubStrengthScore,
          'scores.leetcode.problemsSolved':       leetcodeData.problemsSolved,
          'scores.leetcode.easySolved':           leetcodeData.easySolved,
          'scores.leetcode.mediumSolved':         leetcodeData.mediumSolved,
          'scores.leetcode.hardSolved':           leetcodeData.hardSolved,
          'scores.leetcode.contestRating':        leetcodeData.contestRating,
          'scores.leetcode.score':                leetcodeData.leetcodeScore,
          'scores.codechef.rating':               codechefData.rating,
          'scores.codechef.stars':                codechefData.stars,
          'scores.codechef.contestsParticipated': codechefData.contestsParticipated,
          'scores.codechef.score':                codechefData.codechefScore,
          'scores.hackerrank.badges':             hackerrankData.badges,
          'scores.hackerrank.verifiedSkills':     hackerrankData.verifiedSkills,
          'scores.hackerrank.score':              hackerrankData.hackerrankScore,
          'scores.linkedin.missingKeywords':      linkedinData.missingKeywords,
          'scores.linkedin.strengthEstimate':     linkedinData.strengthEstimate,
          'scores.linkedin.visibilityScore':      linkedinData.visibilityScore,
          'scores.linkedin.score':                linkedinData.linkedinScore,
          'scores.certification.averageCompletion': certAvg,
          'scores.certification.score':             certAvg,
          overallReadinessScore,
          lastAnalyzedAt: new Date(),
        },
        $push: { history: { $each: [snapshot], $slice: -52 } },
      },
      { new: true }
    );

    res.json({
      success: true,
      githubScore:          githubData.githubStrengthScore,
      leetcodeScore:        leetcodeData.leetcodeScore,
      codechefScore:        codechefData.codechefScore,
      hackerrankScore:      hackerrankData.hackerrankScore,
      linkedinScore:        linkedinData.linkedinScore,
      certificationProgress: { averageCompletion: certAvg, items: certifications },
      overallReadinessScore,
      details: {
        github:    githubData,
        leetcode:  leetcodeData,
        codechef:  codechefData,
        hackerrank: hackerrankData,
        linkedin:  linkedinData,
      },
      breakdown,
      history: doc.history.slice(-12), // last 12 snapshots for charts
    });
  } catch (e) {
    console.error('progressController.analyze error:', e);
    res.status(500).json({ error: e.message });
  }
}

// ─── GET /api/progress/history ───────────────────────────────────────────
async function getHistory(req, res) {
  try {
    const doc = await Progress.findOne({ userId: userId(req) }, 'history');
    res.json({ success: true, history: doc?.history || [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

// ─── PUT /api/progress/certifications ────────────────────────────────────
async function updateCertifications(req, res) {
  try {
    const { certifications } = req.body;
    const doc = await Progress.findOneAndUpdate(
      { userId: userId(req) },
      { $set: { certifications } },
      { upsert: true, new: true }
    );
    res.json({ success: true, certifications: doc.certifications });
  } catch (e) { res.status(500).json({ error: e.message }); }
}

module.exports = { getProfile, saveProfile, analyze, getHistory, updateCertifications };
