const axios = require('axios');

/**
 * Fetch HackerRank public profile data via their public API.
 * Returns { badges, verifiedSkills, hackerrankScore }
 */
async function analyzeHackerrank(username) {
  if (!username) return defaultResult();
  try {
    // HackerRank has a semi-public JSON endpoint for profile data
    const { data } = await axios.get(
      `https://www.hackerrank.com/rest/hackers/${username}/badges`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'application/json',
          Referer: `https://www.hackerrank.com/${username}`,
        },
        timeout: 10000,
      }
    );

    const badgeList = data?.models || [];
    const badges = badgeList.length;

    // Verified skills (starred badges or 'verified' attribute)
    const verifiedSkills = badgeList
      .filter(b => b.stars >= 3 || b.badge_type === 'Verified')
      .map(b => b.badge_name || b.name || 'Unknown');

    const hackerrankScore = computeScore(badges, verifiedSkills.length);
    return { badges, verifiedSkills, hackerrankScore };
  } catch (err) {
    console.error('hackerrankService error:', err.message);
    return defaultResult();
  }
}

function computeScore(badges, verified) {
  const badgeScore    = Math.min(badges * 4, 60);   // max 60 pts
  const verifiedScore = Math.min(verified * 10, 40); // max 40 pts
  return Math.round(badgeScore + verifiedScore);
}

function defaultResult() {
  return { badges: 0, verifiedSkills: [], hackerrankScore: 0 };
}

module.exports = { analyzeHackerrank };
