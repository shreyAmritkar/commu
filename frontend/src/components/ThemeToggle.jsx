import { useEffect, useState } from 'react';
import { effectiveTheme, savedTheme, setTheme } from '../lib/theme';

const Moon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M20.5 14.2A8.6 8.6 0 0 1 9.7 3.6c-4 1.2-6.6 4.9-6.3 9 .3 4.6 4.2 8.2 8.8 8.1 3.8-.1 7.1-2.7 8.3-6.5" />
  </svg>
);
const Sun = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M12 7.6c2.6-.1 4.5 2 4.4 4.5-.1 2.4-2.1 4.3-4.5 4.2-2.5 0-4.3-2-4.2-4.4.1-2.3 2-4.2 4.3-4.3Z" />
    <path d="M12 2.5v2.2M12 19.4v2.1M2.6 12h2.2M19.3 12.1h2.1M5.3 5.4l1.5 1.5M17.3 17.2l1.4 1.5M5.4 18.6l1.5-1.4M17.2 6.9l1.5-1.5" />
  </svg>
);

export default function ThemeToggle() {
  const [theme, setLocal] = useState(effectiveTheme);

  // Follow system changes until the user has picked a theme themselves.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = () => { if (!savedTheme()) setLocal(mq.matches ? 'dark' : 'light'); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" className="theme-toggle" aria-label={`Switch to ${next === 'dark' ? 'chalkboard' : 'paper'} theme`}
      onClick={() => { setTheme(next); setLocal(next); }}>
      {theme === 'dark' ? <Sun /> : <Moon />}
      <span className="label">{theme === 'dark' ? 'Paper' : 'Chalk'}</span>
    </button>
  );
}
