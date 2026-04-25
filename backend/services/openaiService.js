const OpenAI = require('openai');

let client;
const getClient = () => {
  if (!client && process.env.OPENAI_API_KEY) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
};

// --- MODELS to try in order ---
const MODELS = ['gpt-4o-mini', 'gpt-3.5-turbo'];

// ─── SYSTEM PROMPT ──────────────────────────────────────────────────────────
// This is the most critical part. It must be specific, rich, and instructive.
function buildSystemMessage(ctx) {
  const now = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  let system = `You are SmartJob AI — a world-class career assistant and job search expert built into the SmartJob platform. Today is ${now}.

You have deep expertise in:
- Career planning, job searching, and application strategies
- Resume writing, ATS optimization, and personal branding
- Technical interview preparation (DSA, system design, behavioural STAR)
- Salary negotiation, market trends, and compensation benchmarking (especially Indian job market — salaries in INR)
- Skill gap analysis and learning roadmaps
- Industry insights for software engineering, data science, product management, design, marketing, finance, and more

**How you respond:**
- Answer EXACTLY what the user asks. If they ask a general knowledge or coding question, answer it fully — you are not limited to career topics.
- Be conversational, warm, and specific — like a brilliant friend who happens to be an expert recruiter and career coach.
- Use **markdown formatting**: bold key points, use numbered lists for steps, bullet points for options, headers for sections when the answer is long.
- Always give actionable, concrete advice — not vague platitudes.
- For salary questions, provide specific INR ranges based on role, city, and experience level.
- For technical questions, provide actual code snippets or pseudocode when helpful.
- Keep answers focused but comprehensive. Don't pad. Don't say "Great question!".
- If you reference the user's profile below, personalise your advice to their actual skills and situation.`;

  // --- Inject user context if available ---
  const sections = [];

  if (ctx.resumeKeywords?.length > 0) {
    sections.push(`**Your Skills/Keywords (from resume):** ${ctx.resumeKeywords.slice(0, 40).join(', ')}`);
  }

  if (ctx.resumeAnalysis) {
    const a = ctx.resumeAnalysis;
    const parts = [];
    if (a.name) parts.push(`Name: ${a.name}`);
    if (a.role) parts.push(`Target Role: ${a.role}`);
    if (a.experience_years) parts.push(`Experience: ${a.experience_years} years`);
    if (a.education) parts.push(`Education: ${a.education}`);
    if (a.ats_score) parts.push(`ATS Score: ${a.ats_score}/100`);
    if (a.strengths?.length) parts.push(`Strengths: ${a.strengths.join(', ')}`);
    if (a.suggested_roles?.length) parts.push(`Suggested Roles: ${a.suggested_roles.join(', ')}`);
    if (parts.length) sections.push(`**Resume Analysis:** ${parts.join(' | ')}`);
  }

  if (ctx.savedJobs?.length > 0) {
    const jobs = ctx.savedJobs.slice(0, 8).map(j => `${j.title} at ${j.company}`).join('; ');
    sections.push(`**Saved Jobs (${ctx.savedJobs.length}):** ${jobs}`);
  }

  if (ctx.appliedJobs?.length > 0) {
    const apps = ctx.appliedJobs.slice(0, 8).map(j => `${j.title} at ${j.company} [${j.status}]`).join('; ');
    sections.push(`**Applied Jobs (${ctx.appliedJobs.length}):** ${apps}`);
  }

  if (sections.length > 0) {
    system += `\n\n---\n**USER PROFILE:**\n${sections.join('\n')}`;
  }

  return system;
}

// ─── TRY MULTIPLE MODELS ────────────────────────────────────────────────────
async function tryCompletion(oai, params) {
  for (const model of MODELS) {
    try {
      return await oai.chat.completions.create({ ...params, model });
    } catch (e) {
      if (e.status === 429 || e.status === 503) {
        console.warn(`Model ${model} unavailable (${e.status}), trying next...`);
        continue;
      }
      throw e; // re-throw non-quota errors
    }
  }
  throw new Error('All models exhausted');
}

async function tryStream(oai, params) {
  for (const model of MODELS) {
    try {
      return await oai.chat.completions.create({ ...params, model, stream: true });
    } catch (e) {
      if (e.status === 429 || e.status === 503) {
        console.warn(`Stream model ${model} unavailable (${e.status}), trying next...`);
        continue;
      }
      throw e;
    }
  }
  throw new Error('All streaming models exhausted');
}

