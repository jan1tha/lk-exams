import React, { useState, useEffect } from 'react';
import { Btn, Badge, Bar, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { examsAPI, attemptsAPI } from '../../api.js';
import { useApp } from '../../context.jsx';

export default function StudentDashboard({ goto }) {
  const { user } = useApp();
  const [exams, setExams] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([examsAPI.list(), attemptsAPI.list()])
      .then(([e, a]) => {
        setExams(e.data);
        setRecent(a.data.slice(0, 5));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const inProgress = recent.filter((a) => a.status === 'in_progress');
  const published = exams.filter((e) => e.status === 'published');
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div className="page">
      <div className="between" style={{ marginBottom: 20 }}>
        <div>
          <div className="eyebrow">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <h1 className="h1" style={{ marginTop: 4 }}>{greeting}, {user?.name?.split(' ')[0] || 'Student'}</h1>
        </div>
      </div>

      {/* In-progress banner */}
      {inProgress.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          {inProgress.map((a) => (
            <div
              key={a.id}
              className="card card-pad"
              style={{ border: '1px solid var(--accent-line)', background: 'var(--accent-dim)', display: 'flex', gap: 14, alignItems: 'center' }}
            >
              <div style={{ color: 'var(--accent)', flexShrink: 0 }}>{I.exam?.({ size: 20 })}</div>
              <div style={{ flex: 1 }}>
                <div className="strong">{a.exam_title || 'Exam in progress'}</div>
                <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>
                  Started {new Date(a.started_at).toLocaleString()} · {a.duration_minutes}min
                </div>
              </div>
              <Btn kind="primary" size="sm" onClick={() => goto('exam', { attemptId: a.id, examId: a.exam_id })}>
                Resume
              </Btn>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 }}>
        {/* Available exams */}
        <div>
          <div className="between" style={{ marginBottom: 10 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600 }}>Available exams</h3>
            <span className="dim" style={{ fontSize: 12 }}>{published.length} published</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {published.map((e) => {
              const attempts = recent.filter((a) => a.exam_id === e.id && a.status === 'completed');
              const bestScore = attempts.length > 0 ? Math.max(...attempts.map((a) => parseFloat(a.score || 0))) : null;
              return (
                <div key={e.id} className="card card-pad" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: e.category_color ? e.category_color + '22' : 'var(--bg-2)',
                    border: `1px solid ${e.category_color ? e.category_color + '44' : 'var(--border)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    color: e.category_color || 'var(--accent)',
                  }}>
                    {I.exam?.({ size: 18 })}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="strong" style={{ fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.title}</div>
                    <div className="h-stack dim" style={{ fontSize: 11.5, marginTop: 3, gap: 8 }}>
                      <span>{e.duration_minutes}min</span>
                      <span>·</span>
                      <span>{e.questions_per_session} questions</span>
                      <span>·</span>
                      <span>{e.pass_mark}% to pass</span>
                    </div>
                    {bestScore !== null && (
                      <div style={{ marginTop: 5 }}>
                        <Bar value={bestScore} max={100} />
                        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
                          Best: {bestScore.toFixed(1)}%
                        </div>
                      </div>
                    )}
                  </div>
                  <Btn kind="primary" size="sm" onClick={() => goto('exam-intro', { examId: e.id })}>
                    Start
                  </Btn>
                </div>
              );
            })}
            {published.length === 0 && (
              <div className="card card-pad" style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 13 }}>
                No exams available right now.
              </div>
            )}
          </div>
        </div>

        {/* Recent attempts */}
        <div>
          <div className="between" style={{ marginBottom: 10 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600 }}>Recent attempts</h3>
            <Btn kind="ghost" size="sm" onClick={() => goto('past')}>View all →</Btn>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recent.filter((a) => a.status === 'completed').map((a) => (
              <div
                key={a.id}
                className="card card-pad"
                onClick={() => goto('exam-results', { attemptId: a.id })}
                style={{ cursor: 'default' }}
              >
                <div className="between">
                  <div>
                    <div className="strong" style={{ fontSize: 13 }}>{a.exam_code}</div>
                    <div className="dim" style={{ fontSize: 11.5, marginTop: 2 }}>
                      {a.completed_at ? new Date(a.completed_at).toLocaleDateString() : '—'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="mono strong" style={{ fontSize: 15, color: a.passed ? '#4ade80' : '#f87171' }}>
                      {parseFloat(a.score || 0).toFixed(1)}%
                    </div>
                    <div style={{ marginTop: 3 }}>
                      {a.passed ? <Badge tone="ok" dot>Passed</Badge> : <Badge tone="bad" dot>Failed</Badge>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {recent.filter((a) => a.status === 'completed').length === 0 && (
              <div className="card card-pad" style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 13 }}>
                No completed attempts yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
