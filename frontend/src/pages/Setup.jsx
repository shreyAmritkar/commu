import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Api } from '../lib/api';
import { DISCLAIMER, cap } from '../lib/constants';
import { useLoad } from '../lib/useLoad';
import { Disclaimer, ErrorBox, PageError, Spinner, TraitBars } from '../components/ui';

export default function Setup({ id }) {
  const navigate = useNavigate();
  const { loading, data, error, reload } = useLoad(() => Promise.all([Api.scenario(id), Api.styles()]), [id]);
  const [selected, setSelected] = useState(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(null);

  if (loading) return <Spinner label="Loading scenario…" />;
  if (error) return <PageError error={error} onRetry={reload} />;

  const [sc, styles] = data;
  const styleId = selected ?? styles[0]?.id;
  const charName = sc.character ? sc.character.name : 'The character';

  async function start() {
    setStartError(null);
    setStarting(true);
    try {
      const session = await Api.createSession(sc.id, styleId);
      navigate(`/chat/${session.id}`);
    } catch (e) {
      setStartError(e);
      setStarting(false);
    }
  }

  return (
    <div>
      <Link className="back" to="/">‹ All scenarios</Link>
      <h1>{sc.title}</h1>
      <p className="lead">{sc.description}</p>

      <div className="two-col">
        <section className="card taped">
          <h2>The situation</h2>
          <dl className="facts">
            <dt>You</dt><dd>{sc.userRole}</dd>
            <dt>They</dt><dd>{sc.aiRole}</dd>
            <dt>Mood</dt><dd>{sc.emotionalContext}</dd>
            <dt>Length</dt><dd>{sc.maxTurns} turns, {cap(sc.difficulty)}</dd>
          </dl>
        </section>
        <section className="card taped alt-tape">
          <h2>Your goal</h2>
          <p>{sc.objective}</p>
          <h3>You succeed when you…</h3>
          <ul className="checklist">{sc.successCriteria.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>
      </div>

      <h2 className="section-title">Choose a style for alternative replies</h2>
      <p className="muted">
        After the conversation you can see how one of your replies might sound in this style. Your own replies are never rewritten during the chat.
      </p>
      <div className="style-grid">
        {styles.map((st) => (
          <button key={st.id} type="button" className="style-card" aria-pressed={st.id === styleId} onClick={() => setSelected(st.id)}>
            <h3>{st.name}</h3>
            <div className="by">Inspired by {st.inspiredBy}</div>
            <p className="small">{st.description}</p>
            <TraitBars traits={st.traits} />
          </button>
        ))}
      </div>
      <div className="gap-y"><Disclaimer text={DISCLAIMER} /></div>

      <button type="button" className="btn primary big" onClick={start} disabled={starting}>
        {starting ? 'Setting the scene…' : 'Start conversation'}
      </button>
      {starting && <Spinner label={`${charName} is getting ready. A local model can take a little while.`} />}
      {startError && <ErrorBox error={startError} />}
    </div>
  );
}
