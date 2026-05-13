import React from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Icons (single-stroke, lucide-ish)
// ─────────────────────────────────────────────────────────────────────────────
export const Icon = ({ d, size = 16, fill = 'none', stroke = 'currentColor', sw = 1.6, vb = '0 0 24 24', children, style }) => (
  <svg className="ic" width={size} height={size} viewBox={vb} fill={fill} stroke={stroke} strokeWidth={sw}
       strokeLinecap="round" strokeLinejoin="round" style={style}>
    {d ? <path d={d} /> : children}
  </svg>
);

export const I = {
  dashboard: (p) => <Icon {...p}><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></Icon>,
  exam:      (p) => <Icon {...p}><path d="M4 4h12l4 4v12a2 2 0 0 1-2 2H4z"/><path d="M16 4v4h4"/><path d="M8 13h8M8 17h5"/></Icon>,
  bank:      (p) => <Icon {...p}><path d="M3 6h18M5 6v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6"/><path d="M9 10h6M9 14h6"/></Icon>,
  cluster:   (p) => <Icon {...p}><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8 8l8 8M16 8l-8 8"/></Icon>,
  tag:       (p) => <Icon {...p}><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V5a2 2 0 0 1 2-2h8l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1"/></Icon>,
  chart:     (p) => <Icon {...p}><path d="M3 3v18h18"/><path d="M7 14l4-4 4 3 5-7"/></Icon>,
  users:     (p) => <Icon {...p}><circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0 1 14 0"/><circle cx="17" cy="6" r="2.5"/><path d="M22 18a4.5 4.5 0 0 0-6-4.2"/></Icon>,
  bell:      (p) => <Icon {...p}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21a2 2 0 0 0 4 0"/></Icon>,
  search:    (p) => <Icon {...p}><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></Icon>,
  plus:      (p) => <Icon {...p}><path d="M12 5v14M5 12h14"/></Icon>,
  filter:    (p) => <Icon {...p}><path d="M3 5h18M6 12h12M10 19h4"/></Icon>,
  download:  (p) => <Icon {...p}><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></Icon>,
  upload:    (p) => <Icon {...p}><path d="M12 21V9m0 0l-4 4m4-4l4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></Icon>,
  edit:      (p) => <Icon {...p}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></Icon>,
  trash:     (p) => <Icon {...p}><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></Icon>,
  more:      (p) => <Icon {...p}><circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/></Icon>,
  check:     (p) => <Icon {...p}><path d="M5 12l5 5L20 7"/></Icon>,
  x:         (p) => <Icon {...p}><path d="M6 6l12 12M18 6l-6 6-6 6"/></Icon>,
  chevron:   (p) => <Icon {...p}><path d="M9 18l6-6-6-6"/></Icon>,
  chevDown:  (p) => <Icon {...p}><path d="M6 9l6 6 6-6"/></Icon>,
  arrowLeft: (p) => <Icon {...p}><path d="M19 12H5M12 5l-7 7 7 7"/></Icon>,
  arrowRight:(p) => <Icon {...p}><path d="M5 12h14M12 5l7 7-7 7"/></Icon>,
  flag:      (p) => <Icon {...p}><path d="M4 21V4M4 4h12l-2 4 2 4H4"/></Icon>,
  clock:     (p) => <Icon {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></Icon>,
  award:     (p) => <Icon {...p}><circle cx="12" cy="9" r="6"/><path d="M8.5 14.5L7 22l5-3 5 3-1.5-7.5"/></Icon>,
  zap:       (p) => <Icon {...p}><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></Icon>,
  image:     (p) => <Icon {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></Icon>,
  code:      (p) => <Icon {...p}><path d="m9 18-6-6 6-6m6 0 6 6-6 6"/></Icon>,
  shield:    (p) => <Icon {...p}><path d="M12 2 4 5v7c0 5 3 8 8 10 5-2 8-5 8-10V5l-8-3z"/></Icon>,
  fire:      (p) => <Icon {...p}><path d="M12 2c1 5 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 3 2 4 3 4-2-3 0-7 0-10z"/></Icon>,
  book:      (p) => <Icon {...p}><path d="M3 5a2 2 0 0 1 2-2h6v18H5a2 2 0 0 1-2-2zM21 5a2 2 0 0 0-2-2h-6v18h6a2 2 0 0 0 2-2z"/></Icon>,
  sparkle:   (p) => <Icon {...p}><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></Icon>,
  globe:     (p) => <Icon {...p}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></Icon>,
  trophy:    (p) => <Icon {...p}><path d="M6 4h12v4a6 6 0 0 1-12 0z"/><path d="M6 6H3a2 2 0 0 0 0 4h3M18 6h3a2 2 0 0 1 0 4h-3M9 16h6l-1 4h-4z"/></Icon>,
  sun:       (p) => <Icon {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></Icon>,
  moon:      (p) => <Icon {...p}><path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/></Icon>,
  logout:    (p) => <Icon {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></Icon>,
  eye:       (p) => <Icon {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></Icon>,
  refresh:   (p) => <Icon {...p}><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></Icon>,
};

// ─────────────────────────────────────────────────────────────────────────────
// Small components
// ─────────────────────────────────────────────────────────────────────────────
export const Btn = ({ kind = '', size = '', icon, children, onClick, disabled, style, type = 'button' }) => (
  <button type={type} className={`btn ${kind} ${size}`} onClick={onClick} disabled={disabled} style={style}>
    {icon && (I[icon] ? I[icon]() : icon)}
    {children}
  </button>
);

export const Badge = ({ tone = '', children, dot, style }) => (
  <span className={`badge ${tone}`} style={style}>
    {dot && <span className="dot" />}
    {children}
  </span>
);

export const Chip = ({ children, onRemove, color }) => (
  <span className={`chip${onRemove ? ' x' : ''}`}>
    {color && <span style={{ width: 8, height: 8, borderRadius: '50%', background: color }}/>}
    {children}
    {onRemove && <span className="rm" onClick={onRemove}>{I.x({ size: 11 })}</span>}
  </span>
);

export const SearchBar = ({ placeholder = 'Search…', value, onChange, kbd = '⌘K', width }) => (
  <div className="search" style={width ? { width } : null}>
    {I.search()}
    <input placeholder={placeholder} value={value || ''} onChange={(e) => onChange && onChange(e.target.value)} />
    {kbd && <kbd>{kbd}</kbd>}
  </div>
);

export const Stat = ({ label, value, delta, deltaDir, spark, accent }) => (
  <div className="card stat">
    <div className="lbl">{label}</div>
    <div className="val" style={accent ? { color: accent } : null}>{value}</div>
    <div className="between">
      <div className={`delta ${deltaDir || ''}`}>
        {deltaDir === 'up' && '▲ '}
        {deltaDir === 'dn' && '▼ '}
        {delta}
      </div>
      {spark && (
        <div className="spark" style={{ width: 84 }}>
          {spark.map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
        </div>
      )}
    </div>
  </div>
);

export const Modal = ({ title, children, onClose, footer, size = '' }) => (
  <div className="scrim" onClick={onClose}>
    <div className={`modal ${size}`} onClick={(e) => e.stopPropagation()}>
      <div className="modal-hd">
        <h2>{title}</h2>
        <div className="right">
          <button className="btn icon ghost" onClick={onClose}>{I.x()}</button>
        </div>
      </div>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-ft">{footer}</div>}
    </div>
  </div>
);

export const Tabs = ({ tabs, active, onChange }) => (
  <div className="tabs">
    {tabs.map((t) => (
      <div key={t.id} className="tab" data-active={active === t.id} onClick={() => onChange(t.id)}>
        {t.label} {t.count != null && <span className="dim" style={{ marginLeft: 6 }}>{t.count}</span>}
      </div>
    ))}
  </div>
);

export const Toggle = ({ checked, onChange }) => (
  <label className="toggle">
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange && onChange(e.target.checked)} />
    <span className="track"><span className="knob"/></span>
  </label>
);

export const Bar = ({ value, max = 100, tone, thick }) => (
  <div className={`bar ${thick ? 'thick' : ''} ${tone || ''}`}>
    <span style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
  </div>
);

export const ImgPh = ({ label = 'IMAGE', w, h, style }) => (
  <div className="imgph" style={{ width: w, height: h || 160, ...(style||{}) }}>
    <div style={{ textAlign: 'center' }}>
      {I.image({ size: 22 })}
      <div style={{ marginTop: 4 }}>{label}</div>
    </div>
  </div>
);

export const LoadingSpinner = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48 }}>
    <div style={{
      width: 32, height: 32, border: '3px solid var(--bg-3)',
      borderTop: '3px solid var(--accent)',
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }}/>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

export const ErrorBanner = ({ message }) => (
  <div className="banner bad" style={{ margin: 16 }}>
    {I.x({ size: 14 })}
    <div>{message || 'An error occurred'}</div>
  </div>
);
