import React, { useState, useEffect } from 'react';
import { Stat, Btn, Badge, Bar, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { resultsAPI, categoriesAPI } from '../../api.js';

export default function AdminDashboard({ goto }) {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      resultsAPI.stats(),
      resultsAPI.list({ limit: 8 }),
      categoriesAPI.list(),
    ])
      .then(([s, r, c]) => {
        setStats(s.data);
        setRecent(r.data);
        setCategories(c.data.slice(0, 8));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="page">
      <div className="between" style={{ marginBottom: 18 }}>
        <div>
          <div className="eyebrow">{today}</div>
          <h1 className="h1" style={{ marginTop: 4 }}>Welcome back, Admin</h1>
        </div>
        <div className="h-stack">
          <Btn icon="upload">Import</Btn>
          <Btn icon="plus" kind="primary" onClick={() => goto('exam-edit', { id: 'new' })}>New exam</Btn>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 18 }}>
        <Stat label="Total exams"    value={stats?.total_exams ?? '—'}     delta="published" deltaDir="up" spark={[40,55,30,65,50,72,68]} />
        <Stat label="Question bank"  value={stats?.question_count ?? '—'}  delta="total questions" deltaDir="up" spark={[20,30,45,40,55,68,80]} accent="#a78bfa" />
        <Stat label="Attempts today" value={stats?.attempts_today ?? '—'}  delta="today" spark={[60,72,55,68,80,62,48]} accent="#fbbf24" />
        <Stat label="Avg pass rate"  value={stats ? `${stats.avg_pass_rate}%` : '—'} delta="all time" deltaDir="up" spark={[55,58,62,60,64,67,67]} accent="#4ade80" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-hd">
            <h3>Recent attempts</h3>
            <span className="badge accent"><span className="dot"/> live</span>
            <div className="right">
              <Btn size="sm" kind="ghost" onClick={() => goto('results')}>View all →</Btn>
            </div>
          </div>
          {recent.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-dim)' }}>No attempts yet</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th><th>Exam</th><th>Score</th><th>Time</th><th>Status</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => {
                  const initials = r.student_name?.split(' ').map((s) => s[0]).join('').slice(0, 2) || '?';
                  const mins = r.time_taken_seconds ? Math.floor(r.time_taken_seconds / 60) + 'm' : '—';
                  const date = r.completed_at ? new Date(r.completed_at).toLocaleDateString() : '—';
                  return (
                    <tr key={r.id}>
                      <td className="h-stack">
                        <div className="avatar sm">{initials}</div>
                        <span>{r.student_name}</span>
                      </td>
                      <td className="mono dim" style={{ fontSize: 11.5 }}>{r.exam_code}</td>
                      <td className="mono strong">{r.score ? parseFloat(r.score).toFixed(1) : '—'}%</td>
                      <td className="mono dim">{mins}</td>
                      <td>{r.passed ? <Badge tone="ok" dot>Passed</Badge> : <Badge tone="bad" dot>Failed</Badge>}</td>
                      <td className="dim mono" style={{ fontSize: 11.5 }}>{date}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>Categories</h3>
          </div>
          <div style={{ padding: 12 }}>
            {categories.length === 0 ? (
              <div style={{ color: 'var(--text-dim)', fontSize: 13, padding: 8 }}>No categories yet</div>
            ) : (
              categories.map((c) => {
                const pct = Math.min(100, c.question_count > 0 ? Math.floor((c.question_count / 10)) : 0);
                return (
                  <div key={c.id} style={{ marginBottom: 12 }}>
                    <div className="between" style={{ marginBottom: 4 }}>
                      <div className="h-stack" style={{ gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 999, background: c.color }} />
                        <span style={{ fontSize: 12.5 }}>{c.name}</span>
                      </div>
                      <span className="mono dim" style={{ fontSize: 11.5 }}>{c.question_count || 0}</span>
                    </div>
                    <Bar value={Math.min(c.question_count || 0, 200)} max={200} />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
