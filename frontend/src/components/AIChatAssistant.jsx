import React, { useState, useRef, useEffect } from 'react';
import Markdown from 'react-markdown';
import { Bot, X, Send, Sparkles, User, RefreshCw, RotateCcw } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { API_BASE_URL } from '../config';
import { fetchWithTimeout } from '../utils/api';
import AIDisclaimer from './AIDisclaimer';

const SUGGESTIONS = [
  'Analyze my portfolio cash & risk',
  'Is RELIANCE.NS good to buy right now?',
  'Explain RSI & MACD indicators simply',
  'Top strategies for Indian stock trading',
];

const INITIAL_GREETING = {
  id: 1,
  sender: 'bot',
  isGreeting: true,
  text: 'Namaste! I am **StockSensei AI**. Ask me anything about Indian stocks, portfolio strategies, or indicator technicals!',
};

const MARKDOWN_COMPONENTS = {
  p: ({ children }) => <p className="mb-1.5 last:mb-0">{children}</p>,
  strong: ({ children }) => <strong className="font-bold text-slate-50">{children}</strong>,
  em: ({ children }) => <em className="italic text-slate-300">{children}</em>,
  ul: ({ children }) => <ul className="list-disc pl-4 space-y-1 my-1.5 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-4 space-y-1 my-1.5 last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  code: ({ children }) => (
    <code className="bg-slate-900/90 text-emerald-300 px-1 py-0.5 rounded font-mono text-[11px]">{children}</code>
  ),
  a: ({ children }) => <span className="underline text-emerald-300">{children}</span>,
};

function mapErrorMessage(status, errBody) {
  const code = errBody?.error_code;
  const retryAfter = errBody?.retry_after;
  if (code === 'rate_limited' || code === 'ai_rate_limited' || status === 429) {
    return retryAfter
      ? `Too many AI requests right now. Please wait ${retryAfter}s and retry.`
      : 'Too many AI requests right now. Please wait a moment and retry.';
  }
  if (code === 'ai_timeout' || status === 504) {
    return 'The AI model timed out while generating a response. Please retry.';
  }
  if (code === 'ai_not_configured' || status === 503) {
    return 'AI assistant is not configured on the server right now.';
  }
  if (code === 'ai_model_unavailable' || code === 'ai_upstream_error' || status === 502) {
    return errBody?.message || 'Temporary AI model issue. Please try again shortly.';
  }
  return errBody?.message || errBody?.detail || 'AI assistant is temporarily unavailable. Please try again shortly.';
}

