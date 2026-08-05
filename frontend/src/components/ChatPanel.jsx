import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const ChatPanel = ({ internshipId }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const intervalRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = useCallback(async () => {
    if (!internshipId) return;
    try {
      const res = await api.get(`/messages/${internshipId}?limit=100`);
      setMessages(res.data.data.messages);
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    }
  }, [internshipId]);

  useEffect(() => {
    fetchMessages();
    // Poll every 3 seconds
    intervalRef.current = setInterval(fetchMessages, 3000);
    return () => clearInterval(intervalRef.current);
  }, [fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && files.length === 0) return;

    setSending(true);
    try {
      const formData = new FormData();
      if (text.trim()) formData.append('text', text.trim());
      files.forEach((f) => formData.append('files', f));

      await api.post(`/messages/${internshipId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setText('');
      setFiles([]);
      fetchMessages();
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...selected]);
    e.target.value = '';
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (!internshipId) {
    return (
      <div className="empty-state">
        <p>Select an internship to start chatting</p>
      </div>
    );
  }

  return (
    <div className="chat-container">
      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <p>No messages yet. Start the conversation!</p>
          </div>
        )}
        {messages.map((msg) => {
          const isSent = msg.sender._id === user?._id;
          return (
            <div key={msg._id} className={`chat-message ${isSent ? 'sent' : 'received'}`}>
              {!isSent && (
                <div className="chat-message-sender">{msg.sender.name}</div>
              )}
              {msg.text && <div>{msg.text}</div>}
              {msg.files && msg.files.length > 0 && (
                <div className="chat-message-files">
                  {msg.files.map((f, i) => (
                    <a
                      key={i}
                      href={`${API_BASE}${f.path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="chat-file-link"
                    >
                      📎 {f.originalName} ({formatFileSize(f.size)})
                    </a>
                  ))}
                </div>
              )}
              <div className="chat-message-time">{formatTime(msg.createdAt)}</div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* File preview */}
      {files.length > 0 && (
        <div style={{ padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="file-list">
            {files.map((f, i) => (
              <div key={i} className="file-item">
                <div className="file-item-info">
                  <span className="file-item-name">{f.name}</span>
                  <span className="file-item-size">{formatFileSize(f.size)}</span>
                </div>
                <button className="file-remove-btn" onClick={() => removeFile(i)}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <form className="chat-input-area" onSubmit={handleSend}>
        <input type="file" ref={fileInputRef} hidden multiple onChange={handleFileSelect} />
        <button
          type="button"
          className="chat-file-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Attach files"
        >
          📎
        </button>
        <input
          type="text"
          placeholder="Type a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={sending}
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={sending || (!text.trim() && files.length === 0)}>
          {sending ? '...' : 'Send'}
        </button>
      </form>
    </div>
  );
};

export default ChatPanel;
