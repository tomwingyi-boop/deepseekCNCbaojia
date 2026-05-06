import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { getMaterials, calculateQuote, saveQuote, getQuotes, deleteQuote } from './api';
import AdminPage from './components/AdminPage';
import AgentPanel from './components/AgentPanel';
import ChatWidget from './components/ChatWidget';

function App() {
  const [page, setPage] = useState('quote');
  const [materials, setMaterials] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [weight, setWeight] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [quotes, setQuotes] = useState([]);
  const [toast, setToast] = useState('');
  const [saving, setSaving] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [mode, setMode] = useState('weight');
  const [dimensions, setDimensions] = useState({ length: '', width: '', thickness: '' });

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }, []);

  const loadMaterials = useCallback(async () => {
    try {
      const data = await getMaterials(categoryFilter || undefined);
      setMaterials(data);
    } catch {
      showToast('加载材料列表失败');
    }
  }, [categoryFilter, showToast]);

  const loadQuotes = useCallback(async () => {
    try {
      const data = await getQuotes();
      setQuotes(data.quotes);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => { loadMaterials(); }, [loadMaterials]);
  useEffect(() => { loadQuotes(); }, [loadQuotes]);

  const selectedMaterial = materials.find(m => m.id === parseInt(selectedId));

  // 尺寸 → 重量计算: 重量(kg) = 长(cm) × 宽(cm) × 厚(cm) × 密度(g/cm³) / 1000
  const calcWeightFromDimensions = () => {
    const { length, width, thickness } = dimensions;
    const l = parseFloat(length);
    const w = parseFloat(width);
    const t = parseFloat(thickness);
    if (!selectedMaterial || isNaN(l) || isNaN(w) || isNaN(t) || l <= 0 || w <= 0 || t <= 0) return '';
    const density = selectedMaterial.density || 1.0;
    return (l * w * t * density / 1000).toFixed(3);
  };

  const handleDimensionChange = (key, value) => {
    setDimensions(prev => ({ ...prev, [key]: value }));
    if (mode === 'dimension') {
      // Clear weight so it gets recalculated
      setWeight('');
    }
  };

  // Auto-calculate weight when dimensions or material change
  useEffect(() => {
    if (mode === 'dimension') {
      const w = calcWeightFromDimensions();
      if (w) setWeight(w);
    }
  }, [dimensions.length, dimensions.width, dimensions.thickness, selectedId, mode]);

  const handleCalculate = async () => {
    setError('');
    setResult(null);
    if (!selectedId) { setError('请选择材料'); return; }
    if (!weight || parseFloat(weight) <= 0) { setError('请输入有效重量'); return; }
    setLoading(true);
    try {
      const data = await calculateQuote(selectedId, weight, quantity);
      setResult(data);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveQuote({
        customer_name: customerName,
        material_id: selectedId,
        weight,
        quantity
      });
      showToast('报价已保存');
      loadQuotes();
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    try {
      await deleteQuote(id);
      showToast('已删除');
      loadQuotes();
    } catch {
      showToast('删除失败');
    }
  };

  const handleNewQuote = () => {
    setResult(null);
    setError('');
  };

  const switchPage = (p) => {
    setPage(p);
    if (p === 'quote') loadMaterials();
  };

  const tabStyle = (active) => ({
    padding: '8px 20px',
    border: 'none',
    background: active ? 'rgba(255,255,255,0.2)' : 'transparent',
    color: 'white',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: active ? 600 : 400
  });

  const pageTitle = page === 'admin' ? '材料管理 - 橡塑材料自动报价系统' : page === 'agent' ? '客服中心 - 橡塑材料自动报价系统' : '在线报价 - 橡塑材料自动报价系统';

  return (
    <div>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={page === 'admin'
          ? '管理橡塑材料列表，添加、编辑、删除材料及其价格、密度、加工费等参数'
          : page === 'agent'
          ? '客服中心，管理用户咨询对话，配置智能FAQ知识库'
          : '在线计算橡胶塑料材料价格，支持按重量或尺寸报价，含加工费和批量折扣'} />
      </Helmet>
      <header className="header">
        <div className="header-inner">
          <div>
            <h1>橡塑材料自动报价系统</h1>
            <p>快速、精准的材料报价工具</p>
          </div>
          <nav aria-label="页面导航" style={{ display: 'flex', gap: 4 }}>
            <button style={tabStyle(page === 'quote')} onClick={() => switchPage('quote')} aria-current={page === 'quote' ? 'page' : undefined}>
              <span aria-hidden="true">📄</span> 报价
            </button>
            <button style={tabStyle(page === 'admin')} onClick={() => switchPage('admin')} aria-current={page === 'admin' ? 'page' : undefined}>
              <span aria-hidden="true">⚙️</span> 管理
            </button>
            <button style={tabStyle(page === 'agent')} onClick={() => switchPage('agent')} aria-current={page === 'agent' ? 'page' : undefined}>
              <span aria-hidden="true">🎧</span> 客服
            </button>
          </nav>
        </div>
      </header>

      <main className="container" role="main">
        {page === 'admin' ? (
          <AdminPage showToast={showToast} />
        ) : page === 'agent' ? (
          <AgentPanel showToast={showToast} />
        ) : (
          <>
            <div className="grid">
              <div className="card">
                <div className="card-header">📋 报价计算</div>
                <div className="card-body">
                  {error && <div className="error-msg">{error}</div>}

                  <div className="form-group">
                    <label>材料分类</label>
                    <div className="flex gap-2">
                      <button
                        className={`btn btn-sm ${!categoryFilter ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setCategoryFilter('')}
                      >全部</button>
                      <button
                        className={`btn btn-sm ${categoryFilter === '橡胶' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setCategoryFilter('橡胶')}
                      >橡胶</button>
                      <button
                        className={`btn btn-sm ${categoryFilter === '塑料' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setCategoryFilter('塑料')}
                      >塑料</button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>选择材料</label>
                    <select value={selectedId} onChange={e => setSelectedId(e.target.value)}>
                      <option value="">-- 请选择 --</option>
                      {materials.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.name} (¥{m.price_per_kg}/kg)
                        </option>
                      ))}
                    </select>
                    {selectedMaterial && (
                      <div className="form-hint">
                        <span className={`badge ${selectedMaterial.category === '橡胶' ? 'badge-rubber' : 'badge-plastic'}`}>
                          {selectedMaterial.category}
                        </span>
                        {' '}{selectedMaterial.description} · 密度 {selectedMaterial.density}g/cm³ · 起订量 {selectedMaterial.min_weight}kg
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label>计算方式</label>
                    <div className="flex gap-2">
                      <button
                        className={`btn btn-sm ${mode === 'weight' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => { setMode('weight'); setDimensions({ length: '', width: '', thickness: '' }); }}
                      >⚖️ 按重量</button>
                      <button
                        className={`btn btn-sm ${mode === 'dimension' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => { setMode('dimension'); setWeight(''); }}
                      >📐 按尺寸</button>
                    </div>
                  </div>

                  {mode === 'weight' ? (
                    <div className="form-row">
                      <div className="form-group">
                        <label>重量 (kg)</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={weight}
                          onChange={e => { setWeight(e.target.value); setDimensions({ length: '', width: '', thickness: '' }); }}
                          placeholder="例如: 2.5"
                        />
                      </div>
                      <div className="form-group">
                        <label>数量</label>
                        <input
                          type="number"
                          min="1"
                          value={quantity}
                          onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>长度 (cm)</label>
                          <input type="number" step="0.1" min="0.1" value={dimensions.length}
                            onChange={e => handleDimensionChange('length', e.target.value)}
                            placeholder="例如: 100" />
                        </div>
                        <div className="form-group">
                          <label>宽度 (cm)</label>
                          <input type="number" step="0.1" min="0.1" value={dimensions.width}
                            onChange={e => handleDimensionChange('width', e.target.value)}
                            placeholder="例如: 50" />
                        </div>
                        <div className="form-group">
                          <label>厚度 (cm)</label>
                          <input type="number" step="0.1" min="0.1" value={dimensions.thickness}
                            onChange={e => handleDimensionChange('thickness', e.target.value)}
                            placeholder="例如: 2" />
                        </div>
                      </div>
                      <div style={{ background: '#f0fdf4', padding: '8px 12px', borderRadius: 'var(--radius)', fontSize: 13, color: 'var(--success)', marginBottom: 16 }}>
                        {selectedMaterial ? (
                          <>密度: {selectedMaterial.density} g/cm³ · 估算重量: <strong>{calcWeightFromDimensions() || '输入尺寸后自动计算'}</strong> kg</>
                        ) : (
                          <>请先选择材料以获取密度值</>
                        )}
                      </div>
                      <div className="form-group">
                        <label>数量</label>
                        <input type="number" min="1" value={quantity}
                          onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))} />
                      </div>
                    </div>
                  )}

                  <div style={{ background: '#f0fdf4', padding: '8px 12px', borderRadius: 'var(--radius)', fontSize: 13, color: 'var(--success)', marginBottom: 16 }}>
                    📦 数量折扣: 20件以上享 95折 · 50件以上享 9折 · 100件以上享 85折
                  </div>

                  <div className="form-group">
                    <label>客户名称（可选）</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      placeholder="输入客户名称以便保存记录"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      className="btn btn-primary"
                      onClick={handleCalculate}
                      disabled={loading}
                    >
                      {loading ? '计算中...' : '💵 计算报价'}
                    </button>
                    {result && (
                      <button className="btn btn-outline" onClick={handleNewQuote}>
                        重新计算
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">💰 报价结果</div>
                <div className="card-body">
                  {!result ? (
                    <div className="empty-state">
                      <div style={{ fontSize: 48 }}>📊</div>
                      <p>选择材料并输入重量，点击计算获取报价</p>
                    </div>
                  ) : (
                    <div className="result-card" style={{ borderRadius: 'var(--radius)', padding: 0, overflow: 'hidden' }}>
                      <div className="result-price">
                        <div className="amount">¥{result.final_price.toFixed(2)}</div>
                        <div className="label">
                          {result.material.name} · {result.weight}kg × {result.quantity}件
                        </div>
                      </div>
                      <div className="card-body" style={{ paddingTop: 0 }}>
                        <div className="price-breakdown">
                          <div className="breakdown-row">
                            <span>材料单价</span>
                            <span className="font-mono">¥{result.material.price_per_kg}/kg</span>
                          </div>
                          <div className="breakdown-row">
                            <span>材料费 ({result.weight}kg × ¥{result.material.price_per_kg})</span>
                            <span className="font-mono">¥{result.material_cost.toFixed(2)}</span>
                          </div>
                          <div className="breakdown-row">
                            <span>加工费</span>
                            <span className="font-mono">¥{result.processing_fee.toFixed(2)}</span>
                          </div>
                          <div className="breakdown-row">
                            <span>小计（单件）</span>
                            <span className="font-mono">¥{result.subtotal.toFixed(2)}</span>
                          </div>
                          {result.discount && (
                            <div className="breakdown-row discount">
                              <span>数量折扣 ({result.discount.rate * 100}% off)</span>
                              <span className="font-mono">-¥{result.discount.amount.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="breakdown-row total">
                            <span>{result.discount ? '折后总价' : '总价'}</span>
                            <span className="font-mono">¥{result.final_price.toFixed(2)}</span>
                          </div>
                        </div>

                        <button className="btn btn-success mt-4" onClick={handleSave} disabled={saving}>
                          {saving ? '保存中...' : '💾 保存报价'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                📜 报价记录
                <span style={{ color: 'var(--gray-500)', fontWeight: 400, fontSize: 14, marginLeft: 8 }}>
                  共 {quotes.length} 条
                </span>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {quotes.length === 0 ? (
                  <div className="empty-state">
                    <div style={{ fontSize: 48 }}>📭</div>
                    <p>暂无报价记录</p>
                  </div>
                ) : (
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>客户</th>
                          <th>材料</th>
                          <th>重量</th>
                          <th>数量</th>
                          <th className="text-right">总价</th>
                          <th className="text-right">时间</th>
                          <th className="text-center">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {quotes.map(q => (
                          <tr key={q.id}>
                            <td>{q.id}</td>
                            <td>{q.customer_name || '-'}</td>
                            <td>
                              <span className={`badge ${q.category === '橡胶' ? 'badge-rubber' : 'badge-plastic'}`}>
                                {q.material_name}
                              </span>
                            </td>
                            <td>{q.weight}kg</td>
                            <td>{q.quantity}</td>
                            <td className="text-right font-mono">¥{q.total_price.toFixed(2)}</td>
                            <td className="text-right" style={{ color: 'var(--gray-500)', fontSize: 13 }}>
                              {new Date(q.created_at).toLocaleString('zh-CN')}
                            </td>
                            <td className="text-center">
                              <button className="delete-btn" onClick={() => handleDelete(q.id)} title="删除">🗑️</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {toast && <div className="toast" role="alert" aria-live="polite">{toast}</div>}
      <ChatWidget />
    </div>
  );
}

export default App;
