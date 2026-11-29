import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Api } from '../lib/api';
import { DIMS, DISCLAIMER, OUTCOME, WAIT_LIMIT_MS, cap, cleanInspired, isPending, sleep } from '../lib/constants';
import { Bar, Circled, Disclaimer, ErrorBox } from '../components/ui';
import ProgressCard from '../components/ProgressCard';

function waitingCopy(ev) {
  if (ev.status === 'PENDING' && ev.errorMessage) {
    return ['Taking a little longer than usual', 'The first attempt did not finish, so we are trying again automatically. You do not need to do anything.'];
  }
  if (ev.status === 'PENDING') {
    return ['Your feedback is in the queue', 'Other conversations are being analysed first. This page updates by itself, and you can leave and come back.'];
  }
  return ['Your feedback is being prepared', 'We are analysing your conversation. This usually takes about a minute. You can leave this page and come back; it keeps working.'];
}

export default function Results({ id }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState({ kind: 'loading', title: 'Processing your feedback…', detail: '', seconds: 0 });
  const [ready, setReady] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const again = () => setAttempt((n) => n + 1);

  useEffect(() => {
    let cancelled = false;
    setReady(null);
    setPhase({ kind: 'loading', title: 'Processing your feedback…', detail: '', seconds: 0 });
    (async () => {
      try {
        let data;
        try { data = await Api.results(id); }
        catch (e) { if (e.code !== 'RESULTS_NOT_READY') throw e; data = await Api.complete(id); }

        const started = Date.now();
        while (isPending(data.evaluation.status) && Date.now() - started < WAIT_LIMIT_MS) {
          if (cancelled) return;
          const [title, detail] = waitingCopy(data.evaluation);
          setPhase({ kind: 'loading', title, detail, seconds: Math.round((Date.now() - started) / 1000) });
          await sleep(3000);
          if (cancelled) return;
          data = await Api.results(id);
        }
        if (cancelled) return;
        const ev = data.evaluation;
        if (isPending(ev.status)) { setPhase({ kind: 'timeout' }); return; }
        if (ev.status === 'FAILED') { setPhase({ kind: 'failed', message: ev.errorMessage }); return; }
        const styles = await Api.styles();
        if (cancelled) return;
        setReady({ data, styles });
        setPhase({ kind: 'ready' });
      } catch (e) {
        if (cancelled) return;
        if (e.code === 'NOT_ENOUGH_TURNS') { navigate(`/chat/${id}`, { replace: true }); return; }
        setPhase({ kind: 'error', error: e });
      }
    })();
    return () => { cancelled = true; };
  }, [id, attempt, navigate]);

  const back = <Link className="back" to="/history">‹ History</Link>;

  if (phase.kind === 'loading') return <ProgressCard title={phase.title} detail={phase.detail} seconds={phase.seconds} />;
  if (phase.kind === 'error') {
    return <div><Link className="back" to={`/chat/${id}`}>‹ Back to the conversation</Link><ErrorBox error={phase.error} onRetry={again} /></div>;
  }
  if (phase.kind === 'timeout') {
    return (
      <div>{back}
        <div className="notice">Your feedback is still being prepared.</div>
        <div className="spaced"><button type="button" className="btn primary" onClick={again}>Check again</button></div>
      </div>
    );
  }
  if (phase.kind === 'failed') return <FailedEvaluation id={id} message={phase.message} back={back} onRetried={again} />;
  return <ResultsView data={ready.data} styles={ready.styles} back={back} />;
}

function FailedEvaluation({ id, message, back, onRetried }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  return (
    <div>{back}
      <h1>We could not prepare your feedback</h1>
      <ErrorBox error={{ message: message || 'The AI could not finish the analysis.' }} />
      {err && <ErrorBox error={err} />}
      <button type="button" className="btn primary" disabled={busy}
        onClick={async () => {
          setBusy(true);
          try { await Api.complete(id); onRetried(); } catch (e) { setErr(e); setBusy(false); }
        }}>
        Try again
      </button>
    </div>
  );
}

const List = ({ title, items, mark }) => (
  <section className="card">
    <h3>{title}</h3>
    <ul className={`marked ${mark}`}>{items.map((i) => <li key={i}>{i}</li>)}</ul>
  </section>
);

