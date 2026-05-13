import React, { useState, useEffect } from 'react';
import { Btn, Badge, Bar, SearchBar, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { attemptsAPI } from '../../api.js';

export default function StudentPastAttempts({ goto }) {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    attemptsAPI.list()
      .then((r) => setAttempts(r.data.filter((a) => a.status === 'completed')))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = attempts.filter((a) => {
    const matchSearch = !search || a.exam_code?.toLowerCase().includes(search.toLowerCase()) || a.exam_title?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (filter === 'passed' && a.passed) || (filter === 'failed' && !a.passed);
    return matchSearch && matchFilter;
  });

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const bestScores = {};
  attempts.forEach((a) => {
    const s = parseFloat(a.score || 0);
    if (!bestScores[a.exam_id] || s > bestScores[a.exam_id]) bestScores[a.exam_id] = s;
  });

  return (
    <div className="page wide">
      <div className="between" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="h1">Past attempts</h1>
          <div className="dim" style={{ marginTop: 4 }}>{attempts.length} completed attempt{attempts.length !== 1 ? 's' : ''}</div>
        </div>
        <SearchBar placeholder="Search by exam…" value={search} onChange={setSearch} width={240} />
      </div>

      {/* Summary */}
      {attempts.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 18 }}>
          {[
            { label: 'Total attempts', value: attempts.length, color: 'var(--accent)' },
            { label: 'Passed', value: attempts.filter((a) => a.passed).length, color: '#4ade80' },
            { label: 'Best score', value: `${Math.max(...attempts.map((a) => parseFloat(a.score || 0))).toFixed(1)}%`, color: '#fbbf24' },
          ].map((s) => (
            <div key={s.label} className="card card-pad" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ width: 4, height: 32, borderRadius: 4, background: s.color, flexShrink: 0 }} />
              <div>
                <div className="cap">{s.label}</div>
                <div className="h2 mono" style={{ marginTop: 2, color: s.color }}>{s.value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      <div className="h-stack" style={{ gap: 4, marginBottom: 12 }}>
        {['all', 'passed', 'failed'].map((f) => (
          <Btn key={f} kind={filter === f ? 'primary' : 'ghost'} size="sm" onClick={() => setFilter(f)}
            style={{ textTransform: 'capitalize' }}>
            {f}
          </Btn>
        ))}
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Exam</th>
              <th className="right-align">Score</th>
              <th style={{ width: 140 }}>Score bar</th>
              <th className="right-align">Time taken</th>
              <th>Status</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => {
              const score = parseFloat(a.score || 0);
              const mins = a.time_taken_seconds ? `${Math.floor(a.time_taken_seconds / 60)}m ${a.time_taken_seconds % 60}s` : '—';
              const date = a.completed_at ? new Date(a.completed_at).toLocaleString() : '—';
              return (
                <tr key={a.id}>
                  <td>
                    <div className="strong" style={{ fontSize: 13 }}>{a.exam_title || a.exam_code}</div>
                    <div className="dim mono" style={{ fontSize: 11.5, marginTop: 2 }}>{a.exam_code}</div>
                  </td>
                  <td className="mono right-align strong" style={{ color: a.passed ? '#4ade80' : '#f87171' }}>
                    {score.toFixed(1)}%
                  </td>
                  <td style={{ paddingRight: 16 }}>
                    <Bar value={score} max={100} />
                  </td>
                  <td className="mono right-align dim">{mins}</td>
                  <td>{a.passed ? <Badge tone="ok" dot>Passed</Badge> : <Badge tone="bad" dot>Failed</Badge>}</td>
                  <td className="dim" style={{ fontSize: 12 }}>{date}</td>
                  <td>
                    <Btn kind="ghost" size="sm" onClick={() => goto('exam-results', { attemptId: a.id })}>
                      View
                    </Btn>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-dim)' }}>
            {search || filter !== 'all' ? 'No attempts match your filter.' : 'No completed attempts yet. Take an exam to see your results here.'}
          </div>
        )}
      </div>
    </div>
  );
}
