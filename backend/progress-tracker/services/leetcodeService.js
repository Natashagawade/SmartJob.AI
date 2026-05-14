const axios = require('axios');

/**
 * Fetch LeetCode stats via their public GraphQL API.
 * Returns { problemsSolved, easySolved, mediumSolved, hardSolved, contestRating, leetcodeScore }
 */
async function analyzeLeetcode(username) {
  if (!username) return defaultResult();
  try {
    // LeetCode public GraphQL endpoint
    const query = `
      query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          submitStats: submitStatsGlobal {
            acSubmissionNum {
              difficulty
              count
            }
          }
        }
        userContestRanking(username: $username) {
          rating
        }
      }
    `;

    const { data } = await axios.post(
      'https://leetcode.com/graphql',
      { query, variables: { username } },
      {
        headers: { 'Content-Type': 'application/json', 'Referer': 'https://leetcode.com' },
        timeout: 10000,
      }
    );

    const stats = data?.data?.matchedUser?.submitStats?.acSubmissionNum || [];
    const get = (diff) => (stats.find(s => s.difficulty === diff)?.count || 0);

    const easySolved   = get('Easy');
    const mediumSolved = get('Medium');
    const hardSolved   = get('Hard');
    const problemsSolved = easySolved + mediumSolved + hardSolved;
    const contestRating  = Math.round(data?.data?.userContestRanking?.rating || 0);

    // Score: easy=1pt, medium=2pt, hard=4pt, contest bonus
    const rawScore    = easySolved * 1 + mediumSolved * 2 + hardSolved * 4;
    const contestBonus = Math.min(contestRating / 20, 20); // max 20 pts
    const leetcodeScore = Math.min(Math.round(rawScore / 3 + contestBonus), 100);

    return { problemsSolved, easySolved, mediumSolved, hardSolved, contestRating, leetcodeScore };
  } catch (err) {
    console.error('leetcodeService error:', err.message);
    return defaultResult();
  }
}

function defaultResult() {
  return { problemsSolved: 0, easySolved: 0, mediumSolved: 0, hardSolved: 0, contestRating: 0, leetcodeScore: 0 };
}

module.exports = { analyzeLeetcode };
