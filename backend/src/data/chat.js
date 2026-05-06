const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'chat.json');

const DEFAULT_FAQ = [
  { id: 1, keywords: ['价格', '多少钱', '单价', '怎么卖'], answer: '我们支持10余种橡塑材料报价：天然橡胶¥28/kg、丁腈橡胶¥35/kg、硅胶¥65/kg、EPDM¥32/kg、聚氨酯¥45/kg、PVC¥12/kg、尼龙¥38/kg、PTFE¥85/kg、PP¥10/kg、氟橡胶¥120/kg。选择材料后输入重量即可自动计算总价。', category: 'price' },
  { id: 2, keywords: ['加工费', '加工'], answer: '加工费根据材料不同：天然橡胶¥50/件、丁腈橡胶¥60/件、硅胶¥80/件、EPDM¥55/件、聚氨酯¥70/件、PVC¥30/件、尼龙¥65/件、PTFE¥100/件、PP¥25/件、氟橡胶¥150/件。', category: 'price' },
  { id: 3, keywords: ['起订量', '最少', '最小'], answer: '各材料起订量不同：氟橡胶/PTFE 0.2kg、硅胶/聚氨酯 0.3kg、天然橡胶/丁腈/EPDM/尼龙 0.5kg、PVC/PP 1kg。', category: 'spec' },
  { id: 4, keywords: ['密度', '比重'], answer: '每种材料密度不同，可在「管理」页面查看和编辑。常用材料密度：天然橡胶0.92、硅胶1.2、PVC 1.4、尼龙1.14、PTFE 2.2 g/cm³。尺寸报价模式下系统会自动用密度计算重量。', category: 'spec' },
  { id: 5, keywords: ['折扣', '优惠', '批量'], answer: '批量折扣：20件以上享95折、50件以上享9折、100件以上享85折。数量越多优惠越大！', category: 'price' },
  { id: 6, keywords: ['天然橡胶', '天然'], answer: '天然橡胶由天然乳胶制成，具有高弹性、耐磨耐撕裂的特点。密度0.92g/cm³，单价¥28/kg，加工费¥50/件，起订量0.5kg。', category: 'material' },
  { id: 7, keywords: ['硅胶', 'silicone'], answer: '硅胶(VMQ)耐高低温(-60°C~250°C)，食品级安全，适用于密封圈、厨具等。密度1.2g/cm³，单价¥65/kg，加工费¥80/件。', category: 'material' },
  { id: 8, keywords: ['交期', '发货', '交货', '多久'], answer: '常规订单交货期通常为3-7个工作日，具体取决于材料类型和订单量。大批量订单请咨询客服确认具体交期。', category: 'order' },
  { id: 9, keywords: ['报价', '怎么算', '计算'], answer: '报价计算方式：总价 = (材料重量kg × 材料单价¥/kg + 加工费¥) × 数量。支持按重量直接输入或按尺寸(长×宽×厚)自动换算重量，批量还有额外折扣。', category: 'general' },
  { id: 10, keywords: ['你好', '您好', '在吗', '嗨', 'hi', 'hello'], answer: '您好！欢迎使用橡塑材料自动报价系统。我可以帮您查询材料价格、规格参数，或引导您使用报价功能。请问有什么可以帮您的？', category: 'greeting' },
  { id: 11, keywords: ['氟橡胶', 'FKM', 'viton'], answer: '氟橡胶(FKM)耐高温(可达250°C)耐强腐蚀，适用于航空、化工等高端密封场景。密度1.8g/cm³，单价¥120/kg，加工费¥150/件。', category: 'material' },
  { id: 12, keywords: ['PVC', '聚氯乙烯'], answer: '聚氯乙烯(PVC)是通用塑料，耐腐蚀绝缘性好，广泛用于管材、密封条等。密度1.4g/cm³，单价¥12/kg，加工费¥30/件，性价比高。', category: 'material' },
  { id: 13, keywords: ['尼龙', 'PA', '聚酰胺'], answer: '尼龙(PA)具有高强度和刚性，耐磨自润滑性好，适用于齿轮、轴承等机械零件。密度1.14g/cm³，单价¥38/kg，加工费¥65/件。', category: 'material' },
  { id: 14, keywords: ['PTFE', '聚四氟乙烯', '铁氟龙', '特氟龙'], answer: '聚四氟乙烯(PTFE)耐腐蚀耐高温，摩擦系数极低(0.04)，是优异的密封材料。密度2.2g/cm³，单价¥85/kg，加工费¥100/件。', category: 'material' },
  { id: 15, keywords: ['PP', '聚丙烯'], answer: '聚丙烯(PP)轻质耐化学腐蚀，适用于容器、管道等。密度0.91g/cm³，单价¥10/kg，加工费¥25/件，是最经济的选择之一。', category: 'material' },
];

function read() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch {
    const initial = {
      conversations: [],
      messages: [],
      faq: DEFAULT_FAQ,
      nextConversationId: 1,
      nextMessageId: 1,
      nextFaqId: DEFAULT_FAQ.length + 1
    };
    write(initial);
    return initial;
  }
}

function write(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

module.exports = { read, write };
