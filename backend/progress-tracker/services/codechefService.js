const axios = require('axios');
const cheerio = require('cheerio');

/**
 * Scrape CodeChef public profile data.
 * Returns { rating, stars, contestsParticipated, codechefScore }
 *
 * NOTE: CodeChef has no official public REST API. We scrape the HTML profile page.
 * If cheerio is not installed, falls back to a heuristic zero result gracefully.
 */
async function analyzeCodechef(username) {
  if (!username) return defaultResult();
  try {
    const { data: html } = await axios.get(`https://www.codechef.com/users/${username}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36',
      },
      timeout: 12000,
    });

    let rating = 0;
    let stars = 0;
    let contestsParticipated = 0;

    try {
      const $ = cheerio.load(html);

      // Rating number
      const ratingText = $('.rating-number').first().text().trim();
      if (ratingText) rating = parseInt(ratingText, 10) || 0;

      // Stars count from star icons
      const starText = $('.rating-star').first().text().trim();
      stars = (starText.match(/★/g) || []).length;

      // Contests – look for "Contest Participated" section
      $('h5').each((_, el) => {
        const txt = $(el).text().trim().toLowerCase();
        if (txt.includes('contest participated') || txt.includes('contests participated')) {
          const val = $(el).next().text().trim();
          contestsParticipated = parseInt(val, 10) || 0;
        }
      });
    } catch (_) {
      // cheerio parse failed – use regex fallback
      const ratingMatch = html.match(/"currentRating":(\d+)/);
      if (ratingMatch) rating = parseInt(ratingMatch[1], 10);
    }

    const codechefScore = computeScore(rating, stars, contestsParticipated);
    return { rating, stars, contestsParticipated, codechefScore };
  } catch (err) {
    console.error('codechefService error:', err.message);
    return defaultResult();
  }
}

function computeScore(rating, stars, contests) {
  // rating: 1000-2800 range mapped to 0-60 pts
  const ratingScore   = Math.min(Math.max((rating - 1000) / 30, 0), 60);
  const starsScore    = Math.min(stars * 5, 25); // max 25 pts
  const contestScore  = Math.min(contests * 0.5, 15); // max 15 pts
  return Math.round(ratingScore + starsScore + contestScore);
}

function defaultResult() {
  return { rating: 0, stars: 0, contestsParticipated: 0, codechefScore: 0 };
}

module.exports = { analyzeCodechef };
