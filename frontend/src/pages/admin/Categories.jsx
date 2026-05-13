import React, { useState, useEffect } from 'react';
import { Btn, Badge, Chip, I, LoadingSpinner, ErrorBanner, Modal } from '../../components/index.jsx';
import { categoriesAPI } from '../../api.js';

const PALETTE = [
  '#22d3ee', '#a78bfa', '#34d399', '#fbbf24', '#f87171',
  '#60a5fa', '#fb923c', '#e879f9', '#4ade80', '#f472b6',
  '#38bdf8', '#a3e635', '#facc15', '#f43f5e', '#818cf8',
];

const emptyForm = () => ({ name: '', description: '', color: PALETTE[0] });

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    categoriesAPI.list()
      .then((r) => setCategories(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openNew = () => { setForm(emptyForm()); setModal('new'); };
  const openEdit = (c) => {
    setForm({ name: c.name, description: c.description || '', color: c.color || PALETTE[0] });
    setModal(c);
  };

  const save = async () => {
    if (!form.name.trim()) return alert('Name is required.');
    setSaving(true);
    try {
      if (modal === 'new') {
        await categoriesAPI.create(form);
      } else {
        await categoriesAPI.update(modal.id, form);
      }
      setModal(null);
      load();
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this category? Questions will be unlinked.')) return;
    try {
      await categoriesAPI.delete(id);
      load();
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  return (
    <>
      <div className="page">
        <div className="between" style={{ marginBottom: 18 }}>
          <div>
            <h1 className="h1">Categories</h1>
            <div className="dim" style={{ marginTop: 4 }}>{categories.length} categories</div>
          </div>
          <Btn icon="plus" kind="primary" onClick={openNew}>New category</Btn>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {categories.map((c) => (
            <div key={c.id} className="card card-pad" style={{ position: 'relative' }}>
              <div className="between" style={{ alignItems: 'flex-start' }}>
                <div className="h-stack" style={{ gap: 10 }}>
                  <span style={{ width: 14, height: 14, borderRadius: 999, background: c.color, flexShrink: 0, marginTop: 1 }} />
                  <div>
                    <div className="strong" style={{ fontSize: 13.5 }}>{c.name}</div>
                    {c.description && (
                      <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>{c.description}</div>
                    )}
                  </div>
                </div>
                <div className="h-stack" style={{ gap: 2 }}>
                  <Btn kind="ghost" size="sm" icon="edit" onClick={() => openEdit(c)} />
                  <Btn kind="ghost" size="sm" icon="trash" onClick={() => remove(c.id)} />
                </div>
              </div>
              <div className="h-stack" style={{ marginTop: 12, gap: 6 }}>
                <Badge>{c.question_count || 0} questions</Badge>
                <span className="mono dim" style={{ fontSize: 11 }}>id:{c.id}</span>
              </div>
            </div>
          ))}

          {/* New category ghost card */}
          <div
            className="card card-pad"
            onClick={openNew}
            style={{
              border: '2px dashed var(--border)',
              background: 'transparent',
              cursor: 'default',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              color: 'var(--text-dim)',
              minHeight: 90,
            }}
          >
            {I.plus?.({ size: 16 })} <span style={{ fontSize: 13 }}>New category</span>
          </div>
        </div>

        {categories.length === 0 && (
          <div style={{ marginTop: 16, padding: 32, textAlign: 'center', color: 'var(--text-dim)' }}>
            No categories yet.
          </div>
        )}
      </div>

      {modal && (
        <Modal
          title={modal === 'new' ? 'New category' : 'Edit category'}
          onClose={() => setModal(null)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="label">Name</label>
              <input
                className="input"
                placeholder="e.g. Road Signs"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="field">
              <label className="label">Description</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="Optional…"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="field">
              <label className="label">Color</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                {PALETTE.map((col) => (
                  <button
                    key={col}
                    title={col}
                    onClick={() => setForm((f) => ({ ...f, color: col }))}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: col,
                      border: form.color === col ? '3px solid var(--text-0)' : '2px solid transparent',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
              <div className="h-stack" style={{ marginTop: 8, gap: 6 }}>
                <span style={{ width: 16, height: 16, borderRadius: 999, background: form.color }} />
                <input
                  className="input mono"
                  value={form.color}
                  onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                  style={{ width: 100 }}
                  placeholder="#ffffff"
                />
              </div>
            </div>
            <div className="h-stack" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
              <Btn kind="ghost" onClick={() => setModal(null)}>Cancel</Btn>
              <Btn kind="primary" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : modal === 'new' ? 'Create' : 'Save'}
              </Btn>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
