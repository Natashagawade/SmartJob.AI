import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getAssistantHistory, clearAssistantHistory } from '../services/api';
import { auth } from '../firebase';
import {
  Send, Copy, Trash2, Loader2, User, Zap, Check,
  Lightbulb, TrendingUp, BookOpen, DollarSign,
  Briefcase, Map, StopCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || '/api';

// ─── Suggestion prompts ────────────────────────────────────────────
const PROMPTS = [
  { icon: Briefcase,  text: 'What jobs match my resume skills?' },
  { icon: BookOpen,   text: 'Give me a learning roadmap for my next role' },
  { icon: Lightbulb,  text: 'How can I improve my resume for ATS?' },
  { icon: DollarSign, text: 'What is the market salary for my profile in Bangalore?' },
  { icon: TrendingUp, text: 'How should I prepare for a system design interview?' },
  { icon: Map,        text: 'Write a cold outreach message to a hiring manager' },
];

// ─── Markdown → JSX renderer ──────────────────────────────────────
function applyInline(text) {
  // Bold **text** and `code`
  const parts = text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**'))
      return <strong key={i} className="text-white font-semibold">{p.slice(2, -2)}</strong>;
    if (p.startsWith('`') && p.endsWith('`'))
      return <code key={i} className="px-1.5 py-0.5 rounded text-[#60a5fa] text-[13px]"
        style={{ background: '#1A2A3A', fontFamily: 'monospace' }}>{p.slice(1, -1)}</code>;
    return p;
  });
}

