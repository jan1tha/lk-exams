import React, { useState, useEffect } from 'react';
import { Btn, Badge, Bar, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { resultsAPI } from '../../api.js';

function ScoreRing({ score, passed, size = 140 }) {
  const r = (size / 2) - 10;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = passed ? '#4ade80' : '#f87171';
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={10} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={10}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray .6s ease' }}
      />
      <text
        x={size / 2} y={size / 2 + 6}
        textAnchor="middle" dominantBaseline="middle"
        fill="var(--text-0)" fontFamily="var(--mono)" fontSize={size === 140 ? 24 : 18} fontWeight={700}
        style={{ transform: `rotate(90deg) translate(0, -${size}px)` }}
      >
        {score.toFixed(1)}%
      </text>
    </svg>
  );
}

export default function StudentExamResults({ params, goto }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!params?.attemptId) { setError('No attempt specified.'); setLoading(false); return; }
    resultsAPI.get(params.attemptId)
      .then((r) => setResult(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params?.attemptId]);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const attempt = result?.attempt || result;
  const score = parseFloat(attempt?.score || 0);
  const passed = !!attempt?.passed;
  const timeTaken = attempt?.time_taken_seconds;
  const mins = timeTaken ? `${Math.floor(timeTaken / 60)}m ${timeTaken % 60}s` : '—';

  const correct = result?.correct_count ?? '—';
  const incorrect = result?.incorrect_count ?? '—';
  const unanswered = result?.unanswered_count ?? '—';
  const total = result?.total_questions ?? '—';

  return (
    <div className="page" style={{ maxWidth: 640, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', padding: '32px 0 24px' }}>
        <div style={{ position: 'relative', display: 'inline-block', marginBottom: 16 }}>
          <ScoreRing score={score} passed={passed} />
        </div>
        <h1 className="h1" style={{ color: passed ? '#4ade80' : '#f87171' }}>
          {passed ? 'Congratulations, you passed!' : 'Better luck next time'}
        </h1>
        <div className="h-stack" style={{ justifyContent: 'center', gap: 8, marginTop: 8 }}>
          <Badge>{attempt?.exam_code || 'Exam'}</Badge>
          {passed ? <Badge tone="ok" dot>Passed</Badge> : <Badge tone="bad" dot>Failed</Badge>}
        </div>
        {attempt?.exam_title && (
          <div className="dim" style={{ marginTop: 8, fontSize: 13 }}>{attempt.exam_title}</div>
        )}
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 24 }}>
        {[
          { label: 'Correct', value: correct, color: '#4ade80' },
          { label: 'Incorrect', value: incorrect, color: '#f87171' },
          { label: 'Unanswered', value: unanswered, color: 'var(--text-dim)' },
          { label: 'Time taken', value: mins, color: 'var(--accent)' },
        ].map((s) => (
          <div key={s.label} className="card card-pad" style={{ textAlign: 'center' }}>
            <div className="h2 mono" style={{ color: s.color }}>{s.value}</div>
            <div className="cap" style={{ marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Score breakdown */}
      <div className="card card-pad" style={{ marginBottom: 24 }}>
        <div className="eyebrow" style={{ marginBottom: 12 }}>Score breakdown</div>
        <div style={{ marginBottom: 8 }}>
          <div className="between" style={{ marginBottom: 4 }}>
            <span className="dim" style={{ fontSize: 13 }}>Your score</span>
            <span className="mono strong">{score.toFixed(1)}%</span>
          </div>
          <Bar value={score} max={100} />
        </div>
        <div style={{ marginTop: 10 }}>
          <div className="between" style={{ marginBottom: 4 }}>
            <span className="dim" style={{ fontSize: 13 }}>Pass mark</span>
            <span className="mono">{attempt?.pass_mark || '—'}%</span>
          </div>
          <Bar value={attempt?.pass_mark || 0} max={100} />
        </div>
      </div>

      <div className="h-stack" style={{ justifyContent: 'center', gap: 10 }}>
        <Btn kind="ghost" onClick={() => goto('home')}>Back to home</Btn>
        <Btn onClick={() => goto('review', { attemptId: params.attemptId })}>
          Review answers
        </Btn>
        <Btn kind="primary" onClick={() => goto('exam-intro', { examId: attempt?.exam_id })}>
          Try again
        </Btn>
      </div>
    </div>
  );
}
