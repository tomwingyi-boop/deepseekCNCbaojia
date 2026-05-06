const express = require('express');
const router = express.Router();
const materialsRepo = require('../data/materials');

// GET /api/materials - 获取所有材料
router.get('/', (req, res) => {
  const { category } = req.query;
  let list = materialsRepo.getAll();
  if (category) {
    list = list.filter(m => m.category === category);
  }
  res.json(list);
});

// GET /api/materials/:id - 获取单个材料
router.get('/:id', (req, res) => {
  const material = materialsRepo.getById(parseInt(req.params.id));
  if (!material) {
    return res.status(404).json({ error: '材料不存在' });
  }
  res.json(material);
});

// POST /api/materials - 新增材料
router.post('/', (req, res) => {
  const { name, price_per_kg } = req.body;
  if (!name || !price_per_kg) {
    return res.status(400).json({ error: '材料名称和单价必填' });
  }
  const material = materialsRepo.create(req.body);
  res.status(201).json(material);
});

// PUT /api/materials/:id - 更新材料
router.put('/:id', (req, res) => {
  const material = materialsRepo.update(parseInt(req.params.id), req.body);
  if (!material) {
    return res.status(404).json({ error: '材料不存在' });
  }
  res.json(material);
});

// DELETE /api/materials/:id - 删除材料
router.delete('/:id', (req, res) => {
  const ok = materialsRepo.remove(parseInt(req.params.id));
  if (!ok) {
    return res.status(404).json({ error: '材料不存在' });
  }
  res.json({ message: '已删除' });
});

module.exports = router;