function ResultsView({ data, styles, back }) {
  const navigate = useNavigate();
  const ev = data.evaluation;
  const d = ev.details;
  const sess = data.session;
  const [styleId, setStyleId] = useState(sess.style.id);
  const [alts, setAlts] = useState(data.alternativeReplies);
  const [busyTurn, setBusyTurn] = useState(null);
  const [err, setErr] = useState(null);
  const userTurns = sess.turns.filter((x) => x.speaker === 'USER');

  async function onTurn(turn, existing) {
    if (existing && existing.status !== 'FAILED') { navigate(`/compare/${sess.id}/${existing.id}`); return; }
    setErr(null);
    setBusyTurn(turn.id);
    try {
      const alt = await Api.createAlternative(sess.id, turn.id, styleId);   // returns right away; the work runs in the background
      setAlts((list) => list.filter((a) => a.id !== alt.id).concat(alt));
      navigate(`/compare/${sess.id}/${alt.id}`);
    } catch (e) {
      setErr(e);
      setBusyTurn(null);
    }
  }

  return (
    <div>
      {back}
      <h1>{sess.scenario.title}</h1>

      <section className="card score-card">
        <div className="score-head">
          <div className="score"><Circled>{ev.overallScore}<small>/10</small></Circled></div>
          <div>
            <span className="chip">{OUTCOME[ev.outcome] || cap(ev.outcome)}</span>
            <p className="summary">{ev.summary}</p>
          </div>
        </div>
      </section>

      <div className="two-col spaced">
        <section className="card">
          <h2>How you did</h2>
          {DIMS.map(([k, label]) => {
            const dim = d.dimensions[k];
            return (
              <div className="dim" key={k}>
                <div className="row"><span>{label}</span><span>{dim.score}/10</span></div>
                <Bar value={dim.score * 10} />
                <p>{dim.comment}</p>
              </div>
            );
          })}
        </section>
        <div className="stack">
          <List title="Strengths" items={d.strengths} mark="plus" />
          <List title="Where to improve" items={d.improvements} mark="arrow" />
          <List title="Try next time" items={d.suggestions} mark="star" />
        </div>
      </div>

      <section className="card spaced">
        <h2>Compare your replies with a different style</h2>
        <p className="muted">Pick a style, then choose one of your messages. The alternative is written in the background, so you can leave the page and come back.</p>
        <div className="toolbar">
          <label htmlFor="style-select">Style:</label>
          <select id="style-select" value={styleId} disabled={busyTurn != null} onChange={(e) => setStyleId(Number(e.target.value))}>
            {styles.map((s) => <option key={s.id} value={s.id}>{s.name} ({cleanInspired(s.inspiredBy)})</option>)}
          </select>
        </div>
        {err && <ErrorBox error={err} />}
        {userTurns.map((turn) => {
          const existing = alts.find((a) => a.turnId === turn.id && a.styleId === styleId);
          const label = busyTurn === turn.id ? 'Starting…'
            : !existing ? 'Generate alternative'
              : existing.status === 'DONE' ? 'View comparison'
                : existing.status === 'FAILED' ? 'Try again' : 'View progress';
          const primary = !existing || existing.status === 'FAILED';
          return (
            <div className="turn-row" key={turn.id}>
              <blockquote>{turn.message}</blockquote>
              <div className="actions">
                <button type="button" className={`btn small${primary ? ' primary' : ''}`} disabled={busyTurn != null}
                  onClick={() => onTurn(turn, existing)}>
                  {label}
                </button>
              </div>
            </div>
          );
        })}
        <div className="spaced"><Disclaimer text={DISCLAIMER} /></div>
      </section>

      <section className="card spaced">
        <h2>Full transcript</h2>
        <div className="transcript">
          {sess.turns.map((x) => (
            <p key={x.id ?? x.seq}><strong>{x.speaker === 'USER' ? 'You' : sess.character.name}:</strong> {x.message}</p>
          ))}
        </div>
      </section>

      <div className="spaced"><Link className="btn primary" to="/">Practise another scenario</Link></div>
    </div>
  );
}