export default function AIChatAssistant({ tickerContext = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showColdStartHint, setShowColdStartHint] = useState(false);
  const [serviceStatus, setServiceStatus] = useState('checking'); // 'checking' | 'online' | 'unavailable'
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, loading, showColdStartHint, isOpen]);

  // Focus input and check /api/ai/status when drawer opens
  useEffect(() => {
    if (!isOpen) return undefined;

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    let cancelled = false;
    setServiceStatus('checking');
    fetchWithTimeout(`${API_BASE_URL}/api/ai/status`, { method: 'GET' }, 10000)
      .then(async (res) => {
        if (!res.ok) throw new Error('Status check failed');
        const data = await res.json();
        if (!cancelled) {
          setServiceStatus(data?.available ? 'online' : 'unavailable');
        }
      })
      .catch(() => {
        if (!cancelled) setServiceStatus('unavailable');
      });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelled = true;
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSendMessage = async (textToSend, { isRetry = false, failedMsgId = null } = {}) => {
    const query = (textToSend !== undefined ? textToSend : input).trim();
    if (!query || loading) return;

    const failedIdx = isRetry && failedMsgId !== null ? messages.findIndex((m) => m.id === failedMsgId) : -1
    const baseMessages = failedIdx > 0 ? messages.slice(0, failedIdx - 1) : messages
    const historySnapshot = baseMessages
      .filter((m) => !m.isError && !m.isGreeting && m.id !== failedMsgId)
      .slice(-6)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

    if (isRetry && failedMsgId !== null) {
      setMessages((prev) => prev.filter((m) => m.id !== failedMsgId));
    } else {
      const userMsg = { id: Date.now(), sender: 'user', text: query };
      setMessages((prev) => [...prev, userMsg]);
      if (textToSend === undefined) setInput('');
    }

    setLoading(true);
    setShowColdStartHint(false);
    const coldStartTimer = setTimeout(() => {
      setShowColdStartHint(true);
    }, 8000);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;

      const payload = {
        message: query,
        ...(tickerContext ? { ticker_context: tickerContext } : {}),
        ...(historySnapshot.length > 0 ? { history: historySnapshot } : {}),
      };

      const res = await fetchWithTimeout(
        `${API_BASE_URL}/api/chat/assistant`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        },
        45000,
      );

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setServiceStatus('unavailable');
        const friendlyMsg = mapErrorMessage(res.status, errBody);
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            sender: 'bot',
            isError: true,
            retryQuery: query,
            text: friendlyMsg,
          },
        ]);
        return;
      }

      const data = await res.json();
      setServiceStatus('online');
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'bot', text: data.reply || 'No response generated.' },
      ]);
    } catch (err) {
      console.error('Chatbot error:', err);
      setServiceStatus('unavailable');
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          isError: true,
          retryQuery: query,
          text: err?.message || 'AI assistant is temporarily unavailable. Please try again shortly.',
        },
      ]);
    } finally {
      clearTimeout(coldStartTimer);
      setShowColdStartHint(false);
      setLoading(false);
    }
  };

  const statusMeta =
    serviceStatus === 'online'
      ? { dotClass: 'bg-emerald-500', text: 'Online', textClass: 'text-slate-400' }
      : serviceStatus === 'checking'
        ? { dotClass: 'bg-amber-400 animate-pulse', text: 'Checking...', textClass: 'text-slate-400' }
        : { dotClass: 'bg-rose-500', text: 'Unavailable', textClass: 'text-amber-300' };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 font-sans">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Assistant"
          title="AI Assistant"
          className="group relative flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-semibold p-3.5 xl:px-4 xl:py-3 rounded-full shadow-xl hover:shadow-emerald-500/25 transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          <div className="relative">
            <Bot className="w-6 h-6 text-slate-950" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-950"></span>
            </span>
          </div>
          <span className="hidden xl:inline font-bold tracking-wide">AI Assistant</span>
        </button>
      )}

      {/* Chat Box Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="StockSensei AI Assistant"
          className="w-[calc(100vw-2rem)] sm:w-[420px] h-[min(560px,calc(100vh-2rem))] bg-slate-900/95 backdrop-blur-md border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200"
        >
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <Bot className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                  StockSensei AI <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                </h3>
                <p className={`text-xs flex items-center gap-1.5 ${statusMeta.textClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}></span>
                  <span>{statusMeta.text}</span>
                  {tickerContext ? (
                    <span className="text-[10px] font-mono text-emerald-400/90 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                      {tickerContext}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close AI Assistant"
              className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages Body */}
          <div
            aria-live="polite"
            className="flex-1 p-4 overflow-y-auto space-y-3.5 scrollbar-thin scrollbar-thumb-slate-800"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                data-sender={m.sender}
                className={`flex gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.sender === 'bot' && (
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4 text-emerald-400" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] p-3 rounded-2xl text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-emerald-500 text-slate-950 font-medium rounded-tr-none shadow-md'
                      : m.isError
                        ? 'bg-rose-950/40 border border-rose-500/30 text-rose-100 rounded-tl-none'
                        : 'bg-slate-800/80 border border-slate-700/60 text-slate-200 rounded-tl-none'
                  }`}
                >
                  {m.sender === 'user' ? (
                    m.text.split('\n').map((line, idx) => (
                      <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
                        {line}
                      </p>
                    ))
                  ) : (
                    <Markdown components={MARKDOWN_COMPONENTS}>{m.text}</Markdown>
                  )}

                  {m.isError && m.retryQuery && (
                    <div className="mt-2 pt-2 border-t border-rose-500/20 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSendMessage(m.retryQuery, { isRetry: true, failedMsgId: m.id })}
                        disabled={loading}
                        aria-label="Retry failed message"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Retry
                      </button>
                    </div>
                  )}
                </div>
                {m.sender === 'user' && (
                  <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4 text-slate-300" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-2.5 items-start">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="bg-slate-800/80 border border-slate-700/60 p-3 rounded-2xl rounded-tl-none space-y-1 text-xs text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                    <span>Analyzing markets...</span>
                  </div>
                  {showColdStartHint && (
                    <p className="text-[11px] text-amber-300">
                      Waking up the server, this can take up to a minute...
                    </p>
                  )}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions Chips */}
          <div className="px-3 py-2 bg-slate-950/40 border-t border-slate-800/60 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(s)}
                disabled={loading}
                aria-label={`Ask: ${s}`}
                className="text-left text-[11px] leading-snug bg-slate-800/60 hover:bg-emerald-500/10 text-slate-300 hover:text-emerald-300 border border-slate-700/50 hover:border-emerald-500/30 px-2.5 py-1 rounded-full transition-all disabled:opacity-50 cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Persistent Disclaimer */}
          <div className="px-3 py-2 bg-slate-950/70 border-t border-slate-800/80">
            <AIDisclaimer compact />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AI about your portfolio, stocks..."
              aria-label="Ask AI Assistant"
              disabled={loading}
              maxLength={1000}
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-emerald-500/50 text-slate-100 text-xs px-3 py-2.5 rounded-xl outline-none transition-colors placeholder:text-slate-500 disabled:opacity-50"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!input.trim() || loading}
              className="p-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition-all disabled:opacity-40 disabled:hover:bg-emerald-500 shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-300"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
