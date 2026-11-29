import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Api } from '../lib/api';
import { CATEGORY, cap } from '../lib/constants';
import { useLoad } from '../lib/useLoad';
import { Doodle, PageError, Scribble, Spinner } from '../components/ui';

export default function Library() {
  const { loading, data: scenarios, error, reload } = useLoad(() => Api.scenarios(), []);
  const [filter, setFilter] = useState('ALL');

  if (loading) return <Spinner label="Loading scenarios…" />;
  if (error) return <PageError error={error} onRetry={reload} />;

  const categories = ['ALL', ...new Set(scenarios.map((s) => s.category))];
  const shown = scenarios.filter((s) => filter === 'ALL' || s.category === filter);

  return (
    <div>
      <section className="hero">
        <div>
          <h1>Practice the conversation <Scribble>before you have it</Scribble></h1>
          <p className="lead">
            Pick a scenario, talk to an AI character who reacts to what you actually say, then get feedback and
            see how a different style might have handled your replies.
          </p>
        </div>
        <Doodle kind="bubbles" />
      </section>

      <div className="chip-row" role="group" aria-label="Filter by category">
        {categories.map((c) => (
          <button key={c} type="button" className="chip-btn" aria-pressed={filter === c} onClick={() => setFilter(c)}>
            {c === 'ALL' ? 'All' : CATEGORY[c] || c}
          </button>
        ))}
      </div>

      <div className="grid">
        {shown.map((s) => (
          <article key={s.id} className={`card scenario-card diff-${s.difficulty}`}>
            <div className="meta">
              <span className="chip">{CATEGORY[s.category] || s.category}</span>
              <span className="chip diff">{cap(s.difficulty)}</span>
              <span className="small muted">{s.maxTurns} turns</span>
            </div>
            <h3>{s.title}</h3>
            <p>{s.description}</p>
            <p className="small muted">You talk to {s.character ? s.character.name : 'an AI character'}.</p>
            <div><Link className="btn primary" to={`/setup/${s.id}`}>Set up this practice →</Link></div>
          </article>
        ))}
      </div>
    </div>
  );
}
