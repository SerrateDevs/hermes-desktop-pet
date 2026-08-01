/**
 * Chat panel — lives inside the chat window (340×420px).
 *
 * Standalone component: manages its own message list and subscribes to
 * IPC updates from the main process. Sends messages via IPC.
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import type { ChatMessage, MessageUpdatePayload, PetState } from '../../../shared/types';

export default function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // ── Listen for state changes and message updates ───────────────
  useEffect(() => {
    const unsubState = window.pet.onStateChange((state: PetState) => {
      setIsThinking(state === 'thinking');
    });

    const unsubMsg = window.pet.onMessageUpdate((update: MessageUpdatePayload) => {
      if (update.error) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === update.id
              ? { ...m, content: `❌ ${update.error}`, error: true, pending: false }
              : m,
          ),
        );
      } else if (update.content) {
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === update.id);
          if (exists) {
            return prev.map((m) =>
              m.id === update.id
                ? { ...m, content: update.content!, pending: !update.done }
                : m,
            );
          }
          return [
            ...prev,
            {
              id: update.id,
              role: 'assistant' as const,
              content: update.content!,
              timestamp: Date.now(),
              pending: !update.done,
            },
          ];
        });
      }
    });

    return () => {
      unsubState();
      unsubMsg();
    };
  }, []);

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  // ── Send handler ───────────────────────────────────────────────
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const text = input.trim();
      if (!text || isThinking) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');

      const history = messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      await window.pet.sendMessage({ message: text, history });
    },
    [input, isThinking, messages],
  );

  return (
    <div style={panelStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#e2e8f0' }}>
          🐾 Desktop Pet
        </span>
        <button
          onClick={() => window.pet.closeChat()}
          style={closeBtnStyle}
          title="Close chat"
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} style={messagesStyle}>
        {messages.length === 0 && (
          <div style={emptyStateStyle}>
            <span style={{ fontSize: '24px', marginBottom: '8px' }}>👋</span>
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>
              Oi! Sou seu pet assistente. Pergunta algo!
            </span>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              ...msgBubbleStyle(msg.role),
              ...(msg.error ? { borderColor: '#ef4444', color: '#fca5a5' } : {}),
            }}
          >
            {msg.content}
            {msg.pending && (
              <span style={{ marginLeft: '4px', opacity: 0.6, fontSize: '11px' }}>...</span>
            )}
          </div>
        ))}

        {isThinking && (
          <div style={{ ...msgBubbleStyle('assistant'), display: 'flex', gap: '3px' }}>
            <Dot delay="0s" />
            <Dot delay="0.15s" />
            <Dot delay="0.3s" />
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} style={formStyle}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Digite sua mensagem..."
          autoFocus
          style={inputStyle}
          disabled={isThinking}
        />
        <button
          type="submit"
          style={sendBtnStyle(isThinking || !input.trim())}
          disabled={isThinking || !input.trim()}
        >
          ➤
        </button>
      </form>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────

const panelStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  background: 'rgba(15, 23, 42, 0.95)',
  backdropFilter: 'blur(12px)',
  borderRadius: '16px',
  border: '1px solid rgba(255,255,255,0.1)',
  boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  animation: 'chat-slide-up 0.2s ease-out',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '10px 14px',
  borderBottom: '1px solid rgba(255,255,255,0.08)',
  background: 'rgba(255,255,255,0.03)',
  borderRadius: '16px 16px 0 0',
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#94a3b8',
  fontSize: '14px',
  cursor: 'pointer',
  padding: '2px 6px',
  borderRadius: '4px',
};

const messagesStyle: React.CSSProperties = {
  flex: 1,
  overflowY: 'auto',
  padding: '12px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  scrollbarWidth: 'thin',
  scrollbarColor: 'rgba(255,255,255,0.15) transparent',
};

const emptyStateStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  textAlign: 'center',
  color: '#64748b',
};

function msgBubbleStyle(role: 'user' | 'assistant'): React.CSSProperties {
  const isUser = role === 'user';
  return {
    alignSelf: isUser ? 'flex-end' : 'flex-start',
    maxWidth: '80%',
    padding: '8px 12px',
    borderRadius: isUser ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
    background: isUser ? 'rgba(52, 211, 153, 0.15)' : 'rgba(255,255,255,0.08)',
    color: isUser ? '#6ee7b7' : '#e2e8f0',
    fontSize: '13px',
    lineHeight: '1.4',
    wordBreak: 'break-word',
  };
}

const formStyle: React.CSSProperties = {
  display: 'flex',
  gap: '8px',
  padding: '10px 12px',
  borderTop: '1px solid rgba(255,255,255,0.08)',
  background: 'rgba(255,255,255,0.03)',
  borderRadius: '0 0 16px 16px',
};

const inputStyle: React.CSSProperties = {
  flex: 1,
  background: 'rgba(255,255,255,0.08)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '8px',
  padding: '8px 12px',
  color: '#e2e8f0',
  fontSize: '13px',
  outline: 'none',
};

function sendBtnStyle(disabled: boolean): React.CSSProperties {
  return {
    background: disabled ? 'rgba(255,255,255,0.05)' : 'rgba(52, 211, 153, 0.2)',
    border: '1px solid rgba(52, 211, 153, 0.3)',
    borderRadius: '8px',
    padding: '8px 12px',
    color: disabled ? '#475569' : '#34d399',
    cursor: disabled ? 'default' : 'pointer',
    fontSize: '14px',
  };
}

function Dot({ delay }: { delay: string }) {
  return (
    <span
      style={{
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        background: '#94a3b8',
        animation: 'chat-typing-dot 1s ease-in-out infinite',
        animationDelay: delay,
      }}
    />
  );
}
