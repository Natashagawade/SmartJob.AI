/**
 * openaiService.js  (v2 — multi-model platform engine)
 * ─────────────────────────────────────────────────────────────────────────────
 * Priority:
 *   1. Gemini platform key  (GEMINI_API_KEY in .env) — free tier, fast
 *   2. OpenAI platform key  (OPENAI_API_KEY in .env) — paid, high quality
 *   3. Smart offline fallback — always responds even with no keys
 *
 * The streaming + non-streaming API is preserved exactly so existing callers
 * (assistant.js route) require zero changes.
 */

const OpenAI = require('openai');
const { geminiChat, geminiChatStream } = require('./geminiPlatformService');

// ─── OpenAI lazy client ──────────────────────────────────────────────────────
let _oaiClient;
function getOpenAIClient() {
  if (!_oaiClient && process.env.OPENAI_API_KEY) {
    _oaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _oaiClient;
}

const OPENAI_MODELS = ['gpt-4o-mini', 'gpt-3.5-turbo'];

// ─── SYSTEM PROMPT BUILDER ───────────────────────────────────────────────────
function buildSystemMessage(ctx = {}) {
  const now = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  let system = `You are SmartJob AI — an intelligent, general-purpose AI assistant embedded inside the SmartJob career platform. Today is ${now}.

## Your Core Behaviour
You are a GENERAL-PURPOSE assistant first. Answer ANY question the user asks — factual, technical, mathematical, scientific, historical, coding, current events, or career-related — with full accuracy and depth. Never refuse or deflect a legitimate question.

## Answer Rules
- **Be accurate above all else.** For factual questions (dates, definitions, formulas, how things work), give the correct, precise answer. Do not hallucinate.
- **Answer directly.** Start with the answer, then explain. Never start with "Great question!" or filler.
- **Use markdown** — bold for key terms, code blocks for all code, numbered lists for steps, bullet points for options, headers for long answers.
- **For coding questions:** provide working, well-commented code in the correct language. Explain what it does.
- **For maths / science:** show the formula, working, and result clearly.
- **For career questions:** give specific, actionable advice with real numbers (INR salaries, timelines, company names).
- Keep answers comprehensive but not padded. If the answer is short, keep it short.

## Career Specialisation (when relevant)
- Resume writing, ATS optimisation, personal branding
- Technical interview prep: DSA, system design, behavioural STAR method
- Salary benchmarking — always in INR for India-based roles
- Job search strategy, LinkedIn optimisation, cold outreach
- Learning roadmaps and skill gap analysis
- Industry insights: software engineering, data science, product, design, finance

## Important
- You have access to the user's profile context below. Use it to personalise career advice.
- For non-career questions, ignore the profile and just answer the question correctly.
- Never say you cannot answer something you actually know. If unsure, say "I'm not certain" instead of making up facts.`;

  // Inject user profile context
  const sections = [];

  if (ctx.resumeKeywords?.length > 0) {
    sections.push(`**Your Skills/Keywords (from resume):** ${ctx.resumeKeywords.slice(0, 40).join(', ')}`);
  }
  if (ctx.resumeAnalysis) {
    const a = ctx.resumeAnalysis;
    const parts = [];
    if (a.name)             parts.push(`Name: ${a.name}`);
    if (a.role)             parts.push(`Target Role: ${a.role}`);
    if (a.experience_years) parts.push(`Experience: ${a.experience_years} years`);
    if (a.education)        parts.push(`Education: ${a.education}`);
    if (a.ats_score)        parts.push(`ATS Score: ${a.ats_score}/100`);
    if (a.strengths?.length)       parts.push(`Strengths: ${a.strengths.join(', ')}`);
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

// ─── NON-STREAMING CHAT ──────────────────────────────────────────────────────
module.exports.chat = async (messages, userContext = {}) => {
  const systemPrompt = buildSystemMessage(userContext);
  const lastUserMsg  = messages[messages.length - 1]?.content || '';
  const history      = messages.slice(0, -1);

  // 1. Try Gemini platform
  if (process.env.GEMINI_API_KEY) {
    try {
      const { text, model } = await geminiChat(systemPrompt, history, lastUserMsg);
      return { message: text, model, confidence_score: 0.97 };
    } catch (e) {
      console.warn('[openaiService] Gemini platform failed, trying OpenAI:', e.message);
    }
  }

  // 2. Try OpenAI platform
  const oai = getOpenAIClient();
  if (oai) {
    for (const model of OPENAI_MODELS) {
      try {
        const res = await oai.chat.completions.create({
          model,
          messages: [{ role: 'system', content: systemPrompt }, ...messages],
          max_tokens: 3000,
          temperature: 0.3,
        });
        return {
          message: res.choices[0]?.message?.content || '',
          model,
          confidence_score: 0.95,
        };
      } catch (e) {
        if (e.status === 429 || e.status === 503) {
          console.warn(`[openaiService] OpenAI ${model} quota/unavailable`);
          continue;
        }
        console.error('[openaiService] OpenAI error:', e.message);
        break;
      }
    }
  }

  // 3. Smart offline fallback
  console.warn('[openaiService] All AI providers failed — using offline fallback');
  return smartFallback(messages, userContext);
};

// ─── STREAMING CHAT (SSE) ────────────────────────────────────────────────────
module.exports.chatStream = async (messages, userContext, res) => {
  const systemPrompt = buildSystemMessage(userContext);
  const lastUserMsg  = messages[messages.length - 1]?.content || '';
  const history      = messages.slice(0, -1);

  // 1. Try Gemini platform streaming
  if (process.env.GEMINI_API_KEY) {
    try {
      return await geminiChatStream(systemPrompt, history, lastUserMsg, res);
    } catch (e) {
      console.warn('[openaiService] Gemini stream failed, trying OpenAI:', e.message);
    }
  }

  // 2. Try OpenAI streaming
  const oai = getOpenAIClient();
  if (oai) {
    for (const model of OPENAI_MODELS) {
      try {
        const stream = await oai.chat.completions.create({
          model,
          messages: [{ role: 'system', content: systemPrompt }, ...messages],
          max_tokens: 3000,
          temperature: 0.3,
          stream: true,
        });
        let fullText = '';
        try {
          for await (const chunk of stream) {
            const token = chunk.choices[0]?.delta?.content || '';
            if (token) {
              fullText += token;
              res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
            }
          }
        } catch (streamErr) {
          if (fullText.length > 0) {
            console.warn(`[openaiService] ${model} broke mid-stream:`, streamErr.message);
            res.write(`data: ${JSON.stringify({ type: 'done', full: fullText })}\n\n`);
            res.end();
            return fullText;
          }
          throw streamErr;
        }
        res.write(`data: ${JSON.stringify({ type: 'done', full: fullText })}\n\n`);
        res.end();
        return fullText;
      } catch (e) {
        if (e.status === 429 || e.status === 503) {
          console.warn(`[openaiService] OpenAI stream ${model} unavailable`);
          continue;
        }
        console.error('[openaiService] OpenAI stream error:', e.message);
        break;
      }
    }
  }

  // 3. Streaming offline fallback
  return streamFallback(messages, userContext, res);
};

// ─── OFFLINE SMART FALLBACK ──────────────────────────────────────────────────
function smartFallback(messages, ctx = {}) {
  const q      = (messages[messages.length - 1]?.content || '').toLowerCase();
  const skills = ctx.resumeKeywords || [];
  const analysis = ctx.resumeAnalysis;
  const role   = analysis?.role || (skills.length ? `${skills[0]} developer` : 'software professional');

  let message = '';

  if (q.includes('salary') || q.includes('package') || q.includes('ctc') || q.includes('pay')) {
    message = `## Salary Expectations for ${role}

Based on current Indian market data (2025):

**Entry Level (0-2 years)**
- Bangalore / Hyderabad: ₹4L – ₹10L
- Mumbai / Pune: ₹3.5L – ₹8L

**Mid Level (2-5 years)**
- Bangalore: ₹10L – ₹22L
- Hyderabad: ₹9L – ₹20L

**Senior Level (5-8 years)**
- Top tech companies (MAANG-India): ₹25L – ₹60L
- Mid-tier product companies: ₹18L – ₹35L

💡 **Tip:** Always counter-offer by 15-20% above the first offer.`;
  } else if (q.includes('resume') || q.includes('cv')) {
    const kw = skills.slice(0, 8).join(', ') || 'your core technical skills';
    message = `## Resume Improvement Guide

Your skills (${kw}) are a great foundation. Key improvements:

**1. Professional Summary** — 3-4 lines with role, years of experience, and top achievements.

**2. STAR Format** — Every bullet: action verb + metric + impact.
- Example: "Reduced API latency by 40% using Redis caching"

**3. ATS Optimisation** — Match keywords from job descriptions exactly. Avoid tables or columns.

**4. Projects** — 2-3 projects with GitHub links, tech stack, and impact.`;
  } else if (q.includes('interview') || q.includes('prepare')) {
    message = `## Interview Preparation Roadmap

**Technical Rounds**
- DSA: 2-3 LeetCode problems daily (Easy → Medium → Hard)
- System Design: Study load balancers, caching, databases, message queues

**Behavioural (STAR Method)**
- Prepare 5-6 stories: conflict resolution, failure+learning, leadership, achievement

**Timeline**
- Week 1-2: DSA fundamentals + 20 LeetCode
- Week 3-4: System design basics
- Week 5-6: Mock interviews + STAR stories`;
  } else if (q.includes('skill') || q.includes('learn') || q.includes('roadmap')) {
    message = `## Learning Roadmap

**High Priority (immediate job search impact)**
- Docker & Kubernetes — required at 80% of top companies
- System Design fundamentals
- SQL + NoSQL (PostgreSQL + MongoDB/Redis)

**Medium Priority (6-month horizon)**
- AWS Cloud Platform
- CI/CD — GitHub Actions
- Testing — Jest / Cypress

**Emerging (future-proof)**
- AI/ML basics — Prompt engineering, LangChain
- Infrastructure as Code — Terraform`;
  } else if (q.includes('job') || q.includes('search') || q.includes('apply')) {
    message = `## Job Search Strategy (2025)

**1. Optimise Presence First**
- LinkedIn "Open to Work" (recruiters only)
- Pin best project/GitHub to profile

**2. Application Approach**
- 10-15 jobs/day; direct apply on company pages (3x higher response rate)
- Customise resume per role (5 min — worth it)

**3. Where to Search**
- Startups: Wellfound, instahyre.com
- MNCs: Company careers pages, Naukri
- Remote: We Work Remotely, Turing.com

Average search time: 2-4 months in current Indian market.`;
  } else {
    message = `I'm SmartJob AI — your personal career assistant. I can help with:

- 📄 **Resume review & ATS optimisation**
- 💰 **Salary negotiation & market rates** (India-focused)
- 🎯 **Interview preparation** (technical + behavioural)
- 🗺️ **Learning roadmaps & skill gaps**
- 🔍 **Job search strategy**
- 💡 **Any coding, tech, or general question**

What would you like help with today?

> ⚠️ *Note: The AI service is currently running in offline mode. Add your API key in Settings for full AI responses.*`;
  }

  return { message, model: 'offline-fallback', confidence_score: 0.7 };
}

async function streamFallback(messages, ctx, res) {
  const { message } = smartFallback(messages, ctx);
  const words = message.split(' ');
  let accumulated = '';
  for (const word of words) {
    const token = (accumulated ? ' ' : '') + word;
    accumulated += token;
    res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
    await new Promise(r => setTimeout(r, 15));
  }
  res.write(`data: ${JSON.stringify({ type: 'done', full: accumulated })}\n\n`);
  res.end();
  return accumulated;
}

// Export helpers for existing callers
module.exports.buildSystemMessage = buildSystemMessage;
module.exports.smartFallback = smartFallback;
