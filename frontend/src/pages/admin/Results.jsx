import React, { useState, useEffect } from 'react';
import { Btn, Badge, SearchBar, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { resultsAPI } from '../../api.js';

export default function AdminResults() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    resultsAPI.list()
      .then((r) => setResults(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = results.filter((r) => {
    const matchFilter = filter === 'all' || (filter === 'passed' && r.passed) || (filter === 'failed' && !r.passed);
    const matchSearch = !search ||
      r.student_name?.toLowerCase().includes(search.toLowerCase()) ||
      r.exam_code?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const passRate = total > 0 ? ((passed / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="page wide">
      <div className="between" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="h1">Results</h1>
          <div className="dim" style={{ marginTop: 4 }}>
            {total} attempts · {passRate}% pass rate
          </div>
        </div>
        <div className="h-stack">
          <SearchBar placeholder="Search by student or exam code…" value={search} onChange={setSearch} width={280} />
        </div>
      </div>

      {/* Summary tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 18 }}>
        {[
          { label: 'Total attempts', value: total, accent: 'var(--accent)' },
          { label: 'Passed', value: passed, accent: '#4ade80' },
          { label: 'Failed', value: total - passed, accent: '#f87171' },
        ].map((tile) => (
          <div key={tile.label} className="card card-pad" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 4, height: 36, borderRadius: 4, background: tile.accent, flexShrink: 0 }} />
            <div>
              <div className="cap">{tile.label}</div>
              <div className="h2 mono" style={{ marginTop: 2, color: tile.accent }}>{tile.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="h-stack" style={{ gap: 4, marginBottom: 12 }}>
        {['all', 'passed', 'failed'].map((f) => (
          <Btn
            key={f}
            kind={filter === f ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setFilter(f)}
            style={{ textTransform: 'capitalize' }}
          >
            {f}
          </Btn>
        ))}
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Exam</th>
              <th className="right-align">Score</th>
              <th className="right-align">Time taken</th>
              <th>Status</th>
              <th>Completed</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const initials = r.student_name?.split(' ').map((s) => s[0]).join('').slice(0, 2) || '?';
              const mins = r.time_taken_seconds ? Math.floor(r.time_taken_seconds / 60) + 'm ' + (r.time_taken_seconds % 60) + 's' : '—';
              const date = r.completed_at ? new Date(r.completed_at).toLocaleString() : '—';
              return (
                <tr key={r.id}>
                  <td>
                    <div className="h-stack" style={{ gap: 8 }}>
                      <div className="avatar sm">{initials}</div>
                      <span>{r.student_name}</span>
                    </div>
                  </td>
                  <td className="mono dim" style={{ fontSize: 12 }}>{r.exam_code}</td>
                  <td className="mono right-align strong">{r.score ? parseFloat(r.score).toFixed(1) : '—'}%</td>
                  <td className="mono right-align dim">{mins}</td>
                  <td>{r.passed ? <Badge tone="ok" dot>Passed</Badge> : <Badge tone="bad" dot>Failed</Badge>}</td>
                  <td className="dim" style={{ fontSize: 12 }}>{date}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-dim)' }}>No results found</div>
        )}
      </div>
    </div>
  );
}
