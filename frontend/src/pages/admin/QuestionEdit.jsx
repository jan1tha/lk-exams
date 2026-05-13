import React, { useState, useEffect } from 'react';
import { Btn, Badge, Chip, I, LoadingSpinner, Modal } from '../../components/index.jsx';
import { questionsAPI, categoriesAPI } from '../../api.js';
import SVG_MAP from '../../svgs.js';

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const DIFF_TONE = { easy: 'ok', medium: 'warn', hard: 'bad' };

const emptyOption = () => ({ text: '', is_correct: false });

export default function AdminQuestionEdit({ params, goto }) {
  const isNew = !params || params.id === 'new';
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [showSvgPicker, setShowSvgPicker] = useState(false);
  const [svgSearch, setSvgSearch] = useState('');

  const [form, setForm] = useState({
    stem: '',
    type: 'single',
    difficulty: 'medium',
    marks: 1,
    language: 'si',
    svg_key: '',
    explanation: '',
  });
  const [options, setOptions] = useState([
    emptyOption(), emptyOption(), emptyOption(), emptyOption(),
  ]);
  const [selectedCats, setSelectedCats] = useState([]);

  useEffect(() => {
    const reqs = [categoriesAPI.list()];
    if (!isNew) reqs.push(questionsAPI.get(params.id));
    Promise.all(reqs)
      .then(([c, q]) => {
        setCategories(c.data);
        if (q) {
          const qd = q.data;
          setForm({
            stem: qd.stem || '',
            type: qd.type || 'single',
            difficulty: qd.difficulty || 'medium',
            marks: qd.marks ?? 1,
            language: qd.language || 'si',
            svg_key: qd.svg_key || '',
            explanation: qd.explanation || '',
          });
          if (qd.options?.length) {
            const opts = qd.options.map((o) => ({ text: o.text, is_correct: !!o.is_correct }));
            while (opts.length < 4) opts.push(emptyOption());
            setOptions(opts.slice(0, 5));
          }
          if (qd.categories?.length) {
            setSelectedCats(qd.categories.map((c) => c.id));
          }
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isNew, params?.id]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const updateOption = (i, field, val) => {
    setOptions((prev) => {
      const next = prev.map((o) => ({ ...o }));
      if (field === 'is_correct') {
        if (form.type === 'single') {
          next.forEach((o, idx) => { o.is_correct = idx === i; });
        } else {
          next[i].is_correct = val;
        }
      } else {
        next[i][field] = val;
      }
      return next;
    });
  };

  const addOption = () => {
    if (options.length < 5) setOptions((p) => [...p, emptyOption()]);
  };

  const removeOption = (i) => {
    if (options.length <= 2) return;
    setOptions((p) => p.filter((_, idx) => idx !== i));
  };

  const toggleCat = (id) => {
    setSelectedCats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const save = async () => {
    const filledOptions = options.filter((o) => o.text.trim());
    if (!form.stem.trim()) return alert('Question stem is required.');
    if (filledOptions.length < 2) return alert('At least 2 options are required.');
    if (!filledOptions.some((o) => o.is_correct)) return alert('Mark at least one correct answer.');

    setSaving(true);
    try {
      const payload = {
        ...form,
        marks: Number(form.marks),
        options: filledOptions,
        category_ids: selectedCats,
      };
      if (isNew) {
        await questionsAPI.create(payload);
      } else {
        await questionsAPI.update(params.id, payload);
      }
      goto('bank');
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    } finally {
      setSaving(false);
    }
  };

  const svgKeys = Object.keys(SVG_MAP).filter((k) =>
    !svgSearch || k.toLowerCase().includes(svgSearch.toLowerCase())
  );

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="page wide">
        <div className="between" style={{ marginBottom: 16 }}>
          <div>
            <div className="h-stack dim" style={{ fontSize: 12.5 }}>
              <span onClick={() => goto('bank')} style={{ cursor: 'default' }}>Question bank</span>
              {I.chevron?.({ size: 12 })}
              <span className="strong">{isNew ? 'New question' : `Q${params.id}`}</span>
            </div>
            <h1 className="h1" style={{ marginTop: 6 }}>{isNew ? 'New question' : 'Edit question'}</h1>
          </div>
          <div className="h-stack">
            <Btn kind="ghost" onClick={() => goto('bank')}>Cancel</Btn>
            <Btn kind="primary" onClick={save} disabled={saving}>
              {saving ? 'Saving…' : isNew ? 'Create question' : 'Save changes'}
            </Btn>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 16, alignItems: 'start' }}>
          {/* Left: main form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Stem card */}
            <div className="card card-pad">
              <div className="eyebrow" style={{ marginBottom: 10 }}>Question stem</div>
              <textarea
                className="textarea"
                rows={4}
                placeholder="Enter the question text in Sinhala or English…"
                value={form.stem}
                onChange={(e) => update('stem', e.target.value)}
                style={{ fontSize: 14 }}
              />
              {form.svg_key && (
                <div style={{ marginTop: 12, padding: 12, background: 'var(--bg-1)', borderRadius: 8, display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div
                    style={{ width: 80, height: 60, flexShrink: 0 }}
                    dangerouslySetInnerHTML={{ __html: SVG_MAP[form.svg_key] || '' }}
                  />
                  <div>
                    <div className="cap" style={{ fontSize: 11 }}>Attached diagram</div>
                    <div className="mono" style={{ fontSize: 12, marginTop: 2 }}>{form.svg_key}</div>
                    <Btn kind="ghost" size="sm" style={{ marginTop: 4, padding: '2px 8px' }} onClick={() => update('svg_key', '')}>Remove</Btn>
                  </div>
                </div>
              )}
              <div style={{ marginTop: 10 }}>
                <Btn kind="ghost" size="sm" icon="image" onClick={() => setShowSvgPicker(true)}>
                  {form.svg_key ? 'Change diagram' : 'Attach diagram'}
                </Btn>
              </div>
            </div>

            {/* Options card */}
            <div className="card card-pad">
              <div className="between" style={{ marginBottom: 12 }}>
                <div className="eyebrow">Answer options</div>
                <div className="dim" style={{ fontSize: 12 }}>
                  {form.type === 'single' ? 'Select one correct answer' : 'Select all correct answers'}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {options.map((opt, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      style={{
                        flexShrink: 0,
                        width: 20,
                        height: 20,
                        borderRadius: form.type === 'single' ? '50%' : 4,
                        border: `2px solid ${opt.is_correct ? 'var(--accent)' : 'var(--border)'}`,
                        background: opt.is_correct ? 'var(--accent)' : 'transparent',
                        cursor: 'pointer',
                      }}
                      onClick={() => updateOption(i, 'is_correct', !opt.is_correct)}
                      title="Mark as correct"
                    />
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      placeholder={`Option ${String.fromCharCode(65 + i)}`}
                      value={opt.text}
                      onChange={(e) => updateOption(i, 'text', e.target.value)}
                    />
                    {options.length > 2 && (
                      <Btn kind="ghost" size="sm" icon="trash" onClick={() => removeOption(i)} />
                    )}
                  </div>
                ))}
              </div>
              {options.length < 5 && (
                <Btn kind="ghost" size="sm" icon="plus" style={{ marginTop: 10 }} onClick={addOption}>
                  Add option
                </Btn>
              )}
            </div>

            {/* Explanation card */}
            <div className="card card-pad">
              <div className="eyebrow" style={{ marginBottom: 10 }}>Explanation (optional)</div>
              <textarea
                className="textarea"
                rows={3}
                placeholder="Explanation shown after the exam for review…"
                value={form.explanation}
                onChange={(e) => update('explanation', e.target.value)}
              />
            </div>
          </div>

          {/* Right: metadata */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card card-pad">
              <div className="eyebrow" style={{ marginBottom: 12 }}>Question type</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {['single', 'multi'].map((t) => (
                  <div
                    key={t}
                    onClick={() => update('type', t)}
                    className="sb-link"
                    data-active={form.type === t}
                    style={{ borderRadius: 6, padding: '8px 10px' }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>
                        {t === 'single' ? 'Single MCQ' : 'Multi-select MCQ'}
                      </div>
                      <div className="cap" style={{ fontSize: 11, marginTop: 1 }}>
                        {t === 'single' ? 'One correct answer' : 'Multiple correct answers'}
                      </div>
                    </div>
                    {form.type === t && I.check?.({ size: 14 })}
                  </div>
                ))}
              </div>
            </div>

            <div className="card card-pad">
              <div className="eyebrow" style={{ marginBottom: 10 }}>Difficulty</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {DIFFICULTIES.map((d) => (
                  <div
                    key={d}
                    onClick={() => update('difficulty', d)}
                    style={{ cursor: 'default' }}
                  >
                    <Badge tone={form.difficulty === d ? DIFF_TONE[d] : undefined}
                      style={{ cursor: 'default', opacity: form.difficulty === d ? 1 : 0.45, textTransform: 'capitalize' }}>
                      {d}
                    </Badge>
                  </div>
                ))}
              </div>
              <div className="sep" />
              <div className="field">
                <label className="label">Marks</label>
                <input
                  className="input mono"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.marks}
                  onChange={(e) => update('marks', e.target.value)}
                  style={{ width: 80 }}
                />
              </div>
              <div className="field" style={{ marginTop: 10 }}>
                <label className="label">Language</label>
                <select
                  className="select"
                  value={form.language}
                  onChange={(e) => update('language', e.target.value)}
                >
                  <option value="si">Sinhala (si)</option>
                  <option value="en">English (en)</option>
                  <option value="ta">Tamil (ta)</option>
                </select>
              </div>
            </div>

            <div className="card card-pad">
              <div className="eyebrow" style={{ marginBottom: 10 }}>Categories</div>
              {categories.length === 0 ? (
                <div className="dim" style={{ fontSize: 12 }}>No categories yet</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="sb-link"
                      data-active={selectedCats.includes(c.id)}
                      onClick={() => toggleCat(c.id)}
                      style={{ borderRadius: 6, padding: '6px 8px', fontSize: 12.5 }}
                    >
                      <span style={{ width: 8, height: 8, borderRadius: 999, background: c.color, flexShrink: 0 }} />
                      <span style={{ flex: 1 }}>{c.name}</span>
                      {selectedCats.includes(c.id) && I.check?.({ size: 12 })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SVG picker modal */}
      {showSvgPicker && (
        <Modal title="Select diagram" onClose={() => setShowSvgPicker(false)} size="lg">
          <div style={{ padding: '8px 0 12px' }}>
            <input
              className="input"
              placeholder="Search diagram key…"
              value={svgSearch}
              onChange={(e) => setSvgSearch(e.target.value)}
              style={{ width: '100%', marginBottom: 12 }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
              {svgKeys.map((k) => (
                <div
                  key={k}
                  onClick={() => { update('svg_key', k); setShowSvgPicker(false); setSvgSearch(''); }}
                  style={{
                    border: `2px solid ${form.svg_key === k ? 'var(--accent)' : 'var(--border)'}`,
                    borderRadius: 8,
                    padding: 8,
                    cursor: 'default',
                    textAlign: 'center',
                    background: form.svg_key === k ? 'var(--accent-dim)' : 'transparent',
                  }}
                >
                  <div
                    style={{ width: 48, height: 36, margin: '0 auto' }}
                    dangerouslySetInnerHTML={{ __html: SVG_MAP[k] }}
                  />
                  <div style={{ fontSize: 9.5, color: 'var(--text-dim)', marginTop: 4, wordBreak: 'break-all' }}>{k}</div>
                </div>
              ))}
              {svgKeys.length === 0 && (
                <div style={{ gridColumn: '1/-1', padding: 24, textAlign: 'center', color: 'var(--text-dim)' }}>
                  No diagrams found
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
