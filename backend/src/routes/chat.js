const express = require('express');
const router = express.Router();
const chatDb = require('../data/chat');
const smartReply = require('../services/smartReply');

// POST /api/chat/conversations - 创建新对话
router.post('/conversations', (req, res) => {
  const { customer_name = '访客' } = req.body;
  const data = chatDb.read();
  const now = new Date().toISOString();

  const conversation = {
    id: data.nextConversationId++,
    customer_name,
    status: 'open',
    unread: 1,
    created_at: now,
    updated_at: now
  };

  const welcomeMsg = {
    id: data.nextMessageId++,
    conversation_id: conversation.id,
    role: 'bot',
    content: '您好！我是智能客服小橡。我可以帮您查询材料价格、规格参数，或引导您使用报价功能。请问有什么可以帮您的？',
    created_at: now
  };

  data.conversations.unshift(conversation);
  data.messages.push(welcomeMsg);
  chatDb.write(data);

  res.status(201).json({ conversation, welcome: welcomeMsg });
});

// GET /api/chat/conversations - 获取对话列表
router.get('/conversations', (req, res) => {
  const { status } = req.query;
  const data = chatDb.read();
  let list = data.conversations;
  if (status) list = list.filter(c => c.status === status);
  // 附加最后一条消息预览
  const result = list.map(c => {
    const lastMsg = data.messages.filter(m => m.conversation_id === c.id).slice(-1)[0] || null;
    return { ...c, last_message: lastMsg ? lastMsg.content : null };
  });
  res.json(result);
});

// GET /api/chat/conversations/:id/messages - 获取对话消息
router.get('/conversations/:id/messages', (req, res) => {
  const data = chatDb.read();
  const conversation = data.conversations.find(c => c.id === parseInt(req.params.id));
  if (!conversation) return res.status(404).json({ error: '对话不存在' });

  const messages = data.messages.filter(m => m.conversation_id === conversation.id);
  res.json(messages);
});

// POST /api/chat/conversations/:id/messages - 发送消息 + 智能回复
router.post('/conversations/:id/messages', async (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: '消息内容不能为空' });
  }

  const data = chatDb.read();
  const conversation = data.conversations.find(c => c.id === parseInt(req.params.id));
  if (!conversation) return res.status(404).json({ error: '对话不存在' });
  if (conversation.status === 'closed') return res.status(400).json({ error: '对话已关闭' });

  const now = new Date().toISOString();

  // 用户消息
  const userMsg = {
    id: data.nextMessageId++,
    conversation_id: conversation.id,
    role: 'user',
    content: content.trim(),
    created_at: now
  };
  data.messages.push(userMsg);

  // 获取历史消息作为上下文
  const history = data.messages
    .filter(m => m.conversation_id === conversation.id)
    .slice(-10)
    .map(m => ({ role: (m.role === 'agent' || m.role === 'bot') ? 'assistant' : m.role, content: m.content }));

  // 智能回复（异步调用 DeepSeek）
  const replyContent = await smartReply.getReply(content.trim(), history);
  const botMsg = {
    id: data.nextMessageId++,
    conversation_id: conversation.id,
    role: 'bot',
    content: replyContent,
    created_at: now
  };
  data.messages.push(botMsg);

  // 更新对话
  conversation.updated_at = now;
  conversation.unread = (conversation.unread || 0) + 1;
  chatDb.write(data);

  res.status(201).json({ user_message: userMsg, reply: botMsg });
});

// PUT /api/chat/conversations/:id - 更新对话状态
router.put('/conversations/:id', (req, res) => {
  const { status, unread } = req.body;
  const data = chatDb.read();
  const conversation = data.conversations.find(c => c.id === parseInt(req.params.id));
  if (!conversation) return res.status(404).json({ error: '对话不存在' });

  if (status) conversation.status = status;
  if (unread !== undefined) conversation.unread = unread;
  conversation.updated_at = new Date().toISOString();
  chatDb.write(data);

  res.json(conversation);
});

// POST /api/chat/conversations/:id/agent - 客服回复
router.post('/conversations/:id/agent', (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: '回复内容不能为空' });
  }

  const data = chatDb.read();
  const conversation = data.conversations.find(c => c.id === parseInt(req.params.id));
  if (!conversation) return res.status(404).json({ error: '对话不存在' });

  const now = new Date().toISOString();
  const agentMsg = {
    id: data.nextMessageId++,
    conversation_id: conversation.id,
    role: 'agent',
    content: content.trim(),
    created_at: now
  };
  data.messages.push(agentMsg);
  conversation.updated_at = now;
  chatDb.write(data);

  res.status(201).json(agentMsg);
});

// === FAQ 管理 ===

// GET /api/chat/faq - 获取 FAQ 列表
router.get('/faq', (req, res) => {
  const data = chatDb.read();
  res.json(data.faq);
});

// POST /api/chat/faq - 新增 FAQ
router.post('/faq', (req, res) => {
  const { keywords, answer, category } = req.body;
  if (!keywords || !keywords.length || !answer) {
    return res.status(400).json({ error: '关键词和回答必填' });
  }
  const data = chatDb.read();
  const faq = {
    id: data.nextFaqId++,
    keywords,
    answer,
    category: category || 'general'
  };
  data.faq.push(faq);
  chatDb.write(data);
  res.status(201).json(faq);
});

// PUT /api/chat/faq/:id - 编辑 FAQ
router.put('/faq/:id', (req, res) => {
  const { keywords, answer, category } = req.body;
  const data = chatDb.read();
  const faq = data.faq.find(f => f.id === parseInt(req.params.id));
  if (!faq) return res.status(404).json({ error: 'FAQ 不存在' });

  if (keywords) faq.keywords = keywords;
  if (answer) faq.answer = answer;
  if (category) faq.category = category;
  chatDb.write(data);
  res.json(faq);
});

// DELETE /api/chat/faq/:id - 删除 FAQ
router.delete('/faq/:id', (req, res) => {
  const data = chatDb.read();
  const idx = data.faq.findIndex(f => f.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'FAQ 不存在' });
  data.faq.splice(idx, 1);
  chatDb.write(data);
  res.json({ message: '已删除' });
});

module.exports = router;
