import React, { useState, useEffect } from 'react';
import { Btn, Badge, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { resultsAPI } from '../../api.js';
import SVG_MAP from '../../svgs.js';

export default function StudentReview({ params, goto }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // all | correct | incorrect | unanswered

  useEffect(() => {
    if (!params?.attemptId) { setError('No attempt specified.'); setLoading(false); return; }
    resultsAPI.get(params.attemptId)
      .then((r) => setData(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params?.attemptId]);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const attempt = data?.attempt || data;
  const questions = data?.questions || [];

  const classified = questions.map((q) => {
    const givenIds = (data?.answers || []).filter((a) => a.question_id === q.id).map((a) => a.option_id);
    const correctIds = (q.options || []).filter((o) => o.is_correct).map((o) => o.id);
    const answered = givenIds.length > 0;
    const allCorrect = answered && correctIds.every((id) => givenIds.includes(id)) && givenIds.every((id) => correctIds.includes(id));
    return { ...q, givenIds, correctIds, answered, allCorrect };
  });

  const filtered = classified.filter((q) => {
    if (filter === 'correct') return q.allCorrect;
    if (filter === 'incorrect') return q.answered && !q.allCorrect;
    if (filter === 'unanswered') return !q.answered;
    return true;
  });

  const counts = {
    all: classified.length,
    correct: classified.filter((q) => q.allCorrect).length,
    incorrect: classified.filter((q) => q.answered && !q.allCorrect).length,
    unanswered: classified.filter((q) => !q.answered).length,
  };

  return (
    <div className="page wide">
      <div className="between" style={{ marginBottom: 16 }}>
        <div>
          <div className="h-stack dim" style={{ fontSize: 12.5 }}>
            <span onClick={() => goto('exam-results', { attemptId: params.attemptId })} style={{ cursor: 'default' }}>Results</span>
            {I.chevron?.({ size: 12 })}
            <span className="strong">Answer review</span>
          </div>
          <h1 className="h1" style={{ marginTop: 6 }}>Answer review</h1>
          <div className="dim" style={{ fontSize: 13, marginTop: 4 }}>
            {attempt?.exam_code || 'Exam'} · {attempt?.exam_title || ''}
          </div>
        </div>
        <Btn kind="ghost" onClick={() => goto('past')}>View all attempts</Btn>
      </div>

      {/* Filter tabs */}
      <div className="h-stack" style={{ gap: 6, marginBottom: 16 }}>
        {[
          { id: 'all', label: 'All', color: 'var(--accent)' },
          { id: 'correct', label: 'Correct', color: '#4ade80' },
          { id: 'incorrect', label: 'Incorrect', color: '#f87171' },
          { id: 'unanswered', label: 'Unanswered', color: 'var(--text-dim)' },
        ].map((f) => (
          <Btn
            key={f.id}
            kind={filter === f.id ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setFilter(f.id)}
          >
            {f.label} ({counts[f.id]})
          </Btn>
        ))}
      </div>

      {/* Questions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filtered.map((q, i) => {
          const statusColor = q.allCorrect ? '#4ade80' : q.answered ? '#f87171' : 'var(--text-dim)';
          return (
            <div key={q.id} className="card card-pad">
              <div className="h-stack" style={{ gap: 10, marginBottom: 12 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', background: statusColor + '22',
                  border: `1.5px solid ${statusColor}`, color: statusColor,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, flexShrink: 0,
                }}>
                  {i + 1}
                </div>
                <span className="dim" style={{ fontSize: 12 }}>Q{i + 1}</span>
                <Badge tone={q.difficulty === 'easy' ? 'ok' : q.difficulty === 'hard' ? 'bad' : 'warn'}>
                  {q.difficulty}
                </Badge>
                <span className="mono dim" style={{ fontSize: 11.5 }}>{q.marks} mark{q.marks !== 1 ? 's' : ''}</span>
                {!q.answered && <Badge>Unanswered</Badge>}
                {q.answered && !q.allCorrect && <Badge tone="bad">Incorrect</Badge>}
                {q.allCorrect && <Badge tone="ok">Correct</Badge>}
              </div>

              <div style={{ fontSize: 14.5, lineHeight: 1.65, marginBottom: q.svg_key ? 12 : 16 }}>
                {q.stem}
              </div>

              {q.svg_key && SVG_MAP[q.svg_key] && (
                <div style={{ marginBottom: 14, padding: 12, background: 'var(--bg-1)', borderRadius: 8, display: 'inline-block' }}
                  dangerouslySetInnerHTML={{ __html: SVG_MAP[q.svg_key] }}
                />
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(q.options || []).map((opt) => {
                  const isGiven = q.givenIds.includes(opt.id);
                  const isCorrect = q.correctIds.includes(opt.id);
                  let bg = 'var(--bg-1)';
                  let border = 'var(--border)';
                  let icon = null;
                  if (isCorrect) { bg = '#4ade8014'; border = '#4ade80'; icon = I.check?.({ size: 13 }); }
                  if (isGiven && !isCorrect) { bg = '#f8717114'; border = '#f87171'; icon = I.x?.({ size: 13, color: '#f87171' }); }
                  return (
                    <div
                      key={opt.id}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px',
                        borderRadius: 8, border: `1.5px solid ${border}`, background: bg,
                      }}
                    >
                      <div style={{
                        width: 18, height: 18, borderRadius: q.type === 'single' ? '50%' : 4, flexShrink: 0,
                        border: `2px solid ${isCorrect ? '#4ade80' : isGiven ? '#f87171' : 'var(--border-2)'}`,
                        background: isCorrect ? '#4ade80' : isGiven ? '#f87171' : 'transparent',
                        marginTop: 2,
                      }} />
                      <span style={{ flex: 1, fontSize: 13.5, lineHeight: 1.5 }}>{opt.text}</span>
                      {icon && <span style={{ color: isCorrect ? '#4ade80' : '#f87171', flexShrink: 0 }}>{icon}</span>}
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8, background: 'var(--bg-2)', borderLeft: '3px solid var(--accent)' }}>
                  <div className="eyebrow" style={{ fontSize: 10.5, marginBottom: 4 }}>Explanation</div>
                  <div style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--text-1)' }}>{q.explanation}</div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-dim)' }}>
            No questions in this filter.
          </div>
        )}
      </div>
    </div>
  );
}
