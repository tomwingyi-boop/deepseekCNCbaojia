const chatDb = require('../data/chat');
const materialsRepo = require('../data/materials');

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.deepseek.com/v1';
const LLM_MODEL = process.env.LLM_MODEL || 'deepseek-chat';

// 构建材料信息上下文
function buildMaterialsContext() {
  const list = materialsRepo.getAll();
  let text = '【可用材料列表】\n';
  list.forEach(m => {
    text += `- ${m.name}（${m.category}）：单价 ¥${m.price_per_kg}/kg，加工费 ¥${m.processing_fee}/件，起订量 ${m.min_weight}kg，密度 ${m.density}g/cm³。${m.description}\n`;
  });
  text += '\n【报价规则】\n';
  text += '- 总价 = (材料费 + 加工费) × 数量\n';
  text += '- 材料费 = 重量(kg) × 单价(¥/kg)\n';
  text += '- 支持直接输入重量，或输入尺寸(长×宽×厚)自动根据密度换算重量\n';
  text += '- 数量折扣：20件以上95折，50件以上9折，100件以上85折\n';
  text += '- 加工费为单件费用\n';
  return text;
}

// 所有材料的 name 映射
function buildMaterialMap() {
  const map = {};
  const list = materialsRepo.getAll();
  list.forEach(m => {
    map[m.name] = m;
    const short = m.name.replace(/[（(].*[）)]/, '').trim();
    if (short !== m.name) map[short] = m;
  });
  return map;
}

// 本地精准材料价格查询
function tryQueryMaterialPrice(content) {
  const priceKeywords = ['价格', '多少钱', '单价', '报价', '怎么卖', '价钱', '价'];
  const hasPriceIntent = priceKeywords.some(k => content.includes(k));
  if (!hasPriceIntent) return null;

  const matMap = buildMaterialMap();
  for (const [name, mat] of Object.entries(matMap)) {
    if (content.includes(name)) {
      return `${mat.name}，当前单价 ¥${mat.price_per_kg}/kg，加工费 ¥${mat.processing_fee}/件，起订量 ${mat.min_weight}kg，密度 ${mat.density}g/cm³。${mat.description}。`;
    }
  }
  return null;
}

// 本地 FAQ 匹配
function tryMatchFaq(content) {
  const data = chatDb.read();
  let bestMatch = null;
  let bestScore = 0;
  for (const faq of data.faq) {
    let score = 0;
    for (const keyword of faq.keywords) {
      if (content.includes(keyword)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = faq;
    }
  }
  return bestMatch && bestScore > 0 ? bestMatch.answer : null;
}

// 调用 DeepSeek API
async function callDeepSeek(userMessage, history = []) {
  const systemPrompt = `你是"橡塑材料自动报价系统"的智能客服助手，名叫"小橡"。你的任务是帮助用户解答关于橡塑材料报价、材料特性、规格参数等方面的问题。

请用友好、专业的语气回答。回答简洁清晰，中文回复。如果用户问的价格问题已经由系统给出，不需要重复。

${buildMaterialsContext()}

注意事项：
- 不要编造材料价格数据，使用上面提供的数据
- 如果用户问的问题超出你的知识范围，请礼貌地建议他们联系人工客服
- 回复控制在200字以内`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: userMessage }
  ];

  const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 500,
      stream: false
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`DeepSeek API ${response.status}: ${errText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// 主入口
async function getReply(content, history = []) {
  // 1. 本地材料价格精准查询（零成本）
  const materialReply = tryQueryMaterialPrice(content);
  if (materialReply) return materialReply;

  // 2. 如果有 DeepSeek API Key，调用大模型
  if (DEEPSEEK_API_KEY && DEEPSEEK_API_KEY !== 'your_api_key_here') {
    try {
      const reply = await callDeepSeek(content, history);
      return reply;
    } catch (err) {
      console.error('DeepSeek API 调用失败:', err.message);
      // 失败后回退到本地 FAQ
    }
  }

  // 3. 本地 FAQ 匹配
  const faqReply = tryMatchFaq(content);
  if (faqReply) return faqReply;

  // 4. 最终兜底
  return '感谢您的咨询！您可以：\n1. 在报价页面选择材料计算价格\n2. 输入材料名称查询具体参数（如"硅胶多少钱"）\n3. 咨询加工费、折扣、交期等问题\n\n如果没有自动回复您的问题，客服人员会尽快回复您。';
}

module.exports = { getReply };
