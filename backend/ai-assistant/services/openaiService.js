/**
 * AI Assistant — Unified AI Service  (v2)
 * ─────────────────────────────────────────────────────────────────────────────
 * Adapter for the /api/assistant/chat endpoint (non-streaming JSON response).
 *
 * Model priority:
 *   1. Gemini platform key  (GEMINI_API_KEY)  — free, fast, powerful
 *   2. OpenAI platform key  (OPENAI_API_KEY)  — paid, high quality
 *   3. Offline smart fallback                  — always responds
 *
 * Future: swap generateAssistantResponse() for a RAG / function-calling flow.
 */

require('dotenv').config();
const { geminiChat }         = require('../../services/geminiPlatformService');
const { buildSystemMessage, smartFallback } = require('../../services/openaiService');

// OpenAI model preference
const OPENAI_MODELS = ['gpt-4o-mini', 'gpt-3.5-turbo'];

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) return null;
  const { default: OpenAI } = require('openai');
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

/**
 * Generate an assistant reply (non-streaming).
 *
 * @param {string} prompt              — the user's latest message
 * @param {Array}  conversationHistory — [{role,content}] prior turns (max 10)
 * @param {Object} userContext         — optional user profile context
 * @returns {Promise<{reply:string, model:string, latencyMs:number}>}
 */
async function generateAssistantResponse(prompt, conversationHistory = [], userContext = {}) {
  const startTime   = Date.now();
  const systemPrompt = buildSystemMessage(userContext);
  const history      = conversationHistory.slice(-10);

  // ── 1. Gemini platform ──────────────────────────────────────────────────────
  if (process.env.GEMINI_API_KEY) {
    try {
      const { text, model } = await geminiChat(systemPrompt, history, prompt);
      return { reply: text, model, latencyMs: Date.now() - startTime };
    } catch (e) {
      console.warn('[AI-Assistant] Gemini platform failed, trying OpenAI:', e.message);
    }
  }

  // ── 2. OpenAI platform ──────────────────────────────────────────────────────
  const oai = getOpenAIClient();
  if (oai) {
    for (const model of OPENAI_MODELS) {
      try {
        const messages = [
          { role: 'system', content: systemPrompt },
          ...history,
          { role: 'user', content: prompt },
        ];
        const completion = await oai.chat.completions.create({
          model,
          messages,
          max_tokens:  3000,
          temperature: 0.3,
        });
        const reply = completion.choices[0]?.message?.content?.trim() || '';
        console.log(`[AI-Assistant] OpenAI model=${model} latency=${Date.now() - startTime}ms`);
        return { reply, model, latencyMs: Date.now() - startTime };
      } catch (e) {
        if (e.status === 429 || e.status === 503) {
          console.warn(`[AI-Assistant] OpenAI ${model} unavailable, trying next…`);
          continue;
        }
        console.error('[AI-Assistant] OpenAI error:', e.message);
        break;
      }
    }
  }

  // ── 3. Offline fallback ─────────────────────────────────────────────────────
  console.warn('[AI-Assistant] All providers unavailable — using offline fallback');
  const msgs = [...history, { role: 'user', content: prompt }];
  const { message: reply } = smartFallback(msgs, userContext);
  return { reply, model: 'offline-fallback', latencyMs: Date.now() - startTime };
}

module.exports = { generateAssistantResponse };
