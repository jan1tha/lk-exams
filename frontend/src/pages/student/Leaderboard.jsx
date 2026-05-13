import React, { useState, useEffect } from 'react';
import { Badge, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { resultsAPI } from '../../api.js';
import { useApp } from '../../context.jsx';

function Medal({ rank }) {
  if (rank === 1) return <span style={{ fontSize: 20 }}>🥇</span>;
  if (rank === 2) return <span style={{ fontSize: 20 }}>🥈</span>;
  if (rank === 3) return <span style={{ fontSize: 20 }}>🥉</span>;
  return <span className="mono dim" style={{ fontSize: 13, fontWeight: 600 }}>#{rank}</span>;
}

export default function StudentLeaderboard() {
  const { user } = useApp();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    resultsAPI.leaderboard()
      .then((r) => setEntries(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);
  const myRank = entries.findIndex((e) => e.student_id === user?.id) + 1;

  return (
    <div className="page" style={{ maxWidth: 720, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={{ color: 'var(--accent)', marginBottom: 8 }}>{I.trophy?.({ size: 32 })}</div>
        <h1 className="h1">Leaderboard</h1>
        <div className="dim" style={{ marginTop: 6, fontSize: 13 }}>
          Top students by highest score
          {myRank > 0 && <span> · You are ranked <strong>#{myRank}</strong></span>}
        </div>
      </div>

      {/* Podium */}
      {podium.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 12, marginBottom: 32 }}>
          {/* Reorder: 2nd, 1st, 3rd */}
          {[podium[1], podium[0], podium[2]].filter(Boolean).map((e, idx) => {
            const rank = e === podium[0] ? 1 : e === podium[1] ? 2 : 3;
            const heights = [120, 160, 100];
            const h = heights[rank - 1];
            const isMe = e.student_id === user?.id;
            const colors = ['#c0c0c0', '#ffd700', '#cd7f32'];
            const col = colors[rank - 1];
            const initials = e.student_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
            return (
              <div key={e.student_id} style={{ textAlign: 'center', flex: rank === 1 ? '0 0 140px' : '0 0 120px' }}>
                <div style={{ marginBottom: 8 }}>
                  <div className="avatar" style={{ margin: '0 auto 6px', background: col + '33', border: `2px solid ${col}`, color: col }}>
                    {initials}
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {e.student_name}
                    {isMe && <span style={{ color: 'var(--accent)', fontSize: 11 }}> (you)</span>}
                  </div>
                  <div className="mono" style={{ fontSize: 13, color: col, fontWeight: 700 }}>
                    {parseFloat(e.best_score).toFixed(1)}%
                  </div>
                </div>
                <div style={{
                  height: h, background: col + '22', border: `1px solid ${col + '55'}`,
                  borderRadius: '6px 6px 0 0', display: 'flex', alignItems: 'flex-start',
                  justifyContent: 'center', paddingTop: 8,
                }}>
                  <Medal rank={rank} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rest of the table */}
      {rest.length > 0 && (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>Rank</th>
                <th>Student</th>
                <th className="right-align">Best score</th>
                <th className="right-align">Attempts</th>
                <th className="right-align">Passed</th>
              </tr>
            </thead>
            <tbody>
              {rest.map((e, i) => {
                const rank = i + 4;
                const isMe = e.student_id === user?.id;
                const initials = e.student_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
                return (
                  <tr key={e.student_id} style={{ background: isMe ? 'var(--accent-dim)' : undefined }}>
                    <td className="mono dim" style={{ fontWeight: 600 }}>#{rank}</td>
                    <td>
                      <div className="h-stack" style={{ gap: 8 }}>
                        <div className="avatar sm">{initials}</div>
                        <span style={{ fontSize: 13 }}>
                          {e.student_name}
                          {isMe && <span style={{ color: 'var(--accent)', fontSize: 11 }}> (you)</span>}
                        </span>
                      </div>
                    </td>
                    <td className="mono right-align strong">{parseFloat(e.best_score).toFixed(1)}%</td>
                    <td className="mono right-align dim">{e.attempt_count}</td>
                    <td className="mono right-align">
                      <Badge tone="ok">{e.pass_count}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {entries.length === 0 && (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
          No results yet. Be the first to complete an exam!
        </div>
      )}
    </div>
  );
}
