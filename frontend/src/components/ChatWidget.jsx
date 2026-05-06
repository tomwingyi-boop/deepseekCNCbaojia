import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createConversation, sendMessage } from '../api';

function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [convId, setConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [init, setInit] = useState(false);
  const listRef = useRef(null);

  // 初始化对话
  const startConversation = useCallback(async () => {
    try {
      const data = await createConversation('网站访客');
      setConvId(data.conversation.id);
      setMessages([data.welcome]);
    } catch {
      setMessages([{ id: 0, role: 'bot', content: '连接客服失败，请稍后重试。', created_at: new Date().toISOString() }]);
    }
  }, []);

  useEffect(() => {
    if (open && !init) {
      setInit(true);
      startConversation();
    }
  }, [open, init, startConversation]);

  // 自动滚动
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || !convId || loading) return;
    setInput('');
    setLoading(true);
    // 乐观显示
    const tempUser = { id: Date.now(), role: 'user', content: text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, tempUser]);
    try {
      const data = await sendMessage(convId, text);
      setMessages(prev => prev.map(m => m.id === tempUser.id ? data.user_message : m).concat(data.reply));
    } catch {
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'bot', content: '抱歉，发送失败，请稍后再试。', created_at: new Date().toISOString() }]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const bubbleStyle = (role) => ({
    maxWidth: '85%',
    padding: '8px 12px',
    borderRadius: 12,
    fontSize: 13,
    lineHeight: 1.5,
    wordBreak: 'break-word',
    whiteSpace: 'pre-wrap',
    background: role === 'user' ? '#2563eb' : '#f3f4f6',
    color: role === 'user' ? 'white' : '#1f2937',
    alignSelf: role === 'user' ? 'flex-end' : 'flex-start',
    borderBottomRightRadius: role === 'user' ? 4 : 12,
    borderBottomLeftRadius: role === 'user' ? 12 : 4,
  });

  return (
    <>
      {/* 气泡按钮 */}
      <button
        onClick={() => setOpen(!open)}
        style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
          width: 56, height: 56, borderRadius: '50%',
          border: 'none', cursor: 'pointer',
          background: 'linear-gradient(135deg, #2563eb, #1e40af)',
          color: 'white', fontSize: 24, boxShadow: '0 4px 12px rgba(37,99,235,0.4)',
          transition: 'transform 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}
        aria-label="打开客服聊天"
      >
        {open ? '✕' : '💬'}
      </button>

      {/* 聊天面板 */}
      {open && (
        <div
          style={{
            position: 'fixed', bottom: 92, right: 24, zIndex: 9999,
            width: 360, height: 520, borderRadius: 16,
            background: 'white', boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
            display: 'flex', flexDirection: 'column', overflow: 'hidden',
            animation: 'slideIn 0.25s ease'
          }}
        >
          {/* 头部 */}
          <div style={{
            background: 'linear-gradient(135deg, #2563eb, #1e40af)',
            color: 'white', padding: '14px 16px', fontWeight: 600, fontSize: 15,
            display: 'flex', alignItems: 'center', gap: 8
          }}>
            <span style={{ fontSize: 20 }}>🤖</span>
            <div>
              <div>智能客服</div>
              <div style={{ fontSize: 12, opacity: 0.8, fontWeight: 400 }}>在线咨询 · 秒级回复</div>
            </div>
          </div>

          {/* 消息列表 */}
          <div ref={listRef} style={{
            flex: 1, overflowY: 'auto', padding: 12,
            display: 'flex', flexDirection: 'column', gap: 8,
            background: '#f9fafb'
          }}>
            {messages.length === 0 && (
              <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: 13, padding: 40 }}>
                正在连接客服...
              </div>
            )}
            {messages.map(msg => (
              <div key={msg.id} style={bubbleStyle(msg.role)}>
                {msg.role === 'bot' && <strong style={{ color: '#2563eb', fontSize: 12 }}>🤖 </strong>}
                {msg.role === 'agent' && <strong style={{ color: '#059669', fontSize: 12 }}>👤 客服 </strong>}
                {msg.content}
              </div>
            ))}
            {loading && (
              <div style={{ ...bubbleStyle('bot'), background: '#f3f4f6' }}>
                <span style={{ display: 'inline-flex', gap: 3 }}>
                  <span style={{ animation: 'typing 1.4s infinite', animationDelay: '0s' }}>.</span>
                  <span style={{ animation: 'typing 1.4s infinite', animationDelay: '0.2s' }}>.</span>
                  <span style={{ animation: 'typing 1.4s infinite', animationDelay: '0.4s' }}>.</span>
                </span>
              </div>
            )}
          </div>

          {/* 输入区 */}
          <div style={{ padding: 10, borderTop: '1px solid #e5e7eb', background: 'white', display: 'flex', gap: 8 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入您的问题..."
              disabled={loading}
              style={{
                flex: 1, padding: '8px 12px', border: '1px solid #d1d5db',
                borderRadius: 8, fontSize: 13, outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={e => e.target.style.borderColor = '#2563eb'}
              onBlur={e => e.target.style.borderColor = '#d1d5db'}
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              style={{
                padding: '8px 16px', border: 'none', borderRadius: 8,
                background: loading || !input.trim() ? '#d1d5db' : '#2563eb',
                color: 'white', fontSize: 13, fontWeight: 500, cursor: loading || !input.trim() ? 'not-allowed' : 'pointer'
              }}
            >
              发送
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default ChatWidget;
