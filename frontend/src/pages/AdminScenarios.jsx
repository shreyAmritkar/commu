import { useEffect, useState } from 'react';
import { Api } from '../lib/api';
import { CATEGORY, cap } from '../lib/constants';
import { useLoad } from '../lib/useLoad';
import { ConfirmButton, ErrorBox, PageError, Pager, Spinner } from '../components/ui';

const PAGE_SIZE = 10;
const EMPTY = {
  title: '', description: '', category: 'WORKPLACE', difficulty: 'MEDIUM', maxTurns: 6,
  userRole: '', aiRole: '', emotionalContext: '', objective: '', successCriteria: '', characterId: '',
};

const toForm = (s) => ({
  title: s.title, description: s.description, category: s.category, difficulty: s.difficulty, maxTurns: s.maxTurns,
  userRole: s.userRole, aiRole: s.aiRole, emotionalContext: s.emotionalContext, objective: s.objective,
  successCriteria: s.successCriteria.join('\n'), characterId: s.character ? String(s.character.id) : '',
});

const toBody = (f) => ({
  ...f,
  maxTurns: Number(f.maxTurns),
  characterId: f.characterId ? Number(f.characterId) : null,
  successCriteria: f.successCriteria.split('\n').map((x) => x.trim()).filter(Boolean),
});

function ScenarioForm({ initial, characters, onCancel, onSaved }) {
  const [form, setForm] = useState(initial ? toForm(initial) : EMPTY);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const saved = initial ? await Api.updateScenario(initial.id, toBody(form)) : await Api.createScenario(toBody(form));
      onSaved(saved, !initial);
    } catch (ex) { setErr(ex); setBusy(false); }
  }

  const field = (id, label, input) => (<div className="field"><label htmlFor={id}>{label}</label>{input}</div>);

  return (
    <form className="card form taped" onSubmit={onSubmit}>
      <h2>{initial ? `Edit “${initial.title}”` : 'New scenario'}</h2>
      <div className="form-grid">
        {field('sc-title', 'Title', <input id="sc-title" required maxLength={200} value={form.title} onChange={set('title')} />)}
        {field('sc-char', 'Character', (
          <select id="sc-char" required value={form.characterId} onChange={set('characterId')}>
            <option value="">Choose…</option>
            {characters.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.roleTitle}</option>)}
          </select>
        ))}
        {field('sc-cat', 'Category', (
          <select id="sc-cat" value={form.category} onChange={set('category')}>
            {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        ))}
        <div className="form-grid two">
          {field('sc-diff', 'Difficulty', (
            <select id="sc-diff" value={form.difficulty} onChange={set('difficulty')}>
              {['EASY', 'MEDIUM', 'HARD'].map((d) => <option key={d} value={d}>{cap(d)}</option>)}
            </select>
          ))}
          {field('sc-turns', 'Turns', <input id="sc-turns" type="number" min={2} max={15} required value={form.maxTurns} onChange={set('maxTurns')} />)}
        </div>
        {field('sc-you', 'The user plays', <input id="sc-you" required maxLength={200} value={form.userRole} onChange={set('userRole')} />)}
        {field('sc-they', 'The character is', <input id="sc-they" required maxLength={200} value={form.aiRole} onChange={set('aiRole')} />)}
      </div>
      {field('sc-desc', 'Description', <textarea id="sc-desc" rows={2} required maxLength={2000} value={form.description} onChange={set('description')} />)}
      {field('sc-mood', 'Emotional context', <textarea id="sc-mood" rows={2} required maxLength={2000} value={form.emotionalContext} onChange={set('emotionalContext')} />)}
      {field('sc-goal', 'Objective', <textarea id="sc-goal" rows={2} required maxLength={2000} value={form.objective} onChange={set('objective')} />)}
      {field('sc-crit', 'Success criteria (one per line, up to 8)', <textarea id="sc-crit" rows={4} required value={form.successCriteria} onChange={set('successCriteria')} />)}
      {err && <ErrorBox error={err} />}
      <div className="btn-row">
        <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Create scenario'}</button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

export default function AdminScenarios() {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);      // null = closed, 'new', or a scenario
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [flash, setFlash] = useState(null);
  const { loading, data, error, reload } = useLoad(() => Api.adminScenarios(page, PAGE_SIZE, query), [page, query]);
  const chars = useLoad(() => Api.adminCharacters(), []);

  // search as you type, but only after a short pause
  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  async function remove(s) {
    setActionError(null); setFlash(null); setDeletingId(s.id);
    try {
      await Api.deleteScenario(s.id);
      setFlash(`Deleted “${s.title}”.`);
      if (data.items.length === 1 && page > 0) setPage(page - 1); else reload();
    } catch (e) { setActionError(e); } finally { setDeletingId(null); }
  }

  function onSaved(saved, created) {
    setEditing(null);
    setFlash(created ? `Created “${saved.title}”.` : `Saved “${saved.title}”.`);
    reload();
  }

  if (error) return <PageError error={error} onRetry={reload} />;
  if (chars.error) return <PageError error={chars.error} onRetry={chars.reload} />;

  return (
    <div>
      <h1>Manage scenarios</h1>
      <p className="muted">Admins only. New scenarios show up in the library straight away.</p>

      {editing && !chars.loading ? (
        <ScenarioForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? null : editing}
          characters={chars.data} onCancel={() => setEditing(null)} onSaved={onSaved} />
      ) : (
        <div className="toolbar">
          <button type="button" className="btn primary" onClick={() => { setFlash(null); setEditing('new'); }}>+ New scenario</button>
          <input type="search" placeholder="Search by title…" aria-label="Search scenarios" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      )}

      {flash && <div className="notice spaced-sm" role="status">{flash}</div>}
      {actionError && <ErrorBox error={actionError} />}

      {loading ? <Spinner label="Loading scenarios…" /> : (
        <>
          {data.items.length === 0 && <p className="notice">{query ? 'No scenarios match that search.' : 'No scenarios yet.'}</p>}
          <div className="history-list spaced">
            {data.items.map((s) => (
              <div className={`card history-row diff-${s.difficulty}`} key={s.id}>
                <div>
                  <h3>{s.title}</h3>
                  <div className="small muted">{s.character ? `with ${s.character.name}` : 'No character'} · {s.maxTurns} turns · /{s.slug}</div>
                  <div className="chip-row tight">
                    <span className="chip">{CATEGORY[s.category] || s.category}</span>
                    <span className="chip diff">{cap(s.difficulty)}</span>
                  </div>
                </div>
                <div className="btn-row">
                  <button type="button" className="btn small" onClick={() => { setFlash(null); setEditing(s); window.scrollTo(0, 0); }}>Edit</button>
                  <ConfirmButton busy={deletingId === s.id} onConfirm={() => remove(s)} />
                </div>
              </div>
            ))}
          </div>
          <Pager page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}