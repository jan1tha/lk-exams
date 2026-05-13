import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from './context.jsx';
import { I } from './components/index.jsx';
import { SearchBar } from './components/index.jsx';
import TweaksPanel, { useTweaks, TweakSection, TweakColor, TweakRadio } from './components/TweaksPanel.jsx';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminExams from './pages/admin/Exams.jsx';
import AdminExamEdit from './pages/admin/ExamEdit.jsx';
import AdminQuestionBank from './pages/admin/QuestionBank.jsx';
import AdminQuestionEdit from './pages/admin/QuestionEdit.jsx';
import AdminClusters from './pages/admin/Clusters.jsx';
import AdminCategories from './pages/admin/Categories.jsx';
import AdminStudents from './pages/admin/Students.jsx';
import AdminResults from './pages/admin/Results.jsx';

// Student pages
import StudentLogin from './pages/student/Login.jsx';
import StudentDashboard from './pages/student/Dashboard.jsx';
import StudentExamIntro from './pages/student/ExamIntro.jsx';
import StudentTakeExam from './pages/student/TakeExam.jsx';
import StudentExamResults from './pages/student/ExamResults.jsx';
import StudentReview from './pages/student/Review.jsx';
import StudentPastAttempts from './pages/student/PastAttempts.jsx';
import StudentLeaderboard from './pages/student/Leaderboard.jsx';
import StudentCertificate from './pages/student/Certificate.jsx';

const ACCENT_OPTIONS = [
  '#22d3ee', '#a78bfa', '#34d399', '#fbbf24', '#f87171',
];

const TWEAK_DEFAULTS = {
  theme: 'system',  // 'light' | 'dark' | 'system'
  density: 'regular',
  accent: '#22d3ee',
};

