import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, X, UserCheck, RotateCcw } from 'lucide-react';
import { api } from '../services/api.js';

const SESSION_STORAGE_KEY = 'eswar_chat_session_id';

function createSafeUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!id) {
      id = `web-${createSafeUuid()}`;
      sessionStorage.setItem(SESSION_STORAGE_KEY, id);
    }
    return id;
  } catch {
    return `web-${createSafeUuid()}`;
  }
}

export default function WhatsAppChatWidget({
  isOpen,
  onToggle,
  initialPrompt,
  onConsumeInitialPrompt,
  language,
  settings,
  t,
}) {
  const [sessionId, setSessionId] = useState(getOrCreateSessionId);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text:
        language === 'Tamil'
          ? 'வணக்கம்! ESWAR ARMY AND POLICE ACADEMY-க்கு வரவேற்கிறோம்.\nPolice, Army, அல்லது SSC பயிற்சி பற்றி எதை அறிய விரும்புகிறீர்கள்?'
          : 'வணக்கம்! ESWAR ARMY AND POLICE ACADEMY-க்கு வரவேற்கிறோம்.\nWelcome to ESWAR ARMY AND POLICE ACADEMY!\n\nAsk about Police, Army, or SSC training, fees, location, or type "Hi" to start.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [handoffRequested, setHandoffRequested] = useState(false);
  const listEndRef = useRef(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    let active = true;
    api
      .getChatHistory(sessionId)
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          setMessages(data.messages);
          setHandoffRequested(Boolean(data.humanHandoffRequested));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [sessionId]);

  useEffect(() => {
    if (isOpen && initialPrompt) {
      sendMessage(initialPrompt);
      onConsumeInitialPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPrompt]);

  async function sendMessage(textToSend) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    if (trimmed.length > 500) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: t.chatbotTooLong || 'Please keep your message within 500 characters.',
        },
      ]);
      return;
    }

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setLoading(true);

    try {
      const data = await api.sendChatMessage({
        sessionId,
        message: trimmed,
        preferredLanguage: language,
      });
      if (Array.isArray(data.messages) && data.messages.length > 0) {
        setMessages(data.messages);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
      }
      setHandoffRequested(Boolean(data.humanHandoffRequested));
    } catch (err) {
      let friendlyText = `Unable to reach the assistant right now (${err.message}). Please use the enquiry form below.`;
      if (err?.status === 429 || err?.code === 'RATE_LIMITED') {
        const waitHint = err.retryAfterSeconds
          ? ` (${Math.ceil(err.retryAfterSeconds / 60)} min)`
          : '';
        friendlyText = `${t.chatbotRateLimited}${waitHint}`;
      } else if (err?.code === 'MESSAGE_TOO_LONG') {
        friendlyText = t.chatbotTooLong;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: friendlyText,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleResetSession() {
    const nextId = `web-${createSafeUuid()}`;
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, nextId);
    } catch {
      // Ignore storage failures in restricted contexts
    }
    setSessionId(nextId);
    setHandoffRequested(false);
    setMessages([
      {
        role: 'assistant',
        text:
          language === 'Tamil'
            ? 'வணக்கம்! புதிய உரையாடல் தொடங்கப்பட்டது. எந்தப் பயிற்சியைப் பற்றி அறிய விரும்புகிறீர்கள்? (Police / Army / SSC)'
            : 'Welcome! Started a fresh session. Which training programme would you like to know about? (Police / Army / SSC)',
      },
    ]);
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <>
      <button
        type="button"
        className="chatbot-fab"
        aria-expanded={isOpen}
        aria-controls="eswar-ai-chat-panel"
        onClick={onToggle}
      >
        <MessageSquare size={20} aria-hidden="true" />
        <span>{t.chatbotOpenLabel}</span>
      </button>

      {isOpen && (
        <section
          id="eswar-ai-chat-panel"
          className="chatbot-panel"
          aria-label={t.chatbotTitle}
        >
          <div className="chatbot-header">
            <div>
              <strong style={{ display: 'block', fontSize: '1rem' }}>
                {t.chatbotTitle}
              </strong>
              <span style={{ fontSize: '0.78rem', opacity: 0.9 }}>
                {settings?.chatbotEnabled ? t.chatbotSubtitle : t.chatbotPaused}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              {handoffRequested && (
                <span
                  className="handoff-badge"
                  title="Human staff handoff requested"
                  style={{ background: 'var(--color-gold)', color: 'var(--color-primary-dark)' }}
                >
                  <UserCheck size={13} aria-hidden="true" />
                  Staff
                </span>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ minBlockSize: '36px', padding: '0.25rem 0.5rem' }}
                onClick={handleResetSession}
                aria-label="Reset conversation"
                title="New conversation"
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ minBlockSize: '36px', padding: '0.25rem 0.5rem' }}
                onClick={onToggle}
                aria-label="Close chat"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="chatbot-messages" role="log" aria-live="polite">
            {messages.map((m, idx) => (
              <div
                key={`${m.timestamp || idx}-${idx}`}
                className={`chat-msg ${
                  m.role === 'user' ? 'chat-msg-user' : 'chat-msg-assistant'
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="chat-msg chat-msg-assistant" aria-label="Typing">
                ...
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          <div className="chatbot-quick-prompts" aria-label="Quick prompts">
            {t.quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="quick-chip"
                onClick={() => sendMessage(prompt)}
                disabled={loading}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form className="chatbot-input-row" onSubmit={handleFormSubmit}>
            <label htmlFor="chatbot-message-input" className="visually-hidden">
              {t.chatbotInputPlaceholder}
            </label>
            <input
              id="chatbot-message-input"
              name="chatMessage"
              type="text"
              maxLength={500}
              placeholder={t.chatbotInputPlaceholder}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.nativeEvent.isComposing) {
                  e.preventDefault();
                }
              }}
              enterKeyHint="send"
              disabled={loading}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ borderRadius: '999px', minBlockSize: '44px' }}
              disabled={loading || !input.trim()}
              aria-label={t.chatbotSend}
            >
              <Send size={16} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
