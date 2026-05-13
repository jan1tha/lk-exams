import React, { useState, useEffect } from 'react';
import { Btn, Badge, Chip, SearchBar, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { questionsAPI, categoriesAPI } from '../../api.js';

export default function AdminQuestionBank({ goto }) {
  const [questions, setQuestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCat, setActiveCat] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([
      questionsAPI.list({ language: 'si' }),
      categoriesAPI.list(),
    ])
      .then(([q, c]) => {
        setQuestions(q.data);
        setCategories(c.data);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = questions.filter((q) => {
    const matchCat = activeCat === 'all' || q.categories?.some((c) => c.id === parseInt(activeCat));
    const matchSearch = !search || q.stem.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  return (
    <div className="page wide">
      <div className="between" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="h1">Question bank</h1>
          <div className="dim" style={{ marginTop: 4 }}>{questions.length} questions across {categories.length} categories</div>
        </div>
        <div className="h-stack">
          <SearchBar placeholder="Search by stem or tag…" value={search} onChange={setSearch} width={300} />
          <Btn icon="plus" kind="primary" onClick={() => goto('question-edit', { id: 'new' })}>New question</Btn>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 16 }}>
        <div className="card" style={{ height: 'fit-content' }}>
          <div className="card-hd"><h3>Categories</h3></div>
          <div style={{ padding: 8 }}>
            <div className="sb-link" data-active={activeCat === 'all'} onClick={() => setActiveCat('all')}>
              <span>All categories</span>
              <span className="badge">{questions.length}</span>
            </div>
            {categories.map((c) => (
              <div key={c.id} className="sb-link" data-active={activeCat === String(c.id)} onClick={() => setActiveCat(String(c.id))}>
                <span style={{ width: 8, height: 8, borderRadius: 999, background: c.color, flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
                <span className="badge">{c.question_count || 0}</span>
              </div>
            ))}
            <div className="sep" />
            <Btn kind="ghost" size="sm" icon="plus" style={{ width: '100%' }}>New category</Btn>
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <div className="h-stack">
              <Badge tone="accent">
                {activeCat === 'all' ? 'All' : categories.find((c) => c.id === parseInt(activeCat))?.name || 'Category'}
              </Badge>
              <span className="dim" style={{ fontSize: 12.5 }}>· {filtered.length} questions</span>
            </div>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>ID</th>
                <th>Question</th>
                <th>Type</th>
                <th>Difficulty</th>
                <th className="right-align">Marks</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((q) => (
                <tr key={q.id} onClick={() => goto('question-edit', { id: q.id })} style={{ cursor: 'default' }}>
                  <td className="mono dim">{q.id}</td>
                  <td>
                    <div style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', maxWidth: 520 }}>
                      {q.stem}
                    </div>
                    {q.svg_key && (
                      <div className="h-stack dim" style={{ fontSize: 11.5, marginTop: 4, gap: 4 }}>
                        {I.image?.({ size: 11 })} <span>{q.svg_key}</span>
                      </div>
                    )}
                  </td>
                  <td>{q.type === 'single' ? <Badge>Single</Badge> : <Badge tone="info">Multi</Badge>}</td>
                  <td>
                    <Badge tone={q.difficulty === 'easy' ? 'ok' : q.difficulty === 'hard' ? 'bad' : 'warn'}>
                      {q.difficulty}
                    </Badge>
                  </td>
                  <td className="mono right-align">{q.marks}</td>
                  <td onClick={(ev) => ev.stopPropagation()} className="right-align">
                    <Btn kind="ghost" size="sm" icon="edit" />
                    <Btn kind="ghost" size="sm" icon="more" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-dim)' }}>No questions found</div>
          )}
        </div>
      </div>
    </div>
  );
}
