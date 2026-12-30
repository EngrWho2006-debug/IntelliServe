import { useEffect, useRef, useState } from 'react';
import {
  Send,
  Bot,
  User as UserIcon,
  AlertTriangle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import apiClient, { getApiErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import { Spinner } from '../components/Spinner';

const SESSION_KEY = 'intelliserve_chat_session_id';

const SUGGESTIONS = [
  'Where can I download my latest invoice?',
  'Can you track my recent order delivery?',
  'My dashboard keeps throwing an error after login.',
  'Please escalate me to a human agent about a refund.',
];

function createSessionId() {
  return `session-${Math.random().toString(36).slice(2, 10)}`;
}

export default function ChatPage() {
  const [sessionId, setSessionId] = useState(
    () => localStorage.getItem(SESSION_KEY) || createSessionId()
  );
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [isEscalated, setIsEscalated] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(SESSION_KEY, sessionId);
    let active = true;

    async function loadHistory() {
      setLoadingHistory(true);
      try {
        const { data } = await apiClient.get(`/api/chat/${sessionId}`);
        if (active) {
          setMessages(data || []);
          setIsEscalated((data || []).some((m) => m.escalated));
        }
      } catch {
        // Fresh session has no history yet
        if (active) {
          setMessages([]);
          setIsEscalated(false);
        }
      } finally {
        if (active) setLoadingHistory(false);
      }
    }

    loadHistory();
    return () => {
      active = false;
    };
  }, [sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    setError('');
    setInput('');
    setSending(true);

    try {
      const { data } = await apiClient.post('/api/chat', {
        session_id: sessionId,
        message: text,
      });
      setMessages((prev) => [...prev, data.user_message, data.assistant_message]);
      if (data.escalated) {
        setIsEscalated(true);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to send chat message.'));
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  const handleNewSession = () => {
    const fresh = createSessionId();
    setSessionId(fresh);
    setMessages([]);
    setIsEscalated(false);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[520px] flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Support Chatbot</h2>
          <p className="text-sm text-slate-400">
            Session: <span className="font-mono text-xs text-indigo-300">{sessionId}</span>
          </p>
        </div>
        <button type="button" onClick={handleNewSession} className="btn-secondary">
          <RotateCcw className="h-4 w-4" />
          <span>New Conversation</span>
        </button>
      </div>

      {/* Escalation Banner */}
      {isEscalated && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-rose-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <p className="text-sm font-semibold">Escalated to Human Support</p>
            <p className="mt-0.5 text-xs text-rose-200/90">
              This conversation has been flagged for a live specialist with your full context.
            </p>
          </div>
        </div>
      )}

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {/* Chat Container */}
      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Messages Feed */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {loadingHistory ? (
            <div className="flex h-full items-center justify-center">
              <Spinner label="Loading conversation history..." />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-6">
              <EmptyState
                icon={Bot}
                title="Start a support conversation"
                description="Ask about billing, order tracking, technical issues, or request a human agent to trigger escalation."
              />
              <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-left text-xs text-slate-300 transition hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                      isUser
                        ? 'border-indigo-500/30 bg-indigo-500/20 text-indigo-300'
                        : 'border-slate-700 bg-slate-800 text-violet-300'
                    }`}
                  >
                    {isUser ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>

                  <div
                    className={`max-w-[82%] space-y-1.5 sm:max-w-[70%] ${
                      isUser ? 'items-end text-right' : 'items-start text-left'
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'rounded-tr-sm bg-indigo-600 text-white'
                          : 'rounded-tl-sm border border-slate-700/80 bg-slate-800/80 text-slate-100'
                      }`}
                    >
                      {msg.message}
                    </div>
                    <div
                      className={`flex flex-wrap items-center gap-2 text-[11px] text-slate-500 ${
                        isUser ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isUser && msg.intent && <StatusBadge value={msg.intent} />}
                      {msg.escalated && (
                        <StatusBadge value="critical" label="Escalated" />
                      )}
                      <span>
                        {new Date(msg.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-violet-300">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-tl-sm border border-slate-700/80 bg-slate-800/80 px-4 py-3">
                <Spinner className="h-4 w-4 text-indigo-400" label="Thinking..." />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-t border-slate-800/80 bg-slate-950/60 p-3 sm:p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a customer message (e.g., ask about billing or say 'human agent')..."
            className="input-field flex-1"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="btn-primary shrink-0 px-5"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
