import React, { useState } from 'react';
import { useApp } from '../../context.jsx';
import { Btn, I } from '../../components/index.jsx';

export default function StudentLogin() {
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) { setError('Please enter your email and password.'); return; }
    setLoading(true);
    setError('');
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr', background: 'var(--bg-0)' }}>
      {/* Left panel — branding */}
      <div style={{
        background: 'linear-gradient(135deg, var(--bg-1) 0%, var(--bg-2) 100%)',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        padding: 48, gap: 0,
        borderRight: '1px solid var(--border)',
      }}>
        <div style={{ maxWidth: 400, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 48 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10, background: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20, fontWeight: 800, color: '#000',
            }}>E</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Exam Portal</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-dim)', marginTop: 1 }}>Sri Lanka DMT</div>
            </div>
          </div>

          <h2 style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.25, marginBottom: 16 }}>
            Prepare for your<br />driving licence test.
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-dim)', lineHeight: 1.65, marginBottom: 32 }}>
            Practice with 171 official Department of Motor Traffic
            questions in Sinhala. Track your progress, beat the leaderboard,
            and earn your certificate.
          </p>

          {/* Feature bullets */}
          {[
            { ic: 'book',   text: '171 official DMT practice questions' },
            { ic: 'chart',  text: 'Instant score + detailed review' },
            { ic: 'trophy', text: 'Leaderboard and certificates' },
          ].map((f) => (
            <div key={f.text} className="h-stack" style={{ gap: 10, marginBottom: 14 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8, background: 'var(--accent-dim)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                color: 'var(--accent)',
              }}>
                {I[f.ic]?.({ size: 15 })}
              </div>
              <span style={{ fontSize: 13.5 }}>{f.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — login form */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48 }}>
        <div style={{ maxWidth: 380, width: '100%' }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>Sign in</h1>
          <p style={{ color: 'var(--text-dim)', fontSize: 13.5, marginBottom: 32 }}>
            Enter your credentials to continue.
          </p>

          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: 8, background: '#f871711a',
              border: '1px solid #f87171', color: '#f87171',
              fontSize: 13, marginBottom: 20,
            }}>
              {error}
            </div>
          )}

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="field">
              <label className="label">Email address</label>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                autoComplete="email"
              />
            </div>
            <div className="field">
              <label className="label">Password</label>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <button
              type="submit"
              className="btn primary"
              disabled={loading}
              style={{ marginTop: 4, width: '100%', justifyContent: 'center' }}
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div style={{ marginTop: 32, padding: 14, background: 'var(--bg-1)', borderRadius: 10, fontSize: 12.5, color: 'var(--text-dim)' }}>
            <div style={{ fontWeight: 600, marginBottom: 6, color: 'var(--text-0)' }}>Demo credentials</div>
            <div>Admin: <span className="mono">admin@exam.portal</span> / <span className="mono">admin123</span></div>
            <div style={{ marginTop: 3 }}>Student: <span className="mono">priyantha@school.lk</span> / <span className="mono">student123</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
