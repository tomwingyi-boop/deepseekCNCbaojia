const express = require('express');
const router = express.Router();
const db = require('../db');
const materialsRepo = require('../data/materials');

// POST /api/quotes/calculate - 计算报价
router.post('/calculate', (req, res) => {
  const { material_id, weight, quantity = 1 } = req.body;

  if (!material_id || !weight) {
    return res.status(400).json({ error: '请选择材料并输入重量' });
  }

  const material = materialsRepo.getById(parseInt(material_id));
  if (!material) {
    return res.status(404).json({ error: '材料不存在' });
  }

  const w = parseFloat(weight);
  if (isNaN(w) || w <= 0) {
    return res.status(400).json({ error: '请输入有效重量' });
  }

  if (w < material.min_weight) {
    return res.status(400).json({
      error: `该材料最小起订量为 ${material.min_weight}kg`,
      min_weight: material.min_weight
    });
  }

  const qty = parseInt(quantity) || 1;
  const material_cost = Math.round(w * material.price_per_kg * 100) / 100;
  const processing_fee = material.processing_fee;
  const subtotal = Math.round((material_cost + processing_fee) * 100) / 100;
  const total_price = Math.round(subtotal * qty * 100) / 100;

  let discount = 0;
  if (qty >= 100) discount = 0.15;
  else if (qty >= 50) discount = 0.1;
  else if (qty >= 20) discount = 0.05;

  const discounted = Math.round(total_price * (1 - discount) * 100) / 100;

  res.json({
    material: {
      id: material.id,
      name: material.name,
      category: material.category,
      price_per_kg: material.price_per_kg,
      processing_fee: material.processing_fee,
      min_weight: material.min_weight
    },
    weight: w,
    quantity: qty,
    material_cost,
    processing_fee,
    subtotal,
    discount: discount > 0 ? { rate: discount, amount: Math.round(total_price * discount * 100) / 100 } : null,
    total_price,
    discounted_total: discount > 0 ? discounted : null,
    final_price: discount > 0 ? discounted : total_price
  });
});

// POST /api/quotes/save - 保存报价
router.post('/save', (req, res) => {
  const { customer_name, material_id, weight, quantity, notes } = req.body;

  if (!material_id || !weight) {
    return res.status(400).json({ error: '缺少必要参数' });
  }

  const material = materialsRepo.getById(parseInt(material_id));
  if (!material) {
    return res.status(404).json({ error: '材料不存在' });
  }

  const w = parseFloat(weight);
  const qty = parseInt(quantity) || 1;
  const material_cost = Math.round(w * material.price_per_kg * 100) / 100;
  const processing_fee = material.processing_fee;
  const subtotal = material_cost + processing_fee;
  const total_price = Math.round(subtotal * qty * 100) / 100;

  const data = db.read();
  const quote = {
    id: data.nextId,
    customer_name: customer_name || '',
    material_id: material.id,
    material_name: material.name,
    category: material.category,
    weight: w,
    unit_price: material.price_per_kg,
    material_cost,
    processing_fee,
    quantity: qty,
    total_price,
    notes: notes || '',
    created_at: new Date().toISOString()
  };
  data.quotes.unshift(quote);
  data.nextId++;
  db.write(data);

  res.status(201).json({ id: quote.id, message: '报价已保存' });
});

// GET /api/quotes - 获取报价历史
router.get('/', (req, res) => {
  const { limit = 50, offset = 0 } = req.query;
  const data = db.read();
  const total = data.quotes.length;
  const quotes = data.quotes.slice(parseInt(offset), parseInt(offset) + parseInt(limit));
  res.json({ quotes, total });
});

// GET /api/quotes/:id - 获取单个报价详情
router.get('/:id', (req, res) => {
  const data = db.read();
  const quote = data.quotes.find(q => q.id === parseInt(req.params.id));
  if (!quote) {
    return res.status(404).json({ error: '报价记录不存在' });
  }
  res.json(quote);
});

// DELETE /api/quotes/:id - 删除报价记录
router.delete('/:id', (req, res) => {
  const data = db.read();
  const idx = data.quotes.findIndex(q => q.id === parseInt(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: '报价记录不存在' });
  }
  data.quotes.splice(idx, 1);
  db.write(data);
  res.json({ message: '已删除' });
});

module.exports = router;
