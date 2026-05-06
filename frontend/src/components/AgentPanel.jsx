import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getConversations, getMessages, agentReply, updateConversation, getFaqs, createFaq, updateFaq, deleteFaq } from '../api';

function AgentPanel({ showToast }) {
  const [tab, setTab] = useState('conversations');
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [faqs, setFaqs] = useState([]);
  const [faqForm, setFaqForm] = useState({ keywords: '', answer: '', category: 'general' });
  const [editingFaq, setEditingFaq] = useState(null);
  const [sending, setSending] = useState(false);
  const msgEndRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
    } catch { showToast('加载对话失败'); }
  }, [showToast]);

  const loadFaqs = useCallback(async () => {
    try {
      const data = await getFaqs();
      setFaqs(data);
    } catch { showToast('加载FAQ失败'); }
  }, [showToast]);

  useEffect(() => { loadConversations(); }, [loadConversations]);
  useEffect(() => { if (tab === 'faq') loadFaqs(); }, [tab, loadFaqs]);

  const selectConversation = async (conv) => {
    setSelectedConv(conv);
    try {
      const msgs = await getMessages(conv.id);
      setMessages(msgs);
      // 标记已读
      if (conv.unread > 0) {
        await updateConversation(conv.id, { unread: 0 });
        setConversations(prev => prev.map(c => c.id === conv.id ? { ...c, unread: 0 } : c));
      }
    } catch { showToast('加载消息失败'); }
  };

  useEffect(() => {
    if (msgEndRef.current) msgEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleAgentReply = async () => {
    const text = replyText.trim();
    if (!text || !selectedConv || sending) return;
    setSending(true);
    try {
      const msg = await agentReply(selectedConv.id, text);
      setMessages(prev => [...prev, msg]);
      setReplyText('');
    } catch (err) { showToast(err.message); }
    setSending(false);
  };

  const handleClose = async (conv) => {
    try {
      await updateConversation(conv.id, { status: 'closed' });
      showToast('对话已关闭');
      setConversations(prev => prev.map(c => c.id === conv.id ? { ...c, status: 'closed' } : c));
      if (selectedConv?.id === conv.id) setSelectedConv(null);
    } catch (err) { showToast(err.message); }
  };

  // FAQ
  const handleAddFaq = async () => {
    if (!faqForm.keywords || !faqForm.answer) { showToast('关键词和回答必填'); return; }
    const keywords = faqForm.keywords.split(',').map(s => s.trim()).filter(Boolean);
    try {
      if (editingFaq) {
        await updateFaq(editingFaq.id, { keywords, answer: faqForm.answer, category: faqForm.category });
        showToast('已更新');
      } else {
        await createFaq({ keywords, answer: faqForm.answer, category: faqForm.category });
        showToast('已添加');
      }
      setFaqForm({ keywords: '', answer: '', category: 'general' });
      setEditingFaq(null);
      loadFaqs();
    } catch (err) { showToast(err.message); }
  };

  const startEditFaq = (faq) => {
    setEditingFaq(faq);
    setFaqForm({ keywords: faq.keywords.join(', '), answer: faq.answer, category: faq.category });
  };

  const cancelEditFaq = () => {
    setEditingFaq(null);
    setFaqForm({ keywords: '', answer: '', category: 'general' });
  };

  const handleDeleteFaq = async (id) => {
    if (!window.confirm('确定删除该FAQ吗？')) return;
    try { await deleteFaq(id); showToast('已删除'); loadFaqs(); }
    catch (err) { showToast(err.message); }
  };

  const bubbleStyle = (role) => ({
    maxWidth: '85%',
    padding: '8px 12px',
    borderRadius: 12,
    fontSize: 13,
    lineHeight: 1.5,
    wordBreak: 'break-word',
    whiteSpace: 'pre-wrap',
    background: role === 'user' ? '#2563eb' : role === 'agent' ? '#059669' : '#f3f4f6',
    color: role === 'user' ? 'white' : '#1f2937',
    alignSelf: role === 'user' ? 'flex-end' : 'flex-start',
    borderBottomRightRadius: role === 'user' ? 4 : 12,
    borderBottomLeftRadius: role === 'user' ? 12 : 4,
    marginBottom: 4
  });

  const inputStyle = {
    padding: '6px 8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, width: '100%'
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button className={`btn btn-sm ${tab === 'conversations' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('conversations')}>💬 对话列表</button>
        <button className={`btn btn-sm ${tab === 'faq' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('faq')}>📚 FAQ 管理</button>
      </div>

      {tab === 'conversations' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16, minHeight: 500 }}>
          {/* 左栏：对话列表 */}
          <div className="card" style={{ maxHeight: 600, overflowY: 'auto' }}>
            <div className="card-header">
              对话 ({conversations.length})
              <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--gray-500)', fontWeight: 400 }}>
                {conversations.filter(c => c.status === 'open').length} 进行中
              </span>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {conversations.length === 0 ? (
                <div className="empty-state" style={{ padding: 30 }}><p>暂无对话</p></div>
              ) : (
                conversations.map(conv => (
                  <div key={conv.id}
                    onClick={() => selectConversation(conv)}
                    style={{
                      padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid var(--gray-100)',
                      background: selectedConv?.id === conv.id ? 'var(--primary-light)' : 'white',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: conv.unread > 0 ? 600 : 400, fontSize: 14 }}>
                        {conv.customer_name}
                        {conv.unread > 0 && <span style={{ marginLeft: 6, background: '#dc2626', color: 'white', borderRadius: 10, padding: '1px 6px', fontSize: 11 }}>{conv.unread}</span>}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 2 }}>
                        {conv.last_message ? conv.last_message.slice(0, 40) + (conv.last_message.length > 40 ? '...' : '') : '无消息'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--gray-400)' }}>
                      <span className={`badge ${conv.status === 'open' ? 'badge-rubber' : 'badge-plastic'}`}>
                        {conv.status === 'open' ? '进行中' : '已关闭'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 右栏：消息面板 */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', maxHeight: 600 }}>
            <div className="card-header" style={{ justifyContent: 'space-between' }}>
              <span>{selectedConv ? `与 ${selectedConv.customer_name} 的对话` : '选择对话'}</span>
              {selectedConv && selectedConv.status === 'open' && (
                <button className="btn btn-sm btn-outline" onClick={() => handleClose(selectedConv)}>关闭对话</button>
              )}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 12, background: '#f9fafb', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {!selectedConv ? (
                <div className="empty-state" style={{ padding: 40 }}><p>请从左侧选择一个对话</p></div>
              ) : messages.length === 0 ? (
                <div className="empty-state" style={{ padding: 40 }}><p>暂无消息</p></div>
              ) : (
                messages.map(msg => (
                  <div key={msg.id} style={bubbleStyle(msg.role)}>
                    {msg.role === 'bot' && <span style={{ color: '#2563eb', fontSize: 11 }}>🤖 </span>}
                    {msg.role === 'agent' && <span style={{ color: '#059669', fontSize: 11 }}>👤 </span>}
                    {msg.content}
                  </div>
                ))
              )}
              <div ref={msgEndRef} />
            </div>
            {selectedConv && selectedConv.status === 'open' && (
              <div style={{ padding: 10, borderTop: '1px solid #e5e7eb', display: 'flex', gap: 8 }}>
                <input value={replyText} onChange={e => setReplyText(e.target.value)}
                  placeholder="输入客服回复..." disabled={sending}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAgentReply(); } }}
                  style={{ ...inputStyle, flex: 1 }} />
                <button className="btn btn-sm btn-primary" onClick={handleAgentReply} disabled={sending || !replyText.trim()}>
                  {sending ? '发送...' : '发送'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* FAQ 管理 */
        <div className="card">
          <div className="card-header">
            {editingFaq ? '编辑 FAQ' : '新增 FAQ'}
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>关键词（逗号分隔）</label>
                <input style={inputStyle} value={faqForm.keywords} onChange={e => setFaqForm(p => ({ ...p, keywords: e.target.value }))} placeholder="价格, 多少钱, 单价" />
              </div>
              <div className="form-group">
                <label>分类</label>
                <select style={inputStyle} value={faqForm.category} onChange={e => setFaqForm(p => ({ ...p, category: e.target.value }))}>
                  <option value="general">通用</option>
                  <option value="price">价格</option>
                  <option value="spec">规格</option>
                  <option value="material">材料</option>
                  <option value="order">订单</option>
                  <option value="greeting">问候</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>回答</label>
              <textarea style={{ ...inputStyle, minHeight: 60, resize: 'vertical' }} value={faqForm.answer}
                onChange={e => setFaqForm(p => ({ ...p, answer: e.target.value }))} placeholder="回答内容" />
            </div>
            <div className="flex gap-2">
              <button className="btn btn-sm btn-primary" onClick={handleAddFaq}>
                {editingFaq ? '保存修改' : '添加 FAQ'}
              </button>
              {editingFaq && <button className="btn btn-sm btn-outline" onClick={cancelEditFaq}>取消</button>}
            </div>
          </div>

          <div className="card-body" style={{ padding: 0, borderTop: '1px solid var(--gray-200)' }}>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>关键词</th>
                    <th>回答</th>
                    <th>分类</th>
                    <th className="text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {faqs.map(f => (
                    <tr key={f.id}>
                      <td>{f.id}</td>
                      <td>{f.keywords.join(', ')}</td>
                      <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.answer}</td>
                      <td><span className="badge badge-rubber">{f.category}</span></td>
                      <td className="text-center">
                        <div className="flex gap-2" style={{ justifyContent: 'center' }}>
                          <button className="btn btn-sm btn-outline" onClick={() => startEditFaq(f)}>编辑</button>
                          <button className="btn btn-sm btn-outline" style={{ color: 'var(--danger)', borderColor: '#fecaca' }} onClick={() => handleDeleteFaq(f.id)}>删除</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AgentPanel;
