import axios from 'axios';
import { auth } from '../firebase';

const api = axios.create({ baseURL: process.env.REACT_APP_API_URL || '/api' });

api.interceptors.request.use(async cfg => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    cfg.headers.Authorization = `Bearer ${token}`;
  }
  return cfg;
});

// Auth
export const loginUser = () => api.post('/auth/login');
export const getMe = () => api.get('/auth/me');

// Jobs
export const searchJobs = (role, location = '', filters = {}) =>
  api.get('/jobs', { params: { role, location, ...filters } });

// Saved Jobs
export const getSaved = () => api.get('/saved');
export const saveJob = data => api.post('/saved', data);
export const unsaveJob = jobId => api.delete(`/saved/${jobId}`);

// Tracker
export const getTracker = () => api.get('/tracker');
export const addToTracker = data => api.post('/tracker', data);
export const updateTrackerStatus = (id, status) => api.patch(`/tracker/${id}/status`, { status });
export const removeFromTracker = id => api.delete(`/tracker/${id}`);

// Resume
export const uploadResume = fd =>
  api.post('/resume/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
export const getKeywords = () => api.get('/resume/keywords');
export const getResumeAnalysis = () => api.get('/resume/analysis');

// Alerts
export const getAlerts = () => api.get('/alerts');
export const createAlert = (role, location) => api.post('/alerts', { role, location });
export const deleteAlert = id => api.delete(`/alerts/${id}`);
export const toggleAlert = id => api.patch(`/alerts/${id}/toggle`);

// History (search history)
export const getHistory = () => api.get('/history');
export const deleteHistory = id => api.delete(`/history/${id}`);
export const clearHistory = () => api.delete('/history');

// Dashboard
export const getDashboard = () => api.get('/dashboard');
export const getAnalytics = () => api.get('/dashboard/analytics');

// AI Assistant
export const getAssistantHistory = () => api.get('/assistant/history');
export const sendMessage = message => api.post('/assistant/message', { message });
export const sendChatMessage = (message, conversationHistory = []) =>
  api.post('/assistant/chat', { message, conversationHistory });
export const clearAssistantHistory = () => api.delete('/assistant/history');

// Settings
export const getSettings = () => api.get('/settings');
export const updateSettings = data => api.patch('/settings', data);

// AI Keys (user-owned OpenAI / Gemini keys)
export const getAIKeys         = ()           => api.get('/ai-keys');
export const testOpenAIKey     = key          => api.post('/ai-keys/test-openai', { key });
export const testGeminiKey     = key          => api.post('/ai-keys/test-gemini', { key });
export const saveAIKeys        = data         => api.post('/ai-keys/save', data);
export const deleteOpenAIKey   = ()           => api.delete('/ai-keys/openai');
export const deleteGeminiKey   = ()           => api.delete('/ai-keys/gemini');

// ── Progress Tracker ───────────────────────────────────────────────────────
export const getProgressProfile      = ()     => api.get('/progress/profile');
export const saveProgressProfile     = data   => api.put('/progress/profile', data);
export const analyzeProgress         = ()     => api.get('/progress/analyze');
export const getProgressHistory      = ()     => api.get('/progress/history');
export const updateProgressCerts     = data   => api.put('/progress/certifications', data);

// ── ATS Resume Checker ──────────────────────────────────────────────────────
export const analyzeATS    = formData => api.post('/ats/analyze', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const getATSHistory = ()       => api.get('/ats/history');

export default api;
