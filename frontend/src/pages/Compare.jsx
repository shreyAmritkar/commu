import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Api } from '../lib/api';
import { DISCLAIMER, WAIT_LIMIT_MS, cleanInspired, isPending, moodClass, sleep } from '../lib/constants';
import { Disclaimer, ErrorBox, Spinner, TraitBars } from '../components/ui';

export default function Compare({ sessionId, altId }) {
  const [phase, setPhase] = useState({ kind: 'loading', text: 'Loading comparison…' });
  const [attempt, setAttempt] = useState(0);
  const again = () => setAttempt((n) => n + 1);

  useEffect(() => {
    let cancelled = false;
    setPhase({ kind: 'loading', text: 'Loading comparison…' });
    (async () => {
      try {
        let data = await Api.results(sessionId);
        const find = () => data.alternativeReplies.find((a) => String(a.id) === String(altId));
        let alt = find();
        const started = Date.now();
        while (alt && isPending(alt.status) && Date.now() - started < WAIT_LIMIT_MS) {
          if (cancelled) return;
          setPhase({
            kind: 'loading',
            text: alt.status === 'RUNNING'
              ? 'Writing the alternative and comparing it. You can leave this page; it keeps working.'
              : 'Waiting for a free slot…',
          });
          await sleep(3000);
          if (cancelled) return;
          data = await Api.results(sessionId);
          alt = find();
        }
        if (cancelled) return;
        if (!alt) setPhase({ kind: 'missing' });
        else if (isPending(alt.status)) setPhase({ kind: 'timeout' });
        else if (alt.status === 'FAILED') setPhase({ kind: 'failed', alt });
        else setPhase({ kind: 'ready', alt, sess: data.session });
      } catch (e) {
        if (!cancelled) setPhase({ kind: 'error', error: e });
      }
    })();
    return () => { cancelled = true; };
  }, [sessionId, altId, attempt]);

  const back = <Link className="back" to={`/results/${sessionId}`}>‹ Back to results</Link>;

  switch (phase.kind) {
    case 'loading': return <Spinner label={phase.text} />;
    case 'error': return <div>{back}<ErrorBox error={phase.error} onRetry={again} /></div>;
    case 'missing': return <div>{back}<ErrorBox error={{ message: 'That comparison could not be found.' }} /></div>;
    case 'timeout':
      return (
        <div>{back}
          <div className="notice">Still working on this one.</div>
          <div className="spaced"><button type="button" className="btn primary" onClick={again}>Check again</button></div>
        </div>
      );
    case 'failed': return <FailedAlt sessionId={sessionId} alt={phase.alt} back={back} onRetried={again} />;
    default: return <CompareView alt={phase.alt} sess={phase.sess} back={back} />;
  }
}

function FailedAlt({ sessionId, alt, back, onRetried }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  return (
    <div>{back}
      <h1>We could not write this alternative</h1>
      <ErrorBox error={{ message: alt.errorMessage || 'The AI could not finish.' }} />
      {err && <ErrorBox error={err} />}
      <button type="button" className="btn primary" disabled={busy}
        onClick={async () => {
          setBusy(true);
          try { await Api.createAlternative(sessionId, alt.turnId, alt.styleId); onRetried(); } catch (e) { setErr(e); setBusy(false); }
        }}>
        Try again
      </button>
    </div>
  );
}

function CompareView({ alt, sess, back }) {
  const turn = sess.turns.find((x) => x.id === alt.turnId);
  const before = turn ? sess.turns.filter((x) => x.seq < turn.seq && x.speaker === 'CHARACTER').pop() : null;
  const reaction = turn ? sess.turns.find((x) => x.seq === turn.seq + 1) : null;
  const style = sess.style.id === alt.styleId ? sess.style : null;
  const c = alt.comparison;

  return (
    <div>
      {back}
      <h1>Your reply vs. an alternative</h1>
      <p className="lead">{alt.styleName}, inspired by {cleanInspired(alt.inspiredBy)}</p>

      {before && (
        <div className={`context ${moodClass(before.mood)}`}>
          <div className="small muted">{sess.character.name} said:</div>
          <div>{before.message}</div>
        </div>
      )}

      <div className="compare">
        <section className="card orig"><h3>Your reply</h3><blockquote>{alt.originalMessage}</blockquote></section>
        <div className="versus" aria-hidden="true">vs</div>
        <section className="card alt"><h3>Alternative</h3><blockquote>{alt.alternativeMessage}</blockquote></section>
      </div>

      {reaction && (
        <div className={`context ${moodClass(reaction.mood)} spaced`}>
          <div className="small muted">How {sess.character.name} actually reacted to your reply:</div>
          <div>{reaction.message}</div>
        </div>
      )}

      <div className="explain">
        {[['Wording', c.wording], ['Tone', c.tone], ['Strategy', c.strategy], ['Likely effect', c.likelyEffect]].map(([title, body]) => (
          <section className="card" key={title}><h3>{title}</h3><p>{body}</p></section>
        ))}
      </div>

      <div className="takeaway"><span className="takeaway-label">Key takeaway</span>{c.keyTakeaway}</div>

      {style && <div className="card spaced"><h3>Style traits</h3><TraitBars traits={style.traits} /></div>}
      <div className="spaced"><Disclaimer text={DISCLAIMER} /></div>
    </div>
  );
}
