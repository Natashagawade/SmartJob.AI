const Analytics = require('../models/Analytics');
const SavedJob = require('../models/SavedJob');
const TrackerJob = require('../models/TrackerJob');
const SearchHistory = require('../models/SearchHistory');
const User = require('../models/User');

/**
 * Always compute fresh analytics from DB (real-time).
 * Still writes to Analytics collection so the cron job works.
 */
module.exports.getOrRefresh = async (userId) => {
  return module.exports.refreshForUser(userId);
};

module.exports.refreshForUser = async (userId) => {
  const [saved, applied, user, searches] = await Promise.all([
    SavedJob.find({ userId }),
    TrackerJob.find({ userId }),
    User.findById(userId),
    SearchHistory.find({ userId }).sort({ searchedAt: -1 }).limit(1),
  ]);

  const avgScore = saved.length
    ? Math.round(saved.reduce((a, j) => a + (j.score || 0), 0) / saved.length)
    : 0;
  const matchPct = Math.min(100, Math.round(avgScore / 2.5));

  const kwCount = (user?.resumeKeywords || []).length;
  const hasResume = (user?.resumeText || '').length > 50;
  const profileStrength = Math.min(100,
    (hasResume ? 25 : 0) +
    (kwCount > 20 ? 25 : Math.round(kwCount * 1.25)) +
    (saved.length > 0 ? 25 : 0) +
    (applied.length > 0 ? 15 : 0) +
    (user?.email ? 10 : 0)
  );

  const remoteJobs = saved.filter(j =>
    j.isRemote || (j.location || '').toLowerCase().includes('remote')
  ).length;

  const acceptedCount = applied.filter(j => j.status === 'accepted').length;
  const interviewCount = applied.filter(j => j.status === 'interview').length;
  const totalSearches = await SearchHistory.countDocuments({ userId });

  // Market demand: blend of saved activity + applied + search volume
  const marketDemandIndex = Math.min(99,
    55 + saved.length * 2 + applied.length * 3 + Math.min(totalSearches, 5)
  );

  const snap = await Analytics.findOneAndUpdate(
    { userId },
    {
      userId,
      jobsSaved: saved.length,
      jobsApplied: applied.length,
      avgMatchScore: matchPct,
      profileStrength,
      remoteJobsAvailable: remoteJobs,
      marketDemandIndex,
      acceptedCount,
      interviewCount,
      totalSearches,
      updatedAt: new Date(),
    },
    { upsert: true, new: true }
  );
  return snap;
};

module.exports.refreshSnapshots = async () => {
  const users = await User.find({}, '_id');
  for (const u of users) {
    try { await module.exports.refreshForUser(u._id); } catch {}
  }
};
