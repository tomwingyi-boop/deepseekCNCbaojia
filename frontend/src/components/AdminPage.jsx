import React, { useState, useEffect, useCallback } from 'react';
import { getMaterials, createMaterial, updateMaterial, deleteMaterial } from '../api';

function AdminPage({ showToast }) {
  const [materials, setMaterials] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [newForm, setNewForm] = useState({
    name: '', category: '橡胶', price_per_kg: '', processing_fee: '', min_weight: '', density: '', description: ''
  });
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getMaterials();
      setMaterials(data);
    } catch { showToast('加载材料失败'); }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const startEdit = (m) => {
    setEditingId(m.id);
    setEditForm({ ...m });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleEditChange = (key, value) => {
    setEditForm(prev => ({ ...prev, [key]: value }));
  };

  const saveEdit = async (id) => {
    try {
      await updateMaterial(id, {
        name: editForm.name,
        category: editForm.category,
        price_per_kg: parseFloat(editForm.price_per_kg),
        processing_fee: parseFloat(editForm.processing_fee),
        min_weight: parseFloat(editForm.min_weight),
        density: parseFloat(editForm.density),
        description: editForm.description
      });
      showToast('已更新');
      setEditingId(null);
      load();
    } catch (err) { showToast(err.message); }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`确定删除「${name}」吗？`)) return;
    try {
      await deleteMaterial(id);
      showToast('已删除');
      load();
    } catch (err) { showToast(err.message); }
  };

  const handleNewChange = (key, value) => {
    setNewForm(prev => ({ ...prev, [key]: value }));
  };

  const addMaterial = async () => {
    if (!newForm.name || !newForm.price_per_kg) {
      showToast('名称和单价必填');
      return;
    }
    try {
      await createMaterial({
        ...newForm,
        price_per_kg: parseFloat(newForm.price_per_kg),
        processing_fee: parseFloat(newForm.processing_fee) || 0,
        min_weight: parseFloat(newForm.min_weight) || 0.1,
        density: parseFloat(newForm.density) || 1.0
      });
      showToast('材料已添加');
      setShowAdd(false);
      setNewForm({ name: '', category: '橡胶', price_per_kg: '', processing_fee: '', min_weight: '', density: '', description: '' });
      load();
    } catch (err) { showToast(err.message); }
  };

  const inputStyle = {
    padding: '6px 8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, width: '100%'
  };
  const selectStyle = { ...inputStyle };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600 }}>材料管理</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? '取消' : '+ 新增材料'}
        </button>
      </div>

      {showAdd && (
        <div className="card mb-4">
          <div className="card-header">新增材料</div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>名称 *</label>
                <input style={inputStyle} value={newForm.name} onChange={e => handleNewChange('name', e.target.value)} placeholder="材料名称" />
              </div>
              <div className="form-group">
                <label>分类</label>
                <select style={selectStyle} value={newForm.category} onChange={e => handleNewChange('category', e.target.value)}>
                  <option value="橡胶">橡胶</option>
                  <option value="塑料">塑料</option>
                </select>
              </div>
              <div className="form-group">
                <label>单价 (元/kg) *</label>
                <input style={inputStyle} type="number" step="0.01" value={newForm.price_per_kg} onChange={e => handleNewChange('price_per_kg', e.target.value)} placeholder="28" />
              </div>
              <div className="form-group">
                <label>加工费 (元)</label>
                <input style={inputStyle} type="number" step="0.01" value={newForm.processing_fee} onChange={e => handleNewChange('processing_fee', e.target.value)} placeholder="50" />
              </div>
              <div className="form-group">
                <label>密度 (g/cm³)</label>
                <input style={inputStyle} type="number" step="0.01" value={newForm.density} onChange={e => handleNewChange('density', e.target.value)} placeholder="1.0" />
              </div>
              <div className="form-group">
                <label>起订量 (kg)</label>
                <input style={inputStyle} type="number" step="0.1" value={newForm.min_weight} onChange={e => handleNewChange('min_weight', e.target.value)} placeholder="0.5" />
              </div>
              <div className="form-group">
                <label>描述</label>
                <input style={inputStyle} value={newForm.description} onChange={e => handleNewChange('description', e.target.value)} placeholder="材料特性描述" />
              </div>
            </div>
            <button className="btn btn-primary btn-sm mt-4" onClick={addMaterial}>确认添加</button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>名称</th>
                  <th>分类</th>
                  <th className="text-right">单价</th>
                  <th className="text-right">加工费</th>
                  <th className="text-right">密度</th>
                  <th className="text-right">起订量</th>
                  <th>描述</th>
                  <th className="text-center">操作</th>
                </tr>
              </thead>
              <tbody>
                {materials.map(m => (
                  <tr key={m.id}>
                    {editingId === m.id ? (
                      <>
                        <td>{m.id}</td>
                        <td><input style={inputStyle} value={editForm.name} onChange={e => handleEditChange('name', e.target.value)} /></td>
                        <td>
                          <select style={selectStyle} value={editForm.category} onChange={e => handleEditChange('category', e.target.value)}>
                            <option value="橡胶">橡胶</option>
                            <option value="塑料">塑料</option>
                          </select>
                        </td>
                        <td><input style={inputStyle} type="number" step="0.01" value={editForm.price_per_kg} onChange={e => handleEditChange('price_per_kg', e.target.value)} /></td>
                        <td><input style={inputStyle} type="number" step="0.01" value={editForm.processing_fee} onChange={e => handleEditChange('processing_fee', e.target.value)} /></td>
                        <td><input style={inputStyle} type="number" step="0.01" value={editForm.density} onChange={e => handleEditChange('density', e.target.value)} /></td>
                        <td><input style={inputStyle} type="number" step="0.1" value={editForm.min_weight} onChange={e => handleEditChange('min_weight', e.target.value)} /></td>
                        <td><input style={inputStyle} value={editForm.description} onChange={e => handleEditChange('description', e.target.value)} /></td>
                        <td className="text-center">
                          <div className="flex gap-2" style={{ justifyContent: 'center' }}>
                            <button className="btn btn-sm btn-primary" onClick={() => saveEdit(m.id)}>保存</button>
                            <button className="btn btn-sm btn-outline" onClick={cancelEdit}>取消</button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{m.id}</td>
                        <td style={{ fontWeight: 500 }}>{m.name}</td>
                        <td>
                          <span className={`badge ${m.category === '橡胶' ? 'badge-rubber' : 'badge-plastic'}`}>
                            {m.category}
                          </span>
                        </td>
                        <td className="text-right font-mono">¥{m.price_per_kg}</td>
                        <td className="text-right font-mono">¥{m.processing_fee}</td>
                        <td className="text-right font-mono">{m.density}</td>
                        <td className="text-right">{m.min_weight}kg</td>
                        <td style={{ color: 'var(--gray-500)', fontSize: 13, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.description}</td>
                        <td className="text-center">
                          <div className="flex gap-2" style={{ justifyContent: 'center' }}>
                            <button className="btn btn-sm btn-outline" onClick={() => startEdit(m)}>编辑</button>
                            <button className="btn btn-sm btn-outline" style={{ color: 'var(--danger)', borderColor: '#fecaca' }} onClick={() => handleDelete(m.id, m.name)}>删除</button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminPage;
