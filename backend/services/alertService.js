const JobAlert = require('../models/JobAlert');
const User = require('../models/User');
const { fetchAdzunaJobs } = require('./adzunaService');
const { fetchJSearchJobs } = require('./jsearchService');
const { rankJobs } = require('./rankingService');
const { sendAlert } = require('./emailService');
module.exports.processAlerts = async () => {
  const alerts = await JobAlert.find({ isActive: true });
  for (const a of alerts) {
    try {
      const user = await User.findById(a.userId);
      if (!user) continue;
      const [aj,jj] = await Promise.allSettled([fetchAdzunaJobs(a.role,a.location),fetchJSearchJobs(a.role,a.location)]);
      const jobs = rankJobs([...(aj.value||[]),...(jj.value||[])], a.role, a.location, user.resumeKeywords||[]);
      if (jobs.length) await sendAlert(a.email, user.displayName, a.role, jobs);
      await JobAlert.findByIdAndUpdate(a._id, { lastTriggered: new Date() });
    } catch(e) { console.error('Alert err:', e.message); }
  }
};
