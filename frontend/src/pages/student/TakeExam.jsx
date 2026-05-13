import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Btn, Badge, I, Modal } from '../../components/index.jsx';
import { attemptsAPI } from '../../api.js';
import SVG_MAP from '../../svgs.js';

function fmt(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function StudentTakeExam({ params, goto }) {
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({}); // { qid: [optionId, ...] }
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!params?.attemptId) return;
    attemptsAPI.get(params.attemptId)
      .then((r) => {
        const data = r.data;
        setAttempt(data.attempt);
        setQuestions(data.questions || []);
        // Pre-fill any existing answers
        const ans = {};
        (data.answers || []).forEach((a) => {
          if (!ans[a.question_id]) ans[a.question_id] = [];
          ans[a.question_id].push(a.option_id);
        });
        setAnswers(ans);
        // Calculate time left
        const startedAt = new Date(data.attempt.started_at).getTime();
        const durMs = (data.attempt.duration_minutes || 45) * 60 * 1000;
        const elapsed = Date.now() - startedAt;
        const remaining = Math.max(0, Math.floor((durMs - elapsed) / 1000));
        setTimeLeft(remaining);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [params?.attemptId]);

  // Timer
  useEffect(() => {
    if (timeLeft === null) return;
    if (timeLeft <= 0) { handleSubmit(true); return; }
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(timerRef.current); handleSubmit(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timeLeft !== null]);

  const handleSubmit = useCallback(async (auto = false) => {
    if (!auto) setShowConfirm(false);
    clearInterval(timerRef.current);
    setSubmitting(true);
    try {
      const payload = Object.entries(answers).map(([qid, opts]) => ({
        question_id: parseInt(qid),
        option_ids: opts,
      }));
      await attemptsAPI.submit(params.attemptId, { answers: payload });
      goto('exam-results', { attemptId: params.attemptId });
    } catch (e) {
      alert(e.response?.data?.error || e.message);
      setSubmitting(false);
    }
  }, [answers, params?.attemptId, goto]);

  const toggleAnswer = (q, optId) => {
    setAnswers((prev) => {
      const cur = prev[q.id] || [];
      if (q.type === 'single') {
        return { ...prev, [q.id]: [optId] };
      }
      // multi
      if (cur.includes(optId)) return { ...prev, [q.id]: cur.filter((x) => x !== optId) };
      return { ...prev, [q.id]: [...cur, optId] };
    });
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg-0)' }}>
        <div style={{ color: 'var(--text-dim)', fontFamily: 'var(--mono)', fontSize: 13 }}>Loading exam…</div>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="dim">No questions found for this attempt.</div>
          <Btn style={{ marginTop: 12 }} onClick={() => goto('home')}>Back to home</Btn>
        </div>
      </div>
    );
  }

  const q = questions[current];
  const selectedOpts = answers[q?.id] || [];
  const answered = questions.filter((qq) => (answers[qq.id] || []).length > 0).length;
  const timerWarning = timeLeft !== null && timeLeft < 120;

  return (
    <>
      <div style={{ minHeight: '100vh', display: 'grid', gridTemplateRows: 'auto 1fr', background: 'var(--bg-0)' }}>
        {/* Top bar */}
        <div style={{
          height: 56, display: 'flex', alignItems: 'center', padding: '0 24px', gap: 16,
          borderBottom: '1px solid var(--border)', background: 'var(--bg-1)',
        }}>
          <div style={{ flex: 1 }}>
            <span className="strong" style={{ fontSize: 13.5 }}>{attempt?.exam_title || attempt?.exam_code || 'Exam'}</span>
          </div>
          <div className="h-stack" style={{ gap: 6 }}>
            <Badge tone="warn">{answered}/{questions.length} answered</Badge>
          </div>
          <div style={{
            fontFamily: 'var(--mono)', fontSize: 22, fontWeight: 700, minWidth: 80, textAlign: 'center',
            color: timerWarning ? '#f87171' : 'var(--text-0)',
          }}>
            {timeLeft !== null ? fmt(timeLeft) : '--:--'}
          </div>
          <Btn kind="primary" onClick={() => setShowConfirm(true)} disabled={submitting}>
            Submit exam
          </Btn>
        </div>

        {/* Body */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', height: 'calc(100vh - 56px)', overflow: 'hidden' }}>
          {/* Question area */}
          <div style={{ padding: 32, overflowY: 'auto' }}>
            {q && (
              <>
                <div className="h-stack" style={{ gap: 8, marginBottom: 16 }}>
                  <span className="dim" style={{ fontSize: 13 }}>Q{current + 1} of {questions.length}</span>
                  <Badge tone={q.difficulty === 'easy' ? 'ok' : q.difficulty === 'hard' ? 'bad' : 'warn'}>
                    {q.difficulty}
                  </Badge>
                  <Badge>{q.type === 'single' ? 'Single' : 'Multi'}</Badge>
                  <span className="mono dim" style={{ fontSize: 11.5 }}>{q.marks} mark{q.marks !== 1 ? 's' : ''}</span>
                </div>

                <div style={{ fontSize: 16, lineHeight: 1.65, marginBottom: 20, fontWeight: 400 }}>
                  {q.stem}
                </div>

                {q.svg_key && SVG_MAP[q.svg_key] && (
                  <div style={{
                    marginBottom: 20, padding: 16,
                    background: 'var(--bg-1)', borderRadius: 10,
                    display: 'inline-block',
                  }}
                    dangerouslySetInnerHTML={{ __html: SVG_MAP[q.svg_key] }}
                  />
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {(q.options || []).map((opt) => {
                    const sel = selectedOpts.includes(opt.id);
                    return (
                      <div
                        key={opt.id}
                        onClick={() => toggleAnswer(q, opt.id)}
                        style={{
                          display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 16px',
                          borderRadius: 10,
                          border: `2px solid ${sel ? 'var(--accent)' : 'var(--border)'}`,
                          background: sel ? 'var(--accent-dim)' : 'var(--bg-1)',
                          cursor: 'default', transition: 'all .12s',
                        }}
                      >
                        <div style={{
                          width: 20, height: 20, borderRadius: q.type === 'single' ? '50%' : 4, flexShrink: 0,
                          border: `2px solid ${sel ? 'var(--accent)' : 'var(--border-2)'}`,
                          background: sel ? 'var(--accent)' : 'transparent',
                          marginTop: 1,
                        }} />
                        <span style={{ lineHeight: 1.55, fontSize: 14 }}>{opt.text}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="h-stack" style={{ marginTop: 24, gap: 10 }}>
                  <Btn kind="ghost" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>
                    {I.chevron?.({ size: 14, style: { transform: 'rotate(180deg)' } })} Previous
                  </Btn>
                  <Btn kind="ghost" onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))} disabled={current === questions.length - 1}>
                    Next {I.chevron?.({ size: 14 })}
                  </Btn>
                </div>
              </>
            )}
          </div>

          {/* Navigator panel */}
          <div style={{
            borderLeft: '1px solid var(--border)', background: 'var(--bg-1)',
            overflowY: 'auto', padding: 16,
          }}>
            <div className="eyebrow" style={{ marginBottom: 12 }}>Question navigator</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
              {questions.map((qq, i) => {
                const isAnswered = (answers[qq.id] || []).length > 0;
                const isCurrent = i === current;
                return (
                  <button
                    key={qq.id}
                    onClick={() => setCurrent(i)}
                    style={{
                      width: 36, height: 36, borderRadius: 6, fontFamily: 'var(--mono)', fontSize: 12,
                      border: isCurrent ? '2px solid var(--accent)' : '1px solid var(--border)',
                      background: isAnswered
                        ? (isCurrent ? 'var(--accent)' : 'var(--accent-dim)')
                        : (isCurrent ? 'var(--bg-2)' : 'transparent'),
                      color: isCurrent && isAnswered ? '#000' : isCurrent ? 'var(--accent)' : isAnswered ? 'var(--accent)' : 'var(--text-dim)',
                      cursor: 'pointer', fontWeight: isCurrent ? 700 : 400,
                    }}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="sep" style={{ margin: '16px 0' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { color: 'var(--accent)', label: 'Answered' },
                { color: 'var(--border)', label: 'Not answered' },
              ].map((leg) => (
                <div key={leg.label} className="h-stack" style={{ gap: 8, fontSize: 12 }}>
                  <div style={{ width: 12, height: 12, borderRadius: 3, background: leg.color }} />
                  <span className="dim">{leg.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showConfirm && (
        <Modal title="Submit exam?" onClose={() => setShowConfirm(false)}>
          <div style={{ padding: '4px 0 8px' }}>
            <div style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-1)', marginBottom: 16 }}>
              You have answered <strong>{answered}</strong> out of <strong>{questions.length}</strong> questions.
              {answered < questions.length && (
                <div style={{ marginTop: 8, color: '#fbbf24' }}>
                  {questions.length - answered} question{questions.length - answered !== 1 ? 's' : ''} unanswered.
                  Unanswered questions score zero.
                </div>
              )}
            </div>
            <div className="h-stack" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <Btn kind="ghost" onClick={() => setShowConfirm(false)}>Review answers</Btn>
              <Btn kind="primary" onClick={() => handleSubmit(false)} disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit now'}
              </Btn>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
