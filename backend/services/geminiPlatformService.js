/**
 * geminiPlatformService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Platform-level Google Gemini integration using the official SDK.
 * Used as the PRIMARY AI engine when no user-supplied key exists.
 *
 * Model cascade: gemini-2.0-flash → gemini-1.5-flash → gemini-1.5-pro
 * Falls back gracefully so the assistant always responds.
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

const MODEL_CASCADE = [
  'gemini-flash-latest',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

function getClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  return new GoogleGenerativeAI(key);
}

/**
 * Non-streaming Gemini completion.
 * @param {string}  systemPrompt  Full system instruction string
 * @param {Array}   messages      [{role:'user'|'assistant', content:string}]
 * @param {string}  userMessage   The latest user turn
 * @returns {Promise<{text:string, model:string}>}
 */
async function geminiChat(systemPrompt, messages, userMessage) {
  const genAI = getClient();
  if (!genAI) throw new Error('GEMINI_API_KEY not configured');

  // Convert OpenAI-style history → Gemini contents format
  const history = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  let lastErr;
  for (const modelName of MODEL_CASCADE) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: systemPrompt,
        generationConfig: {
          maxOutputTokens: 4096,
          temperature: 0.3,
        },
      });

      const chat = model.startChat({ history });
      const result = await chat.sendMessage(userMessage);
      const text = result.response.text();

      console.log(`[GeminiPlatform] model=${modelName} chars=${text.length}`);
      return { text, model: modelName };
    } catch (e) {
      lastErr = e;
      const code = e.status || e.code;
      if (code === 429 || code === 503 || String(e.message).includes('overloaded')) {
        console.warn(`[GeminiPlatform] ${modelName} overloaded, trying next…`);
        continue;
      }
      throw e;
    }
  }
  throw lastErr || new Error('All Gemini platform models exhausted');
}

/**
 * Streaming Gemini completion — writes SSE events directly to Express res.
 * @param {string}   systemPrompt
 * @param {Array}    messages      prior turns (OpenAI format)
 * @param {string}   userMessage
 * @param {Response} res           Express response object
 * @returns {Promise<string>}      full accumulated text
 */
async function geminiChatStream(systemPrompt, messages, userMessage, res) {
  const genAI = getClient();
  if (!genAI) throw new Error('GEMINI_API_KEY not configured');

  const history = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  let lastErr;
  for (const modelName of MODEL_CASCADE) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: systemPrompt,
        generationConfig: {
          maxOutputTokens: 4096,
          temperature: 0.3,
        },
      });

      const chat = model.startChat({ history });
      const streamResult = await chat.sendMessageStream(userMessage);

      let fullText = '';
      try {
        for await (const chunk of streamResult.stream) {
          const token = chunk.text();
          if (token) {
            fullText += token;
            res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
          }
        }
      } catch (streamErr) {
        // If it fails mid-stream (e.g. Failed to parse stream), we can't retry gracefully.
        if (fullText.length > 0) {
          console.warn(`[GeminiPlatform/stream] ${modelName} broke mid-stream:`, streamErr.message);
          res.write(`data: ${JSON.stringify({ type: 'done', full: fullText })}\n\n`);
          res.end();
          return fullText;
        }
        throw streamErr;
      }

      res.write(`data: ${JSON.stringify({ type: 'done', full: fullText })}\n\n`);
      res.end();

      console.log(`[GeminiPlatform/stream] model=${modelName} chars=${fullText.length}`);
      return fullText;
    } catch (e) {
      // If we already returned fullText above, this block won't hit.
      lastErr = e;
      const code = e.status || e.code;
      if (code === 429 || code === 503 || String(e.message).includes('overloaded')) {
        console.warn(`[GeminiPlatform/stream] ${modelName} overloaded, trying next…`);
        continue;
      }
      throw e;
    }
  }
  throw lastErr || new Error('All Gemini streaming models exhausted');
}

module.exports = { geminiChat, geminiChatStream };