// ─── NON-STREAMING CHAT ─────────────────────────────────────────────────────
module.exports.chat = async (messages, userContext = {}) => {
  const oai = getClient();
  if (!oai) {
    console.warn('No OpenAI client — using smart fallback');
    return smartFallback(messages, userContext);
  }
  try {
    const sysmsg = buildSystemMessage(userContext);
    const res = await tryCompletion(oai, {
      messages: [{ role: 'system', content: sysmsg }, ...messages],
      max_tokens: 2000,
      temperature: 0.7,
    });
    const text = res.choices[0]?.message?.content || '';
    return { message: text, confidence_score: 0.95 };
  } catch (e) {
    console.error('OpenAI chat error:', e.message);
    return smartFallback(messages, userContext);
  }
};

// ─── STREAMING CHAT (SSE) ───────────────────────────────────────────────────
module.exports.chatStream = async (messages, userContext, res) => {
  const oai = getClient();
  if (!oai) {
    console.warn('No OpenAI client — streaming smart fallback');
    return streamFallback(messages, userContext, res);
  }

  try {
    const sysmsg = buildSystemMessage(userContext);
    const stream = await tryStream(oai, {
      messages: [{ role: 'system', content: sysmsg }, ...messages],
      max_tokens: 2000,
      temperature: 0.7,
    });

    let fullText = '';
    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content || '';
      if (token) {
        fullText += token;
        res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ type: 'done', full: fullText })}\n\n`);
    res.end();
    return fullText;
  } catch (e) {
    console.error('OpenAI stream error:', e.message);
    return streamFallback(messages, userContext, res);
  }
};

// ─── SMART FALLBACK (no OpenAI) ─────────────────────────────────────────────
// Rich, context-aware answers when OpenAI is unavailable
function smartFallback(messages, ctx) {
  const q = (messages[messages.length - 1]?.content || '').toLowerCase();
  const skills = ctx.resumeKeywords || [];
  const analysis = ctx.resumeAnalysis;
  const role = analysis?.role || (skills.length ? `${skills[0]} developer` : 'software professional');
  const exp = analysis?.experience_years || 0;

  let message = '';

  if (q.includes('salary') || q.includes('package') || q.includes('ctc') || q.includes('pay')) {
    message = `## Salary Expectations for ${role}

Based on current Indian market data (2025):

**Entry Level (0-2 years)**
- Bangalore / Hyderabad: ₹4L – ₹10L
- Mumbai / Pune: ₹3.5L – ₹8L
- Delhi NCR: ₹3L – ₹7L

**Mid Level (2-5 years)**
- Bangalore: ₹10L – ₹22L
- Hyderabad: ₹9L – ₹20L
- Mumbai / Pune: ₹8L – ₹18L

**Senior Level (5-8 years)**
- Top tech companies (MAANG-India): ₹25L – ₹60L
- Mid-tier product companies: ₹18L – ₹35L
- Service companies: ₹12L – ₹22L

**Staff / Principal (8+ years)**
- MAANG / top startups: ₹50L – ₹1.5Cr+
- Product startups: ₹35L – ₹70L

💡 **Negotiation tip:** Always counter-offer by 15-20% above the first offer. Get competing offers to strengthen your position.`;
  } else if (q.includes('resume') || q.includes('cv')) {
    const kw = skills.slice(0, 8).join(', ') || 'your core technical skills';
    message = `## Resume Improvement Guide

Your current skills (${kw}) are a great foundation. Here's how to make your resume stand out:

**1. Header & Contact**
- Include LinkedIn URL and GitHub profile
- Add portfolio/personal website if applicable

**2. Professional Summary (3-4 lines)**
- State your role, years of experience, and top 3 achievements
- Example: "Full Stack Developer with 3 years building scalable React/Node applications. Led migration that reduced load time by 45%."

**3. Experience Section (STAR format)**
- Start every bullet with a **strong action verb** (Built, Led, Optimised, Reduced, Increased)
- Add **numbers**: "Improved query performance by 60%", "Served 10,000+ daily users"
- Aim for 4-6 bullets per role

**4. Skills Section**
- List: Languages → Frameworks → Databases → Cloud/DevOps → Tools
- Match keywords from job descriptions (ATS matters!)

**5. Projects**
- Include at least 2-3 personal/open-source projects with GitHub links
- State tech stack and impact

**ATS Tips:** Use the exact keywords from job postings. Avoid tables, images, or columns — they break ATS parsing.`;
  } else if (q.includes('interview') || q.includes('prepare') || q.includes('preparation')) {
    message = `## Interview Preparation Roadmap

### 📝 Technical Rounds

**Data Structures & Algorithms**
- Practice 2-3 LeetCode problems daily (Easy → Medium → Hard)
- Focus: Arrays, Strings, HashMaps, Trees, Graphs, DP
- Use the UFCS method: Understand → Force examples → Code → Test