function MarkdownBlock({ text }) {
  if (!text) return null;

  const lines = text.split('\n');
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <div key={i} className="rounded-xl overflow-hidden my-2" style={{ background: '#0D1117', border: '1px solid #2A2A2A' }}>
          {lang && <div className="px-4 py-1.5 text-[10px] font-bold tracking-widest uppercase text-[#444]" style={{ background: '#161616', borderBottom: '1px solid #2A2A2A' }}>{lang}</div>}
          <pre className="p-4 text-[13px] overflow-x-auto" style={{ color: '#e6edf3', fontFamily: 'Menlo, Monaco, Consolas, monospace', lineHeight: 1.6 }}>
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      i++;
      continue;
    }

    // H2 heading
    if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className="text-base font-bold text-white mt-4 mb-2">{applyInline(line.slice(3))}</h2>);
      i++; continue;
    }
    // H3 heading
    if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className="text-sm font-bold text-white mt-3 mb-1.5">{applyInline(line.slice(4))}</h3>);
      i++; continue;
    }

    // Bullet list — collect consecutive items
    if (line.match(/^[-*]\s/)) {
      const items = [];
      while (i < lines.length && lines[i].match(/^[-*]\s/)) {
        items.push(lines[i].replace(/^[-*]\s/, ''));
        i++;
      }
      elements.push(
        <ul key={i} className="space-y-1.5 my-1.5">
          {items.map((item, j) => (
            <li key={j} className="flex items-start gap-2 text-sm text-[#BFBFBF]">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: '#4ade80' }} />
              <span>{applyInline(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (line.match(/^\d+\.\s/)) {
      const items = [];
      while (i < lines.length && lines[i].match(/^\d+\.\s/)) {
        const m = lines[i].match(/^(\d+)\.\s(.*)/);
        items.push({ num: m[1], text: m[2] });
        i++;
      }
      elements.push(
        <ol key={i} className="space-y-1.5 my-1.5">
          {items.map((item, j) => (
            <li key={j} className="flex items-start gap-2.5 text-sm text-[#BFBFBF]">
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5"
                style={{ background: 'rgba(167,139,250,.15)', color: '#a78bfa', border: '1px solid rgba(167,139,250,.2)' }}>
                {item.num}
              </span>
              <span>{applyInline(item.text)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Divider
    if (line.match(/^---+$/)) {
      elements.push(<hr key={i} className="my-3" style={{ borderColor: '#2A2A2A' }} />);
      i++; continue;
    }

    // Empty line
    if (!line.trim()) {
      elements.push(<div key={i} className="h-1.5" />);
      i++; continue;
    }

    // Regular paragraph
    elements.push(<p key={i} className="text-sm text-[#BFBFBF] leading-relaxed">{applyInline(line)}</p>);
    i++;
  }

  return <div className="space-y-0.5">{elements}</div>;
}

// ─── Copy button with check flash ─────────────────────────────────
function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy}
      className="flex items-center gap-1 text-[11px] transition-colors"
      style={{ color: copied ? '#4ade80' : '#444' }}
      onMouseEnter={e => !copied && (e.currentTarget.style.color = '#6B6B6B')}
      onMouseLeave={e => !copied && (e.currentTarget.style.color = '#444')}>
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

// ─── Message bubble ────────────────────────────────────────────────
function Bubble({ msg, isThinking }) {
  const isUser = msg.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1"
          style={{ background: 'linear-gradient(135deg,#4c1d95,#1e1b4b)', border: '1px solid rgba(167,139,250,.3)' }}>
          <Zap className="w-4 h-4 text-[#a78bfa]" />
        </div>
      )}

      <div className={`flex flex-col gap-1 ${isUser ? 'items-end max-w-[75%]' : 'items-start max-w-[85%]'}`}>
        {isUser ? (
          <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm"
            style={{ background: '#fff', color: '#000' }}>
            {msg.content}
          </div>
        ) : (
          <div className="px-4 py-3 rounded-2xl rounded-tl-sm"
            style={{ background: '#111', border: '1px solid #1E1E1E', minWidth: 60 }}>
            {isThinking ? (
              <div className="flex items-center gap-2 py-0.5">
                <div className="flex gap-1">
                  {[0, 1, 2].map(n => (
                    <div key={n} className="w-2 h-2 rounded-full"
                      style={{
                        background: '#a78bfa',
                        animation: `bounce 1.2s ease-in-out ${n * 0.15}s infinite`,
                      }} />
                  ))}
                </div>
                <span className="text-xs text-[#555]">Thinking…</span>
              </div>
            ) : (
              <MarkdownBlock text={msg.content} />
            )}
          </div>
        )}

        {!isUser && !isThinking && msg.content && (
          <CopyButton text={msg.content} />
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1"
          style={{ background: '#1E1E1E', border: '1px solid #2A2A2A' }}>
          <User className="w-4 h-4 text-[#BFBFBF]" />
        </div>
      )}
    </div>
  );
}

// ─── Streaming bubble ───────────────────────────────────────────────
function StreamBubble({ text }) {
  return (
    <div className="flex gap-3 justify-start">
      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1"
        style={{ background: 'linear-gradient(135deg,#4c1d95,#1e1b4b)', border: '1px solid rgba(167,139,250,.3)' }}>
        <Zap className="w-4 h-4 text-[#a78bfa]" />
      </div>
      <div className="max-w-[85%] px-4 py-3 rounded-2xl rounded-tl-sm"
        style={{ background: '#111', border: '1px solid #1E1E1E' }}>
        <MarkdownBlock text={text} />
        <span className="inline-block w-0.5 h-3.5 ml-0.5 translate-y-0.5 rounded"
          style={{ background: '#a78bfa', animation: 'blink 0.7s step-end infinite' }} />
      </div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────
export default function AssistantPage() {
  const [history, setHistory] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [histLoading, setHistLoading] = useState(true);
  const [activeModel, setActiveModel] = useState(null); // track which AI model responded
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const readerRef = useRef(null);

  // Auto-scroll
  const scrollBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollBottom(); }, [history, streamText, thinking, scrollBottom]);

  // Load history
  useEffect(() => {
    getAssistantHistory()
      .then(r => setHistory((r.data || []).map(m => ({
        role: m.role, content: m.content, _id: m._id,
      }))))
      .catch(() => {})
      .finally(() => setHistLoading(false));
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
  }, [input]);

  // ── Send message ──────────────────────────────────────────────────
  const handleSend = useCallback(async (text) => {
    const msg = (text || input).trim();
    if (!msg || streaming) return;

    setInput('');
    setStreaming(true);
    setThinking(true);
    setStreamText('');

    const userMsg = { role: 'user', content: msg, _id: `u_${Date.now()}` };
    setHistory(prev => [...prev, userMsg]);

    try {
      const firebaseUser = auth.currentUser;
      const token = firebaseUser ? await firebaseUser.getIdToken() : null;

      const response = await fetch(`${API_URL}/assistant/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message: msg }),
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const reader = response.body.getReader();
      readerRef.current = reader;
      const decoder = new TextDecoder();
      let accumulated = '';
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep incomplete line

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const evt = JSON.parse(line.slice(6));
            if (evt.type === 'model') {
              setActiveModel(evt.model);
            } else if (evt.type === 'token') {
              setThinking(false);
              accumulated += evt.token;
              setStreamText(accumulated);
            } else if (evt.type === 'done' || evt.type === 'error') {
              const finalText = accumulated || evt.full || '';
              setStreamText('');
              setThinking(false);
              if (finalText) {
                setHistory(prev => [...prev, {
                  role: 'assistant',
                  content: finalText,
                  _id: `a_${Date.now()}`,
                }]);
              }
            }
          } catch {}
        }
      }
    } catch (e) {
      console.error('Stream error:', e);
      // Fallback to /message endpoint
      try {
        const { sendMessage } = await import('../services/api');
        const r = await sendMessage(msg);
        const reply = r.data.message || 'Sorry, something went wrong.';
        setStreamText('');
        setThinking(false);
        setHistory(prev => [...prev, {
          role: 'assistant', content: reply, _id: `a_${Date.now()}`,
        }]);
      } catch {
        setThinking(false);
        setStreamText('');
        toast.error('Could not reach the AI. Please try again.');
      }
    } finally {
      setStreaming(false);
      setThinking(false);
      readerRef.current = null;
      setTimeout(() => textareaRef.current?.focus(), 80);
    }
  }, [input, streaming]);

  // Stop streaming
  const handleStop = () => {
    try { readerRef.current?.cancel(); } catch {}
    setStreaming(false);
    setThinking(false);
    if (streamText) {
      setHistory(prev => [...prev, {
        role: 'assistant', content: streamText, _id: `a_${Date.now()}`,
      }]);
    }
    setStreamText('');
  };

  const handleClear = async () => {
    if (!window.confirm('Clear conversation history?')) return;
    try {
      await clearAssistantHistory();
      setHistory([]);
      setStreamText('');
      toast.success('Conversation cleared');
    } catch { toast.error('Failed to clear'); }
  };

  const handleKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const showThinking = thinking && !streamText;
  const showStream   = streaming && !!streamText;

  return (
    <div className="h-[calc(100vh-56px)] flex flex-col" style={{ background: '#030303' }}>

      {/* ── Style injection for animations ── */}
      <style>{`
        @keyframes bounce {
          0%,80%,100% { transform:translateY(0); }
          40% { transform:translateY(-5px); }
        }
        @keyframes blink {
          0%,100% { opacity:1; }
          50% { opacity:0; }
        }
      `}</style>

      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 py-3.5 shrink-0"
        style={{ borderBottom: '1px solid #151515', background: 'rgba(3,3,3,.95)', backdropFilter: 'blur(16px)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#4c1d95,#1e1b4b)', border: '1px solid rgba(167,139,250,.25)' }}>
            <Zap className="w-5 h-5 text-[#a78bfa]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-white text-sm tracking-tight">SmartJob AI</h1>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(167,139,250,.15)', color: '#a78bfa', border: '1px solid rgba(167,139,250,.2)' }}>v2</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full" style={{
                background: streaming ? '#fbbf24' : '#4ade80',
                animation: 'pulse 2s ease-in-out infinite',
              }} />
              <span className="text-[11px] text-[#555]">
                {streaming ? 'Responding…' : activeModel ? `${activeModel} · Ready` : 'Gemini + GPT · Ask me anything'}
              </span>
            </div>
          </div>
        </div>

        {history.length > 0 && !streaming && (
          <button onClick={handleClear}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl transition-all"
            style={{ color: '#666', border: '1px solid #1E1E1E', background: 'transparent' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#f87171'; e.currentTarget.style.borderColor = 'rgba(248,113,113,.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#666'; e.currentTarget.style.borderColor = '#1E1E1E'; }}>
            <Trash2 className="w-3.5 h-3.5" />Clear
          </button>
        )}
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto scroll-smooth">
        <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">

          {histLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-[#333]" />
            </div>

          ) : history.length === 0 && !streaming ? (
            /* Welcome screen */
            <div className="flex flex-col items-center pt-12 pb-6 space-y-10 animate-fade-up">
              <div className="text-center space-y-3">
                <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto"
                  style={{ background: 'linear-gradient(135deg,#4c1d95,#1e1b4b)', border: '1px solid rgba(167,139,250,.3)', boxShadow: '0 0 60px rgba(167,139,250,.15)' }}>
                  <Zap className="w-9 h-9 text-[#a78bfa]" />
                </div>
                <h2 className="text-2xl font-extrabold text-white tracking-tight">SmartJob AI <span style={{color:'#a78bfa'}}>v2</span></h2>
                <p className="text-sm text-[#555] max-w-sm mx-auto leading-relaxed">
                  Powered by Gemini &amp; GPT. Ask about jobs, résumés, salaries, interviews, or anything else.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[10px] px-2 py-1 rounded-full" style={{background:'rgba(74,222,128,.08)',color:'#4ade80',border:'1px solid rgba(74,222,128,.2)'}}>● Gemini 2.0 Flash</span>
                  <span className="text-[10px] px-2 py-1 rounded-full" style={{background:'rgba(167,139,250,.08)',color:'#a78bfa',border:'1px solid rgba(167,139,250,.2)'}}>GPT-4o mini fallback</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-2xl">
                {PROMPTS.map(({ icon: Icon, text }) => (
                  <button key={text} onClick={() => handleSend(text)}
                    className="flex items-center gap-3 text-left px-4 py-3.5 rounded-xl text-sm transition-all group"
                    style={{ background: '#0D0D0D', border: '1px solid #1A1A1A', color: '#888' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#2A2A2A'; e.currentTarget.style.color = '#BFBFBF'; e.currentTarget.style.background = '#111'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#1A1A1A'; e.currentTarget.style.color = '#888'; e.currentTarget.style.background = '#0D0D0D'; }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: 'rgba(167,139,250,.08)', border: '1px solid rgba(167,139,250,.15)' }}>
                      <Icon className="w-3.5 h-3.5 text-[#a78bfa]" />
                    </div>
                    <span className="flex-1 leading-snug">{text}</span>
                  </button>
                ))}
              </div>
            </div>

          ) : (
            <>
              {history.map((msg, i) => (
                <Bubble key={msg._id || i} msg={msg} isThinking={false} />
              ))}
              {showThinking && <Bubble msg={{ role: 'assistant', content: '' }} isThinking />}
              {showStream && <StreamBubble text={streamText} />}
            </>
          )}

          <div ref={bottomRef} className="h-2" />
        </div>
      </div>

      {/* ── Input bar ── */}
      <div className="shrink-0 px-4 py-4" style={{ borderTop: '1px solid #111', background: '#030303' }}>
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-3 rounded-2xl px-4 py-3 transition-all"
            style={{ background: '#0D0D0D', border: '1px solid #1E1E1E' }}
            onFocusCapture={e => e.currentTarget.style.borderColor = '#2A2A2A'}
            onBlurCapture={e => e.currentTarget.style.borderColor = '#1E1E1E'}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message SmartJob AI…"
              rows={1}
              disabled={streaming}
              className="flex-1 resize-none text-sm text-white placeholder-[#444] outline-none bg-transparent leading-relaxed"
              style={{ minHeight: 24, maxHeight: 160, overflowY: 'auto', fontFamily: 'inherit' }}
            />
            <div className="flex items-center gap-2 shrink-0">
              {streaming ? (
                <button onClick={handleStop} title="Stop generating"
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                  style={{ background: '#1E1E1E', border: '1px solid #2A2A2A', color: '#f87171' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#2A1A1A'}
                  onMouseLeave={e => e.currentTarget.style.background = '#1E1E1E'}>
                  <StopCircle className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={() => handleSend()}
                  disabled={!input.trim()}
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                  style={{
                    background: input.trim() ? '#fff' : '#1A1A1A',
                    color: input.trim() ? '#000' : '#333',
                    border: '1px solid transparent',
                  }}>
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          <p className="text-[10px] text-[#222] text-center mt-2">
            Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}
