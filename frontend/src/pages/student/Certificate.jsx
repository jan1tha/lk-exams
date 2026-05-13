import React, { useState, useEffect, useRef } from 'react';
import { Btn, Badge, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { attemptsAPI } from '../../api.js';
import { useApp } from '../../context.jsx';

export default function StudentCertificate({ goto }) {
  const { user } = useApp();
  const [attempts, setAttempts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const certRef = useRef(null);

  useEffect(() => {
    attemptsAPI.list()
      .then((r) => {
        const passed = r.data.filter((a) => a.status === 'completed' && a.passed);
        setAttempts(passed);
        if (passed.length > 0) setSelected(passed[0]);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handlePrint = () => window.print();

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  if (attempts.length === 0) {
    return (
      <div className="page" style={{ maxWidth: 560, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', padding: '48px 0' }}>
          <div style={{ color: 'var(--text-dim)', marginBottom: 12 }}>{I.award?.({ size: 48 })}</div>
          <h2 style={{ fontSize: 20, marginBottom: 8 }}>No certificates yet</h2>
          <p style={{ color: 'var(--text-dim)', fontSize: 13.5, marginBottom: 20 }}>
            Pass an exam to earn your certificate.
          </p>
          <Btn kind="primary" onClick={() => goto('home')}>Take an exam</Btn>
        </div>
      </div>
    );
  }

  const date = selected?.completed_at ? new Date(selected.completed_at).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const score = selected ? parseFloat(selected.score || 0).toFixed(1) : '—';

  return (
    <div className="page" style={{ maxWidth: 800, margin: '0 auto' }}>
      <div className="between" style={{ marginBottom: 20 }}>
        <h1 className="h1">Certificates</h1>
        <div className="h-stack">
          <Btn kind="ghost" size="sm" onClick={handlePrint} icon="upload">Print / Save PDF</Btn>
        </div>
      </div>

      {/* Selector */}
      {attempts.length > 1 && (
        <div className="card card-pad" style={{ marginBottom: 20 }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>Select exam</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {attempts.map((a) => (
              <div
                key={a.id}
                onClick={() => setSelected(a)}
                style={{ cursor: 'default' }}
              >
                <Badge tone={selected?.id === a.id ? 'accent' : undefined}>
                  {a.exam_code} — {parseFloat(a.score || 0).toFixed(1)}%
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Certificate card */}
      {selected && (
        <div
          ref={certRef}
          className="card"
          style={{
            padding: 48,
            textAlign: 'center',
            background: 'var(--bg-1)',
            border: '2px solid var(--accent-line)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Decorative corners */}
          {[
            { top: 12, left: 12, borderTop: '3px solid var(--accent)', borderLeft: '3px solid var(--accent)' },
            { top: 12, right: 12, borderTop: '3px solid var(--accent)', borderRight: '3px solid var(--accent)' },
            { bottom: 12, left: 12, borderBottom: '3px solid var(--accent)', borderLeft: '3px solid var(--accent)' },
            { bottom: 12, right: 12, borderBottom: '3px solid var(--accent)', borderRight: '3px solid var(--accent)' },
          ].map((style, i) => (
            <div key={i} style={{ position: 'absolute', width: 24, height: 24, ...style }} />
          ))}

          <div style={{ color: 'var(--accent)', marginBottom: 12 }}>{I.award?.({ size: 40 })}</div>
          <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--text-dim)', marginBottom: 16 }}>
            Certificate of achievement
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 8 }}>This certifies that</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>{user?.name}</div>
          <div style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 8 }}>has successfully passed</div>
          <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>{selected.exam_title || selected.exam_code}</div>
          <div className="mono" style={{ fontSize: 15, color: 'var(--accent)', marginBottom: 20 }}>
            Score: {score}%
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 24 }}>
            <Badge tone="ok" dot>Passed</Badge>
            <Badge>{selected.exam_code}</Badge>
          </div>

          <div style={{ height: 1, background: 'var(--border)', margin: '0 auto 20px', maxWidth: 320 }} />
          <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{date}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 6 }}>
            Exam Portal · Sri Lanka DMT Practice
          </div>
        </div>
      )}
    </div>
  );
}
