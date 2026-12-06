import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../lib/api';
import { MOODS, TRAITS, cap, moodClass } from '../lib/constants';

export function friendlyMessage(err) {
  if (err instanceof Error && !(err instanceof ApiError)) {
    console.error(err);
    return 'Something went wrong while showing this page. Please try again.';
  }
  return (err && err.message) || 'Something went wrong. Please try again.';
}

export const Spinner = ({ label }) => (
  <div className="loading" role="status"><span className="spinner" aria-hidden="true" /><span>{label}</span></div>
);

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="error" role="alert">
      <strong>{friendlyMessage(error)}</strong>
      {onRetry && <div><button type="button" className="btn small" onClick={onRetry}>Try again</button></div>}
    </div>
  );
}

export function PageError({ error, onRetry }) {
  return (
    <div className="empty">
      <Doodle kind="cloud" />
      <h2>We couldn’t load this page</h2>
      <p>{friendlyMessage(error)}</p>
      <div className="btn-row center">
        {onRetry && <button type="button" className="btn primary" onClick={onRetry}>Try again</button>}
        <Link className="btn" to="/">Back to scenarios</Link>
      </div>
    </div>
  );
}

export function MoodRail({ mood }) {
  const idx = MOODS.indexOf(mood);
  return (
    <div className="rail" role="img" aria-label={'Character mood: ' + cap(mood)}>
      {MOODS.map((m, i) => (
        <span key={m} className={`seg ${moodClass(m)}${i <= idx ? ' on' : ''}${i === idx ? ' cur' : ''}`} />
      ))}
    </div>
  );
}

export const MoodLabel = ({ mood }) => (
  <span className={`mood-label ${moodClass(mood)}`}><span className="dot" />{cap(mood)}</span>
);

export function TraitBars({ traits }) {
  return (
    <div>
      {TRAITS.map((t) => (
        <div className="trait" key={t}>
          <span>{t === 'humor' ? 'Humour' : t[0].toUpperCase() + t.slice(1)}</span>
          <Bar value={(traits?.[t] || 0) * 10} />
        </div>
      ))}
    </div>
  );
}

export const Bar = ({ value, tone }) => (
  <div className={`bar${tone ? ' ' + tone : ''}`}><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
);

// Hand-drawn underline that sits under a word.
export function Scribble({ children, color = 'var(--red)' }) {
  return (
    <span className="scribble">
      {children}
      <svg viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true">
        <path d="M3 10 C 45 3, 80 14, 120 8 S 190 3, 230 9 S 280 12, 297 5" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M20 13 C 70 9, 140 14, 210 11" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" opacity=".55" />
      </svg>
    </span>
  );
}

// Loose pen circle drawn around its contents (used for the score).
export function Circled({ children }) {
  return (
    <span className="circled">
      {children}
      <svg viewBox="0 0 220 130" preserveAspectRatio="none" aria-hidden="true">
        <path d="M120 12 C 50 6, 10 40, 14 70 C 18 108, 90 122, 150 114 C 200 106, 214 70, 200 44 C 186 18, 140 8, 92 14"
          fill="none" stroke="var(--red)" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Doodle({ kind }) {
  if (kind === 'cloud') {
    return (
      <svg className="doodle" viewBox="0 0 120 70" aria-hidden="true">
        <path d="M25 55 C 6 55, 6 32, 24 32 C 24 14, 50 10, 58 24 C 66 8, 96 12, 94 32 C 112 32, 114 55, 96 55 Z"
          fill="var(--card)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M45 40 l4 4 M49 40 l-4 4 M71 40 l4 4 M75 40 l-4 4 M52 50 C 58 46, 64 46, 70 50" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  // speech bubbles
  return (
    <svg className="doodle" viewBox="0 0 120 80" aria-hidden="true">
      <path d="M8 12 C 8 6, 12 4, 18 4 L 62 5 C 68 5, 71 8, 71 14 L 70 34 C 70 40, 66 42, 60 42 L 30 42 L 16 54 L 19 42 C 12 42, 8 40, 8 34 Z"
        fill="var(--highlight)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M52 34 L 104 33 C 110 33, 113 36, 113 42 L 112 60 C 112 66, 109 68, 103 68 L 98 68 L 102 78 L 88 68 L 60 68 C 54 68, 51 65, 51 60 Z"
        fill="var(--blue-soft)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M20 18 H 58 M20 28 H 46 M64 46 H 100 M64 56 H 90" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export const Disclaimer = ({ text }) => <div className="notice">{text}</div>;

export function Pager({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="btn small" disabled={page === 0} onClick={() => onChange(page - 1)}>‹ Previous</button>
      <span className="muted">Page {page + 1} of {totalPages}</span>
      <button type="button" className="btn small" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>Next ›</button>
    </nav>
  );
}

// "Delete?" → "Yes, delete" / "Cancel", inline instead of a browser confirm() box.
export function ConfirmButton({ label = 'Delete', confirmLabel = 'Yes, delete', busy, onConfirm }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className="btn small danger-outline" onClick={() => setAsking(true)}>{label}</button>;
  return (
    <span className="confirm-inline">
      <span className="small">Sure?</span>
      <button type="button" className="btn small danger" disabled={busy} onClick={onConfirm}>{busy ? 'Deleting…' : confirmLabel}</button>
      <button type="button" className="btn small" disabled={busy} onClick={() => setAsking(false)}>Cancel</button>
    </span>
  );
}