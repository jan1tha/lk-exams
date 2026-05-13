import React, { useState, useEffect } from 'react';
import { Btn, Badge, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { examsAPI, attemptsAPI } from '../../api.js';

export default function StudentExamIntro({ params, goto }) {
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!params?.examId) { setError('No exam specified.'); setLoading(false); return; }
    examsAPI.get(params.examId)
      .then((r) => setExam(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params?.examId]);

  const start = async () => {
    setStarting(true);
    try {
      const r = await attemptsAPI.start({ exam_id: params.examId });
      goto('exam', { attemptId: r.data.attempt_id || r.data.id, examId: params.examId });
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const rules = [
    `This exam has ${exam.questions_per_session} questions and lasts ${exam.duration_minutes} minutes.`,
    `You need ${exam.pass_mark}% to pass.`,
    exam.negative_marks > 0
      ? `Incorrect answers carry a ${exam.negative_marks} mark penalty.`
      : 'There is no penalty for incorrect answers.',
    exam.shuffle_questions ? 'Questions are presented in random order.' : 'Questions are in a fixed order.',
    `You have a maximum of ${exam.max_attempts} attempt${exam.max_attempts !== 1 ? 's' : ''}.`,
    'Do not close or refresh the browser during the exam.',
    exam.show_result ? 'Your result will be shown immediately after submission.' : 'Results will be released later.',
  ];

  return (
    <div className="page" style={{ maxWidth: 640, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', padding: '32px 0 24px' }}>
        <div style={{
          width: 64, height: 64, borderRadius: 16, background: 'var(--accent-dim)',
          border: '1px solid var(--accent-line)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px', color: 'var(--accent)',
        }}>
          {I.exam?.({ size: 28 })}
        </div>
        <h1 className="h1">{exam.title}</h1>
        <div className="h-stack" style={{ justifyContent: 'center', gap: 10, marginTop: 8 }}>
          <Badge>{exam.code}</Badge>
          <Badge tone="ok" dot>Published</Badge>
        </div>
        {exam.description && (
          <p style={{ marginTop: 14, color: 'var(--text-dim)', fontSize: 13.5, lineHeight: 1.6 }}>
            {exam.description}
          </p>
        )}
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 24 }}>
        {[
          { label: 'Questions', value: exam.questions_per_session },
          { label: 'Duration', value: `${exam.duration_minutes}m` },
          { label: 'Pass mark', value: `${exam.pass_mark}%` },
          { label: 'Max attempts', value: exam.max_attempts },
        ].map((s) => (
          <div key={s.label} className="card card-pad" style={{ textAlign: 'center' }}>
            <div className="h2 mono" style={{ color: 'var(--accent)' }}>{s.value}</div>
            <div className="cap" style={{ marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Rules */}
      <div className="card card-pad" style={{ marginBottom: 24 }}>
        <div className="eyebrow" style={{ marginBottom: 12 }}>Before you begin</div>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rules.map((rule, i) => (
            <li key={i} className="h-stack" style={{ alignItems: 'flex-start', gap: 10, fontSize: 13.5 }}>
              <div style={{
                width: 20, height: 20, borderRadius: '50%', background: 'var(--accent-dim)',
                color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700, flexShrink: 0, marginTop: 1,
              }}>
                {i + 1}
              </div>
              <span style={{ color: 'var(--text-1)', lineHeight: 1.5 }}>{rule}</span>
            </li>
          ))}
        </ul>
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
        <Btn kind="ghost" onClick={() => goto('home')}>Go back</Btn>
        <Btn kind="primary" onClick={start} disabled={starting} style={{ minWidth: 160 }}>
          {starting ? 'Starting…' : 'Start exam'}
        </Btn>
      </div>
    </div>
  );
}
