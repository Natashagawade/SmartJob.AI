/**
 * ConversationMemory — in-process session memory.
 *
 * Stores the last MAX_MESSAGES messages per sessionId (Firebase UID).
 * Memory auto-expires after SESSION_TTL_MS of inactivity.
 *
 * This is intentionally a lightweight in-memory store so it works
 * without any extra infrastructure. For production scale, swap the
 * Map for Redis with TTL keys.
 */

const MAX_MESSAGES   = 10;         // messages kept per session
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes inactivity → reset

const store = new Map(); // { sessionId → { messages: [], lastAccess: Date } }

/** Prune expired sessions every 10 minutes to prevent memory leaks. */
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of store.entries()) {
    if (now - session.lastAccess > SESSION_TTL_MS) store.delete(id);
  }
}, 10 * 60 * 1000);

/**
 * Retrieve the conversation history for a session.
 * @param {string} sessionId  — Firebase UID or any unique identifier
 * @returns {Array<{role:string, content:string}>}
 */
function getMemory(sessionId) {
  const session = store.get(sessionId);
  if (!session) return [];
  session.lastAccess = Date.now();
  return session.messages;
}

/**
 * Append a message and trim to MAX_MESSAGES.
 * @param {string} sessionId
 * @param {'user'|'assistant'} role
 * @param {string} content
 */
function addMessage(sessionId, role, content) {
  if (!store.has(sessionId)) {
    store.set(sessionId, { messages: [], lastAccess: Date.now() });
  }
  const session = store.get(sessionId);
  session.messages.push({ role, content });
  if (session.messages.length > MAX_MESSAGES) {
    session.messages = session.messages.slice(-MAX_MESSAGES);
  }
  session.lastAccess = Date.now();
}

/**
 * Clear a session's memory (e.g., on user logout or explicit reset).
 * @param {string} sessionId
 */
function clearMemory(sessionId) {
  store.delete(sessionId);
}

/**
 * Return current memory size (for logging/debug).
 */
function memoryStats() {
  return { sessions: store.size, maxMessages: MAX_MESSAGES, ttlMinutes: SESSION_TTL_MS / 60000 };
}

module.exports = { getMemory, addMessage, clearMemory, memoryStats };
