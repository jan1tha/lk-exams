import React, { useState, useEffect } from 'react';
import { Btn, Badge, Chip, SearchBar, Tabs, I, LoadingSpinner, ErrorBanner } from '../../components/index.jsx';
import { examsAPI } from '../../api.js';

export default function AdminExams({ goto }) {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');

  useEffect(() => {
    examsAPI.list()
      .then((r) => setExams(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = exams.filter((e) =>
    (filter === 'all' || e.status === filter) &&
    (q === '' || e.title.toLowerCase().includes(q.toLowerCase()) || e.code.toLowerCase().includes(q.toLowerCase()))
  );

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorBanner message={error} />;

  const counts = {
    all: exams.length,
    published: exams.filter((e) => e.status === 'published').length,
    draft: exams.filter((e) => e.status === 'draft').length,
    archived: exams.filter((e) => e.status === 'archived').length,
  };

  return (
    <div className="page wide">
      <div className="between" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="h1">Exams</h1>
          <div className="dim" style={{ marginTop: 4 }}>{filtered.length} of {exams.length} exams</div>
        </div>
        <div className="h-stack">
          <SearchBar placeholder="Search exams by title or code…" value={q} onChange={setQ} />
          <Btn icon="plus" kind="primary" onClick={() => goto('exam-edit', { id: 'new' })}>New exam</Btn>
        </div>
      </div>

      <div className="card">
        <Tabs
          tabs={[
            { id: 'all',       label: 'All',       count: counts.all },
            { id: 'published', label: 'Published', count: counts.published },
            { id: 'draft',     label: 'Drafts',    count: counts.draft },
            { id: 'archived',  label: 'Archived',  count: counts.archived },
          ]}
          active={filter}
          onChange={setFilter}
        />
        <table className="table">
          <thead>
            <tr>
              <th>Exam</th>
              <th>Category</th>
              <th>Status</th>
              <th className="right-align">Questions</th>
              <th className="right-align">Duration</th>
              <th className="right-align">Pass mark</th>
              <th className="right-align">Attempts</th>
              <th className="right-align">Avg score</th>
              <th>Updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr key={e.id} onClick={() => goto('exam-edit', { id: e.id })} style={{ cursor: 'default' }}>
                <td>
                  <div className="strong">{e.title}</div>
                  <div className="dim mono" style={{ fontSize: 11.5, marginTop: 2 }}>
                    {e.code}{e.author_name ? ' · ' + e.author_name : ''}
                  </div>
                </td>
                <td>
                  {e.category_name ? (
                    <Chip color={e.category_color}>{e.category_name}</Chip>
                  ) : (
                    <span className="dim">—</span>
                  )}
                </td>
                <td>
                  {e.status === 'published' && <Badge tone="ok" dot>Published</Badge>}
                  {e.status === 'draft'     && <Badge tone="warn" dot>Draft</Badge>}
                  {e.status === 'archived'  && <Badge dot>Archived</Badge>}
                </td>
                <td className="mono right-align">{e.question_count || 0}</td>
                <td className="mono right-align">{e.duration_minutes}m</td>
                <td className="mono right-align">{e.pass_mark}%</td>
                <td className="mono right-align">{e.attempt_count || 0}</td>
                <td className="right-align">
                  {e.attempt_count > 0 ? (
                    <span className="mono">{parseFloat(e.avg_score || 0).toFixed(1)}%</span>
                  ) : <span className="dim">—</span>}
                </td>
                <td className="dim" style={{ fontSize: 12 }}>
                  {new Date(e.updated_at).toLocaleDateString()}
                </td>
                <td onClick={(ev) => ev.stopPropagation()}>
                  <Btn kind="ghost" size="sm" icon="more" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-dim)' }}>No exams found</div>
        )}
      </div>
    </div>
  );
}
