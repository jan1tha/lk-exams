import React, { useState, useEffect } from 'react';
import { Btn, Badge, Chip, Tabs, Toggle, Bar, I, Modal, SearchBar, LoadingSpinner } from '../../components/index.jsx';
import { examsAPI, categoriesAPI, questionsAPI } from '../../api.js';

export default function AdminExamEdit({ params, goto }) {
  const isNew = !params || params.id === 'new';
  const [tab, setTab] = useState('settings');
  const [categories, setCategories] = useState([]);
  const [examQuestions, setExamQuestions] = useState([]);
  const [allQuestions, setAllQuestions] = useState([]);
  const [showAddQ, setShowAddQ] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [form, setForm] = useState({
    title: '', code: '', category_id: '', duration_minutes: 60,
    pass_mark: 60, questions_per_session: 40, negative_marks: 0.25,
    shuffle_questions: true, show_result: true, max_attempts: 3,
    description: '', status: 'draft',
  });

  useEffect(() => {
    const reqs = [categoriesAPI.list()];
    if (!isNew) reqs.push(examsAPI.get(params.id), examsAPI.getQuestions(params.id));
    Promise.all(reqs).then(([c, e, eq]) => {
      setCategories(c.data);
      if (e) {
        const ex = e.data;
        setForm({
          title: ex.title || '',
          code: ex.code || '',
          category_id: ex.category_id || '',
          duration_minutes: ex.duration_minutes || 60,
          pass_mark: ex.pass_mark || 60,
          questions_per_session: ex.questions_per_session || 40,
          negative_marks: ex.negative_marks || 0.25,
          shuffle_questions: !!ex.shuffle_questions,
          show_result: !!ex.show_result,
          max_attempts: ex.max_attempts || 3,
          description: ex.description || '',
          status: ex.status || 'draft',
        });
      }
      if (eq) setExamQuestions(eq.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, [isNew, params?.id]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (status) => {
    setSaving(true);
    try {
      const payload = { ...form };
      if (status) payload.status = status;
      if (isNew) {
        await examsAPI.create(payload);
        goto('exams');
      } else {
        await examsAPI.update(params.id, payload);
      }
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    } finally {
      setSaving(false);
    }
  };

  const loadAllQuestions = async () => {
    const r = await questionsAPI.list({ language: 'si' });
    setAllQuestions(r.data);
    setShowAddQ(true);
  };

  const addQuestion = async (qid) => {
    if (!isNew) {
      await examsAPI.addQuestion(params.id, { question_id: qid });
      const r = await examsAPI.getQuestions(params.id);
      setExamQuestions(r.data);
    }
  };

  const removeQuestion = async (qid) => {
    if (!isNew) {
      await examsAPI.removeQuestion(params.id, qid);
      setExamQuestions((prev) => prev.filter((q) => q.id !== qid));
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="page wide">
        <div className="between" style={{ marginBottom: 16 }}>
          <div>
            <div className="h-stack dim" style={{ fontSize: 12.5 }}>
              <span onClick={() => goto('exams')} style={{ cursor: 'default' }}>Exams</span>
              {I.chevron?.({ size: 12 })}
              <span className="strong">{isNew ? 'New exam' : form.code}</span>
            </div>
            <h1 className="h1" style={{ marginTop: 6 }}>{isNew ? 'New exam' : form.title || 'Untitled'}</h1>
            <div className="h-stack" style={{ marginTop: 6, gap: 8 }}>
              {form.status === 'published' && <Badge tone="ok" dot>Published</Badge>}
              {form.status === 'draft' && <Badge tone="warn" dot>Draft</Badge>}
              <span className="dim" style={{ fontSize: 12 }}>
                · {form.duration_minutes} min · {examQuestions.length} questions · {form.pass_mark}% to pass
              </span>
            </div>
          </div>
          <div className="h-stack">
            <Btn kind="ghost" onClick={() => goto('exams')}>Cancel</Btn>
            <Btn onClick={() => save('draft')} disabled={saving}>Save draft</Btn>
            <Btn kind="primary" onClick={() => save('published')} disabled={saving}>Publish</Btn>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <Tabs
            tabs={[
              { id: 'settings',  label: 'Settings' },
              { id: 'questions', label: 'Questions', count: examQuestions.length },
              { id: 'rules',     label: 'Rules & access' },
            ]}
            active={tab}
            onChange={setTab}
          />

          {tab === 'settings' && (
            <div style={{ padding: 20, display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 24 }}>
              <div>
                <div className="field">
                  <label className="label">Exam title</label>
                  <input className="input" value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Sri Lanka Driving Licence Test" />
                </div>
                <div className="row">
                  <div className="field">
                    <label className="label">Exam code</label>
                    <input className="input mono" value={form.code} onChange={(e) => update('code', e.target.value)} placeholder="DMT-SL-2026" />
                  </div>
                  <div className="field">
                    <label className="label">Category</label>
                    <select className="select" value={form.category_id} onChange={(e) => update('category_id', e.target.value)}>
                      <option value="">— None —</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label className="label">Description</label>
                  <textarea className="textarea" rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} />
                </div>
                <div className="sep" />
                <div className="row">
                  <div className="field">
                    <label className="label">Duration (minutes)</label>
                    <input className="input mono" type="number" value={form.duration_minutes} onChange={(e) => update('duration_minutes', +e.target.value)} />
                  </div>
                  <div className="field">
                    <label className="label">Pass mark (%)</label>
                    <input className="input mono" type="number" value={form.pass_mark} onChange={(e) => update('pass_mark', +e.target.value)} />
                  </div>
                  <div className="field">
                    <label className="label">Max attempts</label>
                    <input className="input mono" type="number" value={form.max_attempts} onChange={(e) => update('max_attempts', +e.target.value)} />
                  </div>
                </div>
                <div className="row">
                  <div className="field">
                    <label className="label">Questions per session</label>
                    <input className="input mono" type="number" value={form.questions_per_session} onChange={(e) => update('questions_per_session', +e.target.value)} />
                  </div>
                  <div className="field">
                    <label className="label">Negative marking</label>
                    <input className="input mono" type="number" step="0.25" value={form.negative_marks} onChange={(e) => update('negative_marks', +e.target.value)} />
                  </div>
                </div>
              </div>
              <div>
                <div className="card-hd" style={{ borderBottom: 'none', paddingLeft: 0, paddingTop: 0 }}>
                  <h3>Options</h3>
                </div>
                <div className="v-stack" style={{ gap: 14 }}>
                  {[
                    { k: 'shuffle_questions', label: 'Shuffle questions', desc: 'Randomize question order per attempt.' },
                    { k: 'show_result', label: 'Show result immediately', desc: 'Student sees score on submission.' },
                  ].map((o) => (
                    <div key={o.k} className="between" style={{ alignItems: 'flex-start', gap: 14 }}>
                      <div>
                        <div className="strong" style={{ fontSize: 13 }}>{o.label}</div>
                        <div className="cap">{o.desc}</div>
                      </div>
                      <Toggle checked={form[o.k]} onChange={(v) => update(o.k, v)} />
                    </div>
                  ))}
                </div>
                <div className="sep" />
                <div className="eyebrow" style={{ marginBottom: 8 }}>Score preview</div>
                <div className="card card-pad">
                  <div className="between">
                    <div>
                      <div className="cap">Pass mark</div>
                      <div className="h2 mono" style={{ marginTop: 2, color: 'var(--accent)' }}>{form.pass_mark}%</div>
                    </div>
                    <div className="right-align">
                      <div className="cap">Questions</div>
                      <div className="h2 mono" style={{ marginTop: 2 }}>{form.questions_per_session}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 10 }}><Bar value={form.pass_mark}/></div>
                </div>
              </div>
            </div>
          )}

          {tab === 'questions' && (
            <div style={{ padding: 16 }}>
              <div className="between" style={{ marginBottom: 12 }}>
                <span className="dim" style={{ fontSize: 13 }}>{examQuestions.length} questions linked</span>
                <div className="h-stack">
                  <Btn icon="plus" kind="primary" onClick={loadAllQuestions}>Add from bank</Btn>
                </div>
              </div>
              <table className="table">
                <thead>
                  <tr><th>#</th><th>Question</th><th>Type</th><th className="right-align">Marks</th><th></th></tr>
                </thead>
                <tbody>
                  {examQuestions.map((q, i) => (
                    <tr key={q.id}>
                      <td className="mono dim">{String(i + 1).padStart(2, '0')}</td>
                      <td>
                        <div style={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {q.stem}
                        </div>
                        {q.svg_key && (
                          <div className="cap dim" style={{ fontSize: 11.5, marginTop: 2 }}>
                            {I.image?.({ size: 11 })} {q.svg_key}
                          </div>
                        )}
                      </td>
                      <td><Badge>{q.type === 'single' ? 'Single MCQ' : 'Multi MCQ'}</Badge></td>
                      <td className="mono right-align">{q.marks}</td>
                      <td className="right-align">
                        <Btn kind="ghost" size="sm" icon="trash" onClick={() => removeQuestion(q.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {examQuestions.length === 0 && (
                <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-dim)' }}>
                  No questions added yet. Click "Add from bank" to add questions.
                </div>
              )}
            </div>
          )}

          {tab === 'rules' && (
            <div style={{ padding: 24, maxWidth: 760 }}>
              <div className="banner info">
                {I.sparkle?.({ size: 14 })}
                <div>Access rules are managed here. Currently all published exams are accessible to all students.</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showAddQ && (
        <Modal title="Add questions from bank" onClose={() => setShowAddQ(false)} size="lg">
          <div style={{ maxHeight: 500, overflow: 'auto' }}>
            <table className="table">
              <thead>
                <tr><th>Question</th><th>Type</th><th className="right-align">Marks</th><th></th></tr>
              </thead>
              <tbody>
                {allQuestions.map((q) => {
                  const already = examQuestions.some((eq) => eq.id === q.id);
                  return (
                    <tr key={q.id}>
                      <td style={{ maxWidth: 400 }}>
                        <div style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {q.stem}
                        </div>
                      </td>
                      <td><Badge>{q.type === 'single' ? 'Single' : 'Multi'}</Badge></td>
                      <td className="mono right-align">{q.marks}</td>
                      <td>
                        {already ? (
                          <Badge tone="ok">Added</Badge>
                        ) : (
                          <Btn size="sm" kind="primary" onClick={() => addQuestion(q.id)}>Add</Btn>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </>
  );
}