function resolveIsDark(theme) {
  if (theme === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches;
  return theme === 'dark';
}

export default function App() {
  const { user, logout, loading } = useApp();
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [route, setRoute] = useState({ name: 'home', params: null });

  const goto = useCallback((name, params = null) => {
    setRoute({ name, params });
    requestAnimationFrame(() => {
      const m = document.querySelector('.main');
      if (m) m.scrollTo({ top: 0, behavior: 'instant' });
    });
  }, []);

  // Apply theme / density / accent
  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.theme = resolveIsDark(t.theme) ? 'dark' : 'light';
    };
    apply();
    // Follow system preference live when in system mode
    if (t.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [t.theme]);

  useEffect(() => {
    document.documentElement.dataset.density = t.density;
  }, [t.density]);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', t.accent);
    document.documentElement.style.setProperty('--accent-dim', t.accent + '29');
    document.documentElement.style.setProperty('--accent-line', t.accent + '52');
  }, [t.accent]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg-0)' }}>
        <div style={{ color: 'var(--text-mute)', fontFamily: 'var(--mono)', fontSize: 13 }}>Loading…</div>
      </div>
    );
  }

  // Not logged in: show student login
  if (!user) {
    return (
      <>
        <StudentLogin />
        <AppTweaks t={t} setTweak={setTweak} />
      </>
    );
  }

  // Take exam is full-bleed
  if (user.role === 'student' && route.name === 'exam') {
    return (
      <>
        <StudentTakeExam params={route.params} goto={goto} />
        <AppTweaks t={t} setTweak={setTweak} />
      </>
    );
  }

  return (
    <>
      <div className="app">
        <Sidebar role={user.role} route={route} goto={goto} onSignOut={logout} user={user} />
        <main className="main">
          <Topbar role={user.role} route={route} goto={goto} theme={t.theme} setTheme={(v) => setTweak('theme', v)} user={user} />
          <PageRouter role={user.role} route={route} goto={goto} />
        </main>
      </div>
      <AppTweaks t={t} setTweak={setTweak} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sidebar
// ─────────────────────────────────────────────────────────────────────────────
function Sidebar({ role, route, goto, onSignOut, user }) {
  const adminNav = [
    { id: 'home',       label: 'Dashboard',     ic: 'dashboard' },
    { id: 'exams',      label: 'Exams',         ic: 'exam' },
    { id: 'bank',       label: 'Question bank', ic: 'bank' },
    { id: 'clusters',   label: 'Clusters',      ic: 'cluster' },
    { id: 'categories', label: 'Categories',    ic: 'tag' },
    { id: 'students',   label: 'Students',      ic: 'users' },
    { id: 'results',    label: 'Results',       ic: 'chart' },
  ];
  const studentNav = [
    { id: 'home',        label: 'Dashboard',     ic: 'dashboard' },
    { id: 'past',        label: 'Past attempts', ic: 'book' },
    { id: 'leaderboard', label: 'Leaderboard',   ic: 'trophy' },
    { id: 'certificate', label: 'Certificates',  ic: 'award' },
  ];
  const nav = role === 'admin' ? adminNav : studentNav;

  const active = route.name === 'exam-edit' ? 'exams'
    : route.name === 'question-edit' ? 'bank'
    : route.name === 'exam-intro' ? 'home'
    : route.name === 'exam' ? 'home'
    : route.name === 'exam-results' ? 'past'
    : route.name === 'review' ? 'past'
    : route.name;

  const initials = user?.avatar || (user?.name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'U');

  return (
    <aside className="sidebar">
      <div className="sb-brand">
        <div className="sb-logo">E</div>
        <div>
          <div className="sb-name">Exam Portal</div>
          <div className="sb-sub">{role === 'admin' ? 'Admin console' : 'Student'}</div>
        </div>
      </div>

      <div className="sb-section">{role === 'admin' ? 'Manage' : 'Study'}</div>
      <div className="sb-nav">
        {nav.map((n) => (
          <div key={n.id} className="sb-link" data-active={active === n.id} onClick={() => goto(n.id)}>
            {I[n.ic]?.({ size: 16 })}
            <span>{n.label}</span>
          </div>
        ))}
      </div>

      {role === 'admin' && (
        <>
          <div className="sb-section">Workspace</div>
          <div className="sb-nav">
            <div className="sb-link">{I.shield?.({ size: 16 })}<span>Settings</span></div>
          </div>
        </>
      )}

      <div className="sb-foot">
        <div className="avatar">{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="strong" style={{ fontSize: 13 }}>{user?.name}</div>
          <div className="cap" style={{ fontSize: 11, marginTop: 1 }}>
            {role === 'admin' ? 'Administrator' : `Student${user?.batch ? ' · ' + user.batch : ''}`}
          </div>
        </div>
        <button className="btn icon ghost" onClick={onSignOut} title="Sign out">
          {I.logout?.({ size: 14 })}
        </button>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Topbar
// ─────────────────────────────────────────────────────────────────────────────
function Topbar({ role, route, goto, theme, setTheme, user }) {
  const THEME_CYCLE = ['light', 'dark', 'system'];
  const nextTheme = () => {
    const idx = THEME_CYCLE.indexOf(theme);
    setTheme(THEME_CYCLE[(idx + 1) % THEME_CYCLE.length]);
  };
  const isDark = resolveIsDark(theme);
  const themeIcon = theme === 'system'
    ? I.sparkle?.({ size: 14 })
    : isDark ? I.sun?.({ size: 14 }) : I.moon?.({ size: 14 });
  const themeTitle = `Theme: ${theme} (click to cycle)`;
  const titles = {
    home:           role === 'admin' ? 'Dashboard' : 'My exams',
    exams:          'Exams',
    'exam-edit':    'Edit exam',
    bank:           'Question bank',
    'question-edit':'Edit question',
    clusters:       'Clusters',
    categories:     'Categories',
    students:       'Students',
    results:        role === 'admin' ? 'Results' : 'Result',
    'exam-intro':   'Exam intro',
    'exam-results': 'Results',
    review:         'Answer review',
    past:           'Past attempts',
    leaderboard:    'Leaderboard',
    certificate:    'Certificate',
  };

  const initials = user?.avatar || 'U';

  return (
    <div className="topbar">
      <h1>{titles[route.name] || ''}</h1>
      <span className="crumb">/ {role}</span>
      <div className="right">
        <SearchBar
          placeholder={role === 'admin' ? 'Jump to exam, question, student…' : 'Search exams…'}
          kbd="⌘K"
        />
        <button className="btn icon ghost" onClick={nextTheme} title={themeTitle}>
          {themeIcon}
        </button>
        <button className="btn icon ghost" style={{ position: 'relative' }}>
          {I.bell?.({ size: 14 })}
          <span style={{ position: 'absolute', top: 5, right: 5, width: 6, height: 6, borderRadius: '50%', background: '#f87171' }}/>
        </button>
        <div className="avatar sm">{initials}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page Router
// ─────────────────────────────────────────────────────────────────────────────
function PageRouter({ role, route, goto }) {
  if (role === 'admin') {
    switch (route.name) {
      case 'home':           return <AdminDashboard goto={goto} />;
      case 'exams':          return <AdminExams goto={goto} />;
      case 'exam-edit':      return <AdminExamEdit params={route.params} goto={goto} />;
      case 'bank':           return <AdminQuestionBank goto={goto} />;
      case 'question-edit':  return <AdminQuestionEdit params={route.params} goto={goto} />;
      case 'clusters':       return <AdminClusters />;
      case 'categories':     return <AdminCategories />;
      case 'students':       return <AdminStudents />;
      case 'results':        return <AdminResults />;
      default:               return <AdminDashboard goto={goto} />;
    }
  }
  // Student
  switch (route.name) {
    case 'home':         return <StudentDashboard goto={goto} />;
    case 'exam-intro':   return <StudentExamIntro params={route.params} goto={goto} />;
    case 'exam-results': return <StudentExamResults params={route.params} goto={goto} />;
    case 'review':       return <StudentReview params={route.params} goto={goto} />;
    case 'past':         return <StudentPastAttempts goto={goto} />;
    case 'leaderboard':  return <StudentLeaderboard />;
    case 'certificate':  return <StudentCertificate goto={goto} />;
    default:             return <StudentDashboard goto={goto} />;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Tweaks panel (accent + density only)
// ─────────────────────────────────────────────────────────────────────────────
function AppTweaks({ t, setTweak }) {
  return (
    <TweaksPanel title="Tweaks">
      <TweakSection label="Theme" />
      <TweakRadio label="Mode" value={t.theme}
                  options={[
                    { value: 'light',  label: 'Light'  },
                    { value: 'dark',   label: 'Dark'   },
                    { value: 'system', label: 'System' },
                  ]}
                  onChange={(v) => setTweak('theme', v)} />
      <TweakColor label="Accent" value={t.accent} options={ACCENT_OPTIONS} onChange={(v) => setTweak('accent', v)} />
      <TweakSection label="Layout" />
      <TweakRadio label="Density" value={t.density}
                  options={['compact', 'regular', 'comfy']}
                  onChange={(v) => setTweak('density', v)} />
    </TweaksPanel>
  );
}
