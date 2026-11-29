export const CATEGORY = { WORKPLACE: 'Workplace', CONFLICT: 'Conflict resolution', DIFFICULT: 'Difficult conversation', SOCIAL: 'Social', NEGOTIATION: 'Negotiation' };
export const OUTCOME = { ACHIEVED: 'Objective achieved', PARTIAL: 'Partly achieved', NOT_ACHIEVED: 'Objective not achieved' };
export const DIMS = [['clarity', 'Clarity'], ['tone', 'Tone'], ['empathy', 'Empathy'], ['assertiveness', 'Assertiveness'], ['strategy', 'Communication strategy'], ['effectiveness', 'Effectiveness']];
export const TRAITS = ['warmth', 'confidence', 'directness', 'humor', 'empathy', 'formality'];
export const MOODS = ['HOSTILE', 'DEFENSIVE', 'TENSE', 'NEUTRAL', 'RECEPTIVE', 'WARM'];
export const DISCLAIMER = 'This is a suggestion inspired by a communication style, written by an AI. It is not what the real actor or character would actually say.';
export const WAIT_LIMIT_MS = 10 * 60 * 1000;
export const RESUME_LIMIT_MS = 4 * 60 * 1000;   // a bit longer than the AI timeout plus queue wait

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const isPending = (s) => s === 'PENDING' || s === 'RUNNING';
export const fmtDate = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
export const moodClass = (m) => 'mood-' + String(m || '').toLowerCase();
export const cap = (s) => (s || '').toLowerCase().replace(/_/g, ' ');
export const cleanInspired = (s) => (s || '').replace(' (fictional character)', '');

// Per-tab storage for unsent drafts and "message in flight" markers. Survives a refresh, cleared when the tab closes.
export const tabStore = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

export function clearTabDrafts() {
  try {
    Object.keys(sessionStorage).filter((k) => k.startsWith('engish.draft.') || k.startsWith('engish.inflight.'))
      .forEach((k) => sessionStorage.removeItem(k));
  } catch { /* ignore */ }
}