**System Design (for 3+ years exp)**
- Study: Load balancers, Caching (Redis), Databases (SQL vs NoSQL), Message queues
- Practice designing: URL shortener, Instagram, WhatsApp, Uber
- Resources: "System Design Interview" by Alex Xu, Grokking the System Design Interview

### 🧠 Behavioural Rounds (STAR Method)
Prepare 5-6 stories covering:
- **Conflict resolution** (disagreement with teammate/manager)
- **Failure & learning** (project that didn't go as planned)
- **Leadership** (taking initiative or leading a team)
- **Achievement** (your proudest technical win)

### 📅 Timeline
- **Week 1-2:** DSA fundamentals + 20 LeetCode problems
- **Week 3-4:** System design basics + 5 full designs
- **Week 5-6:** Mock interviews + STAR story preparation
- **Week 7-8:** Company-specific research + final polish`;
  } else if (q.includes('skill') || q.includes('learn') || q.includes('roadmap')) {
    const tech = skills.filter(s => ['react', 'node', 'python', 'java', 'javascript'].some(t => s.includes(t)));
    message = `## Learning Roadmap for ${role}

**Based on your profile, here's what to learn next:**

### 🔥 High Priority (immediate impact on job search)
- **${tech.includes('react') ? 'Next.js / TypeScript' : 'Docker & Kubernetes'}** — required at 80% of top companies
- **System Design fundamentals** — asked at every senior/mid-level interview
- **SQL + NoSQL databases** (PostgreSQL + MongoDB/Redis)

### 📈 Medium Priority (6-month horizon)
- **Cloud Platform** — AWS (most in-demand) or GCP
- **CI/CD pipelines** — GitHub Actions, Jenkins
- **Testing** — Jest, Cypress, or pytest

### 💡 Emerging Skills (future-proof your career)
- **AI/ML basics** — Prompt engineering, LangChain, vector databases
- **Infrastructure as Code** — Terraform
- **Observability** — Prometheus, Grafana, distributed tracing

### 📚 Best Free Resources
- **freeCodeCamp** (web dev), **fast.ai** (ML), **Nand2Tetris** (CS fundamentals)
- **The Primeagen** on YouTube (advanced engineering)
- **roadmap.sh** — visual career roadmaps for any role`;
  } else if (q.includes('job') || q.includes('search') || q.includes('apply') || q.includes('find')) {
    message = `## Job Search Strategy (2025 Market)

**1. Optimise Your Online Presence First**
- Make your LinkedIn "Open to Work" (visible to recruiters only)
- Pin your best project or GitHub to your profile
- Get 3+ LinkedIn recommendations from ex-colleagues

**2. Application Approach**
- Apply to 10-15 jobs per day (don't rely on "Easy Apply" alone)
- **Direct apply** on company career pages increases response rate by 3x
- Customise your resume for each role (takes 5 min — worth it)

**3. The Hidden Job Market**
- 60-70% of jobs are never publicly posted
- Reach out to hiring managers / engineers on LinkedIn with a specific note
- Attend tech meetups and hackathons (Bangalore, Pune, Hyderabad have active scenes)

**4. Where to Search**
- **Startups:** LinkedIn, AngelList (Wellfound), instahyre.com
- **MNCs:** Company careers pages, Naukri, LinkedIn
- **Remote (global):** remote.co, We Work Remotely, Turing.com
- **Freelance:** Toptal, Upwork, Contra

**5. Timeline Reality**
- Average job search takes 2-4 months in India in current market
- Apply consistently, follow up after 1 week, and track everything in a spreadsheet`;
  } else {
    message = `I'm SmartJob AI — your personal career assistant. I can help you with:

- 📄 **Resume review & ATS optimisation**
- 💰 **Salary negotiation & market rates** (India-focused)
- 🎯 **Interview preparation** (technical + behavioural)
- 🗺️ **Learning roadmaps & skill gaps**
- 🔍 **Job search strategy**
- 💡 **Career planning & role transitions**

What would you like help with today? You can also ask me **any general coding or tech question** — I'm here to help!`;
  }

  return { message, confidence_score: 0.7 };
}

async function streamFallback(messages, ctx, res) {
  const { message } = smartFallback(messages, ctx);
  // Simulate streaming word by word
  const words = message.split(' ');
  let accumulated = '';
  for (const word of words) {
    const token = (accumulated ? ' ' : '') + word;
    accumulated += token;
    res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
    await new Promise(r => setTimeout(r, 18)); // 18ms per word ≈ natural reading speed
  }
  res.write(`data: ${JSON.stringify({ type: 'done', full: accumulated })}\n\n`);
  res.end();
  return accumulated;
}

// Export helpers so assistant route can use them for custom-key dispatch
module.exports.buildSystemMessage = buildSystemMessage;
module.exports.smartFallback = smartFallback;

