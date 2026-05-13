import React, { useState, useEffect } from 'react';
import { Btn, Badge, SearchBar, I, LoadingSpinner, ErrorBanner, Modal } from '../../components/index.jsx';
import { studentsAPI } from '../../api.js';

const emptyForm = () => ({ name: '', email: '', password: '', batch: '', status: 'active' });

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    studentsAPI.list()
      .then((r) => setStudents(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = students.filter((s) =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase())
  );

  const openNew = () => { setForm(emptyForm()); setModal('new'); };
  const openEdit = (s) => {
    setForm({ name: s.name, email: s.email, password: '', batch: s.batch || '', status: s.status || 'active' });
    setModal(s);
  };

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name.trim() || !form.email.trim()) return alert('Name and email are required.');
    if (modal === 'new' && !form.password.trim()) return alert('Password is required for new students.');
    setSaving(true);
    try {
      if (modal === 'new') {
        await studentsAPI.create(form);
      } else {
        const payload = { name: form.name, email: form.email, batch: form.batch, status: form.status };
        if (form.password.trim()) payload.password = form.password;
        await studentsAPI.update(modal.id, payload);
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
    if (!window.confirm('Delete this student? All their attempt data will be removed.')) return;
    try {
      await studentsAPI.delete(id);
      load();
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  return (
    <>
      <div className="page wide">
        <div className="between" style={{ marginBottom: 18 }}>
          <div>
            <h1 className="h1">Students</h1>
            <div className="dim" style={{ marginTop: 4 }}>{students.length} registered students</div>
          </div>
          <div className="h-stack">
            <SearchBar placeholder="Search by name or email…" value={search} onChange={setSearch} width={280} />
            <Btn icon="plus" kind="primary" onClick={openNew}>Add student</Btn>
          </div>
        </div>

        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Batch</th>
                <th>Status</th>
                <th className="right-align">Attempts</th>
                <th className="right-align">Avg score</th>
                <th>Registered</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const initials = s.name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
                return (
                  <tr key={s.id}>
                    <td>
                      <div className="h-stack" style={{ gap: 10 }}>
                        <div className="avatar sm">{initials}</div>
                        <div>
                          <div className="strong" style={{ fontSize: 13 }}>{s.name}</div>
                          <div className="dim" style={{ fontSize: 11.5 }}>{s.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{s.batch ? <Badge>{s.batch}</Badge> : <span className="dim">—</span>}</td>
                    <td>
                      {s.status === 'active'
                        ? <Badge tone="ok" dot>Active</Badge>
                        : <Badge dot>Inactive</Badge>}
                    </td>
                    <td className="mono right-align">{s.attempt_count || 0}</td>
                    <td className="mono right-align">
                      {s.attempt_count > 0 ? `${parseFloat(s.avg_score || 0).toFixed(1)}%` : <span className="dim">—</span>}
                    </td>
                    <td className="dim" style={{ fontSize: 12 }}>
                      {new Date(s.created_at).toLocaleDateString()}
                    </td>
                    <td className="right-align">
                      <Btn kind="ghost" size="sm" icon="edit" onClick={() => openEdit(s)} />
                      <Btn kind="ghost" size="sm" icon="trash" onClick={() => remove(s.id)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-dim)' }}>
              {search ? 'No students match your search.' : 'No students registered yet.'}
            </div>
          )}
        </div>
      </div>

      {modal && (
        <Modal
          title={modal === 'new' ? 'Add student' : 'Edit student'}
          onClose={() => setModal(null)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="label">Full name</label>
              <input className="input" placeholder="e.g. Nimal Perera" value={form.name} onChange={(e) => update('name', e.target.value)} />
            </div>
            <div className="field">
              <label className="label">Email</label>
              <input className="input" type="email" placeholder="nimal@example.com" value={form.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div className="row">
              <div className="field">
                <label className="label">Batch</label>
                <input className="input" placeholder="e.g. 2026-A" value={form.batch} onChange={(e) => update('batch', e.target.value)} />
              </div>
              <div className="field">
                <label className="label">Status</label>
                <select className="select" value={form.status} onChange={(e) => update('status', e.target.value)}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label className="label">Password {modal !== 'new' && <span className="dim">(leave blank to keep)</span>}</label>
              <input className="input" type="password" placeholder={modal === 'new' ? 'Required' : 'New password…'} value={form.password} onChange={(e) => update('password', e.target.value)} />
            </div>
            <div className="h-stack" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
              <Btn kind="ghost" onClick={() => setModal(null)}>Cancel</Btn>
              <Btn kind="primary" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : modal === 'new' ? 'Add student' : 'Save'}
              </Btn>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
