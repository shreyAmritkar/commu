// Paper (light) or chalkboard (dark). With no saved choice the system setting decides.
const KEY = 'engish.theme';

export function savedTheme() {
  try { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; } catch { return null; }
}

const systemDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches;

export const effectiveTheme = () => savedTheme() || (systemDark() ? 'dark' : 'light');

export function applyTheme(theme) {
  if (theme) document.documentElement.setAttribute('data-theme', theme);
  else document.documentElement.removeAttribute('data-theme');
}

export function setTheme(theme) {
  try { localStorage.setItem(KEY, theme); } catch { /* ignore: works for this page view only */ }
  applyTheme(theme);
}
