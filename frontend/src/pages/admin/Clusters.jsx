import React, { useState, useEffect } from 'react';
import { Btn, Badge, I, LoadingSpinner, ErrorBanner, Modal } from '../../components/index.jsx';
import { clustersAPI } from '../../api.js';

const emptyForm = () => ({ name: '', description: '' });

export default function AdminClusters() {
  const [clusters, setClusters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null); // null | 'new' | cluster obj
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    clustersAPI.list()
      .then((r) => setClusters(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openNew = () => { setForm(emptyForm()); setModal('new'); };
  const openEdit = (c) => { setForm({ name: c.name, description: c.description || '' }); setModal(c); };

  const save = async () => {
    if (!form.name.trim()) return alert('Name is required.');
    setSaving(true);
    try {
      if (modal === 'new') {
        await clustersAPI.create(form);
      } else {
        await clustersAPI.update(modal.id, form);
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
    if (!window.confirm('Delete this cluster?')) return;
    try {
      await clustersAPI.delete(id);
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
            <h1 className="h1">Clusters</h1>
            <div className="dim" style={{ marginTop: 4 }}>{clusters.length} cluster{clusters.length !== 1 ? 's' : ''}</div>
          </div>
          <Btn icon="plus" kind="primary" onClick={openNew}>New cluster</Btn>
        </div>

        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>ID</th>
                <th>Name</th>
                <th>Description</th>
                <th className="right-align">Questions</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {clusters.map((c) => (
                <tr key={c.id}>
                  <td className="mono dim">{c.id}</td>
                  <td className="strong">{c.name}</td>
                  <td className="dim" style={{ fontSize: 12.5 }}>{c.description || '—'}</td>
                  <td className="mono right-align">{c.question_count || 0}</td>
                  <td className="right-align">
                    <Btn kind="ghost" size="sm" icon="edit" onClick={() => openEdit(c)} />
                    <Btn kind="ghost" size="sm" icon="trash" onClick={() => remove(c.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {clusters.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-dim)' }}>
              No clusters yet. Clusters group questions into topics or chapters.
            </div>
          )}
        </div>
      </div>

      {modal && (
        <Modal
          title={modal === 'new' ? 'New cluster' : 'Edit cluster'}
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
                rows={3}
                placeholder="Optional description…"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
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
