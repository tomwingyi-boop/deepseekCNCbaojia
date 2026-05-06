const BASE_URL = '/api';

async function request(url, options = {}) {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '请求失败');
  return data;
}

// 材料
export const getMaterials = (category) =>
  request(`/materials${category ? `?category=${category}` : ''}`);

export const createMaterial = (data) =>
  request('/materials', { method: 'POST', body: JSON.stringify(data) });

export const updateMaterial = (id, data) =>
  request(`/materials/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteMaterial = (id) =>
  request(`/materials/${id}`, { method: 'DELETE' });

// 报价
export const calculateQuote = (material_id, weight, quantity) =>
  request('/quotes/calculate', {
    method: 'POST',
    body: JSON.stringify({ material_id, weight, quantity })
  });

export const saveQuote = (data) =>
  request('/quotes/save', {
    method: 'POST',
    body: JSON.stringify(data)
  });

export const getQuotes = (limit = 50, offset = 0) =>
  request(`/quotes?limit=${limit}&offset=${offset}`);

export const deleteQuote = (id) =>
  request(`/quotes/${id}`, { method: 'DELETE' });
