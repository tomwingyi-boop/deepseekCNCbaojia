const fs = require('fs');
const path = require('path');

const FILE_PATH = path.join(__dirname, 'materials.json');

function getAll() {
  const raw = fs.readFileSync(FILE_PATH, 'utf-8');
  return JSON.parse(raw);
}

function getById(id) {
  return getAll().find(m => m.id === id);
}

function save(materials) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(materials, null, 2), 'utf-8');
}

function create(data) {
  const list = getAll();
  const maxId = list.reduce((max, m) => Math.max(max, m.id), 0);
  const material = {
    id: maxId + 1,
    name: data.name,
    category: data.category || '橡胶',
    price_per_kg: parseFloat(data.price_per_kg) || 0,
    processing_fee: parseFloat(data.processing_fee) || 0,
    min_weight: parseFloat(data.min_weight) || 0.1,
    density: parseFloat(data.density) || 1.0,
    description: data.description || '',
    unit: 'kg'
  };
  list.push(material);
  save(list);
  return material;
}

function update(id, data) {
  const list = getAll();
  const idx = list.findIndex(m => m.id === id);
  if (idx === -1) return null;
  const material = list[idx];
  if (data.name !== undefined) material.name = data.name;
  if (data.category !== undefined) material.category = data.category;
  if (data.price_per_kg !== undefined) material.price_per_kg = parseFloat(data.price_per_kg);
  if (data.processing_fee !== undefined) material.processing_fee = parseFloat(data.processing_fee);
  if (data.min_weight !== undefined) material.min_weight = parseFloat(data.min_weight);
  if (data.density !== undefined) material.density = parseFloat(data.density);
  if (data.description !== undefined) material.description = data.description;
  list[idx] = material;
  save(list);
  return material;
}

function remove(id) {
  const list = getAll();
  const idx = list.findIndex(m => m.id === id);
  if (idx === -1) return false;
  list.splice(idx, 1);
  save(list);
  return true;
}

module.exports = { getAll, getById, create, update, remove };
