/**
 * geminiService.js
 * Google Gemini API integration (gemini-1.5-flash / gemini-1.5-pro)
 * Streaming via SSE — mirrors the interface of openaiService.chatStream
 */

const axios = require('axios');

const GEMINI_BASE  = 'https://generativelanguage.googleapis.com/v1beta/models';
const GEMINI_MODEL = 'gemini-flash-latest'; // fast + free tier friendly
const FALLBACK_MODEL = 'gemini-pro-latest';

/**
 * Test if a Gemini API key is valid
 */
module.exports.testGeminiKey = async (apiKey) => {
  try {
    const url = `${GEMINI_BASE}/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
    const res = await axios.post(url, {
      contents: [{ role: 'user', parts: [{ text: 'Say "ok" in one word.' }] }],
    }, { timeout: 8000 });
    return { valid: true, model: GEMINI_MODEL, response: res.data?.candidates?.[0]?.content?.parts?.[0]?.text };
  } catch (e) {
    const status = e.response?.status;
    const msg    = e.response?.data?.error?.message || e.message;
    return { valid: false, error: msg, status };
  }
};

/**
 * Non-streaming Gemini chat
 */
module.exports.chat = async (messages, systemPrompt, apiKey) => {
  const url = `${GEMINI_BASE}/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
  try {
    const contents = buildContents(messages);
    const res = await axios.post(url, {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { maxOutputTokens: 2000, temperature: 0.7 },
    }, { timeout: 30000 });

    const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { message: text, model: GEMINI_MODEL };
  } catch (e) {
    // Try fallback model
    if (e.response?.status === 404 || e.response?.status === 400) {
      return module.exports.chat_fallback(messages, systemPrompt, apiKey);
    }
    throw e;
  }
};

module.exports.chat_fallback = async (messages, systemPrompt, apiKey) => {
  const url = `${GEMINI_BASE}/${FALLBACK_MODEL}:generateContent?key=${apiKey}`;
  const contents = buildContents(messages);
  const res = await axios.post(url, {
    contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n---\n${messages[messages.length-1]?.content}` }] }],
    generationConfig: { maxOutputTokens: 2000, temperature: 0.7 },
  }, { timeout: 30000 });
  const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { message: text, model: FALLBACK_MODEL };
};

/**
 * Streaming Gemini chat — writes SSE events to Express res
 */
module.exports.chatStream = async (messages, systemPrompt, apiKey, res) => {
  const url = `${GEMINI_BASE}/${GEMINI_MODEL}:streamGenerateContent?alt=sse&key=${apiKey}`;
  try {
    const contents = buildContents(messages);
    const response = await axios.post(url, {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { maxOutputTokens: 2000, temperature: 0.7 },
    }, {
      timeout: 60000,
      responseType: 'stream',
    });

    let fullText = '';
    let buffer = '';

    await new Promise((resolve, reject) => {
      response.data.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          if (!raw || raw === '[DONE]') continue;
          try {
            const parsed = JSON.parse(raw);
            const token = parsed?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (token) {
              fullText += token;
              res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
            }
          } catch {}
        }
      });

      response.data.on('end', resolve);
      response.data.on('error', reject);
    });

    res.write(`data: ${JSON.stringify({ type: 'done', full: fullText })}\n\n`);
    res.end();
    return fullText;
  } catch (e) {
    console.error('Gemini stream error:', e.response?.data || e.message);
    // Fallback to non-streaming
    try {
      const r = await module.exports.chat(messages, systemPrompt, apiKey);
      const text = r.message;
      // Simulate streaming
      const words = text.split(' ');
      let acc = '';
      for (const word of words) {
        const token = (acc ? ' ' : '') + word;
        acc += token;
        res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
        await new Promise(r => setTimeout(r, 15));
      }
      res.write(`data: ${JSON.stringify({ type: 'done', full: acc })}\n\n`);
      res.end();
      return acc;
    } catch (e2) {
      res.write(`data: ${JSON.stringify({ type: 'error', token: '\n\n⚠️ Gemini API error. Please check your key.' })}\n\n`);
      res.write(`data: ${JSON.stringify({ type: 'done', full: '' })}\n\n`);
      res.end();
      return '';
    }
  }
};

// Convert OpenAI-style message array → Gemini contents format
function buildContents(messages) {
  return messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
}
