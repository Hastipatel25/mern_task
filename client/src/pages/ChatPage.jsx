import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { AlertBanner } from '../components/AlertBanner';
import { useAuth } from '../hooks/useAuth';
import { API_ORIGIN, apiFetch, getAuthToken } from '../utils/api';

function makeClientMessageId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ChatPage() {
  const { user } = useAuth();
  const [username, setUsername] = useState(user?.name || '');
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/chat/messages')
      .then((data) => {
        if (!cancelled) {
          setMessages(Array.isArray(data) ? data : []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load chat history');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) return undefined;

    const socket = io(API_ORIGIN, {
      auth: { token },
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', (err) => {
      setConnected(false);
      setError(err.message || 'Chat connection failed');
    });

    socket.on('receive_message', (incoming) => {
      setMessages((prev) => {
        if (prev.some((msg) => msg._id === incoming._id)) {
          return prev;
        }
        return [...prev, incoming];
      });
    });

    socket.on('chat_error', (payload) => {
      setError(payload?.message || 'Chat error');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSend(e) {
    e.preventDefault();
    setError('');

    const trimmedName = username.trim();
    const trimmedText = text.trim();

    if (!trimmedName) {
      setError('Please enter a chat username.');
      return;
    }
    if (!trimmedText) {
      setError('Please type a message before sending.');
      return;
    }
    if (!socketRef.current || !socketRef.current.connected) {
      setError('Chat socket is not connected yet. Please wait a moment.');
      return;
    }

    setSending(true);
    const clientMessageId = makeClientMessageId();

    socketRef.current.emit(
      'send_message',
      {
        username: trimmedName,
        text: trimmedText,
        clientMessageId,
      },
      (ack) => {
        setSending(false);
        if (!ack || !ack.ok) {
          setError(ack?.message || 'Failed to send message');
          return;
        }
        setText('');
        if (ack.message) {
          setMessages((prev) => {
            if (prev.some((msg) => msg._id === ack.message._id)) return prev;
            return [...prev, ack.message];
          });
        }
      }
    );
  }

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Simple Chat App</h1>
          <p className="page-subheading">
            Real-time Socket.io messaging backed by MongoDB persistence.
          </p>
        </div>
        <span className={`stat-pill ${connected ? 'stat-pill--success' : ''}`}>
          {connected ? 'Live Connected' : 'Connecting...'}
        </span>
      </div>

      <AlertBanner message={error} onDismiss={() => setError('')} />

      <div className="panel chat-panel">
        <div className="chat-username-row">
          <label htmlFor="chat-username" className="field__label">
            Chat Username
          </label>
          <input
            id="chat-username"
            type="text"
            className="field__input chat-username-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={80}
          />
        </div>

        <div className="chat-messages" aria-live="polite">
          {loading ? (
            <div className="notes-state" role="status">
              <div className="spinner" aria-hidden="true" />
              <p>Loading previous messages...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="notes-state notes-state--empty">
              <h3>No chat messages yet</h3>
              <p>Say hello to start the real-time conversation.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.user === user?._id;
              return (
                <div
                  key={msg._id}
                  className={`chat-bubble ${isMine ? 'chat-bubble--mine' : ''}`}
                >
                  <div className="chat-bubble__meta">
                    <strong>{msg.username}</strong>
                    <time>
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </time>
                  </div>
                  <p className="chat-bubble__text">{msg.text}</p>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form className="chat-input-row" onSubmit={handleSend}>
          <input
            type="text"
            className="field__input"
            placeholder="Write a message..."
            aria-label="Chat message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={sending}
          />
          <button
            type="submit"
            className="btn btn--primary"
            disabled={sending || !connected}
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
