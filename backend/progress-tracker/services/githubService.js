const axios = require('axios');

const GITHUB_API = 'https://api.github.com';

/**
 * Analyse a GitHub user's public profile.
 * Returns { repoCount, topLanguages, commitFrequency, githubStrengthScore }
 */
async function analyzeGithub(username) {
  if (!username) return defaultResult();
  try {
    const headers = {
      Accept: 'application/vnd.github+json',
      ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
    };

    // 1. User profile
    const { data: profile } = await axios.get(`${GITHUB_API}/users/${username}`, { headers, timeout: 8000 });
    const repoCount = profile.public_repos || 0;

    // 2. Repositories list (up to 100)
    const { data: repos } = await axios.get(
      `${GITHUB_API}/users/${username}/repos?per_page=100&sort=pushed`,
      { headers, timeout: 8000 }
    );

    // Language frequency
    const langMap = {};
    repos.forEach(r => {
      if (r.language) langMap[r.language] = (langMap[r.language] || 0) + 1;
    });
    const topLanguages = Object.entries(langMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([lang]) => lang);

    // 3. Recent events (commit frequency proxy)
    let commitFrequency = 0;
    try {
      const { data: events } = await axios.get(
        `${GITHUB_API}/users/${username}/events/public?per_page=100`,
        { headers, timeout: 8000 }
      );
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      commitFrequency = events.filter(
        e => e.type === 'PushEvent' && new Date(e.created_at).getTime() > thirtyDaysAgo
      ).reduce((sum, e) => sum + (e.payload?.commits?.length || 0), 0);
    } catch (_) {}

    // Strength score (0-100)
    const repoScore       = Math.min(repoCount * 2.5, 30);       // max 30 pts
    const langScore       = Math.min(topLanguages.length * 4, 20); // max 20 pts
    const commitScore     = Math.min(commitFrequency * 1.5, 30);  // max 30 pts
    const followerScore   = Math.min((profile.followers || 0) * 0.5, 10); // max 10
    const starScore       = Math.min(repos.reduce((s, r) => s + (r.stargazers_count || 0), 0) * 0.5, 10); // max 10

    const githubStrengthScore = Math.round(repoScore + langScore + commitScore + followerScore + starScore);

    return { repoCount, topLanguages, commitFrequency, githubStrengthScore };
  } catch (err) {
    console.error('githubService error:', err.message);
    return defaultResult();
  }
}

function defaultResult() {
  return { repoCount: 0, topLanguages: [], commitFrequency: 0, githubStrengthScore: 0 };
}

module.exports = { analyzeGithub };
