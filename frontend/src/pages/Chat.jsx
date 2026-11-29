import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Api } from '../lib/api';
import { RESUME_LIMIT_MS, moodClass, sleep, tabStore } from '../lib/constants';
import { ErrorBox, MoodLabel, MoodRail, PageError, Spinner } from '../components/ui';

const LOST_MESSAGE = 'Your last message did not go through. It is back in the box so you can send it again.';

export default function Chat({ id }) {
  const navigate = useNavigate();
  const draftKey = `engish.draft.${id}`;
  const flightKey = `engish.inflight.${id}`;

  const [session, setSession] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingText, setPendingText] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [waiting, setWaiting] = useState(null);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState(null);

  const alive = useRef(true);
  const waitingRef = useRef(null);       // the flight we are currently polling for
  const inputRef = useRef(null);
  const msgsRef = useRef(null);

  const setWaitingFor = (flight) => { waitingRef.current = flight; setWaiting(flight); };

  // The reply was saved: show it and unlock the composer.
  function finishWaiting(fresh) {
    tabStore.del(flightKey);
    if (!alive.current) return;
    if (fresh) setSession(fresh);
    setWaitingFor(null); setPendingText(null); setSending(false); setError(null);
  }

  // The message never made it: put the text back in the box so nothing typed is lost.
  async function giveUp(flight, message) {
    if (waitingRef.current !== flight) return;
    setWaitingFor(null);
    try {                                              // one last look, in case it was saved just now
      const fresh = await Api.getSession(id);
      if (fresh.userTurnCount > flight.count) { finishWaiting(fresh); return; }
    } catch { /* fall through and restore the text */ }
    tabStore.del(flightKey);
    if (!alive.current) return;
    setText(flight.text);
    tabStore.set(draftKey, flight.text);
    setPendingText(null); setSending(false); setNotice(message);
  }

  // After a refresh (or a dropped connection) the request may still be running on the server: poll until it is saved.
  async function waitForSave(flight) {
    setWaitingFor(flight); setPendingText(flight.text); setSending(true); setError(null);
    while (waitingRef.current === flight && alive.current && Date.now() - flight.at < RESUME_LIMIT_MS) {
      await sleep(3000);
      if (waitingRef.current !== flight || !alive.current) return;
      try {
        const fresh = await Api.getSession(id);
        if (fresh.userTurnCount > flight.count) { finishWaiting(fresh); return; }
      } catch (e) {
        if (e.code === 'UNAUTHORIZED') return;           // the auth provider sends the user to login
      }
    }
    if (waitingRef.current === flight && alive.current) giveUp(flight, LOST_MESSAGE);
  }

  // ---- on load: restore the draft, and pick up a message that was in flight when the page was refreshed
  useEffect(() => {
    let cancelled = false;
    alive.current = true;
    setLoadError(null);
    (async () => {
      try {
        const s = await Api.getSession(id);
        if (cancelled) return;
        let resume = null;
        if (s.status === 'ACTIVE') {
          let draft = tabStore.get(draftKey) || '';
          const raw = tabStore.get(flightKey);
          if (raw) {
            let f = null;
            try { f = JSON.parse(raw); } catch { /* ignore a bad marker */ }
            const notSavedYet = f && s.userTurnCount === f.count;
            if (notSavedYet && Date.now() - f.at < RESUME_LIMIT_MS) resume = f;
            else {
              tabStore.del(flightKey);
              if (notSavedYet && !draft) { draft = f.text; setNotice(LOST_MESSAGE); }
            }
          }
          setText(draft);
        } else {
          tabStore.del(draftKey);
          tabStore.del(flightKey);
        }
        setSession(s);
        if (resume) waitForSave(resume);
      } catch (e) {
        if (!cancelled) setLoadError(e);
      }
    })();
    return () => { cancelled = true; alive.current = false; waitingRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, attempt]);

  // Keep the newest message in view and the cursor in the box.
  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight;
  }, [session, pendingText, sending]);
  useEffect(() => {
    if (!sending && session?.status === 'ACTIVE') inputRef.current?.focus();
  }, [sending, session?.status]);

  async function send() {
    const msg = text.trim();
    if (!msg || sending || !session) return;
    setSending(true); setError(null); setNotice(null); setPendingText(msg); setText('');
    tabStore.del(draftKey);
    const flight = { count: session.userTurnCount, text: msg, at: Date.now() };
    tabStore.set(flightKey, JSON.stringify(flight));   // lets a refresh pick up where we left off
    try {
      const updated = await Api.sendTurn(session.id, msg);
      tabStore.del(flightKey);
      if (!alive.current) return;
      setSession(updated); setPendingText(null); setSending(false);
    } catch (e) {
      if (!alive.current) return;
      if (e.code === 'NETWORK') { waitForSave(flight); return; }   // the server may still have processed it: check before resending
      tabStore.del(flightKey);
      setText(msg); tabStore.set(draftKey, msg);                    // keep the draft so nothing is lost
      setPendingText(null); setSending(false); setError(e);
      if (e.code === 'SESSION_NOT_ACTIVE' || e.code === 'TURN_CONFLICT') {
        try { const fresh = await Api.getSession(session.id); if (alive.current) setSession(fresh); } catch { /* keep old state */ }
      }
    }
  }

  async function getFeedback(done) {
    setCompleting(true);
    setCompleteError(null);
    try {
      if (!done) await Api.complete(session.id);
      navigate(`/results/${session.id}`);
    } catch (e) {
      if (!alive.current) return;
      setCompleteError(e);
      setCompleting(false);
    }
  }

  if (loadError) return <PageError error={loadError} onRetry={() => setAttempt((n) => n + 1)} />;
  if (!session) return <Spinner label="Loading conversation…" />;

  const active = session.status === 'ACTIVE';
  const done = session.status === 'COMPLETED';
  const charName = session.character.name;
  const turnShown = Math.min(session.userTurnCount + (active ? 1 : 0), session.maxTurns);

  return (
    <div>
      <Link className="back" to="/history">‹ History</Link>
      <div className="chat-head">
        <div>
          <h1>{charName}</h1>
          <div className="muted small">{session.character.roleTitle}</div>
        </div>
        <div className="mood-box">
          <MoodLabel mood={session.mood} />
          <MoodRail mood={session.mood} />
        </div>
      </div>
      <div className="small muted">Turn {turnShown} of {session.maxTurns}</div>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={session.maxTurns} aria-valuenow={session.userTurnCount}>
        <span style={{ width: `${(session.userTurnCount / session.maxTurns) * 100}%` }} />
      </div>

      <div className="chat-layout">
        <div>
          <div className="messages" ref={msgsRef} aria-live="polite">
            {session.turns.map((turn) => {
              const isUser = turn.speaker === 'USER';
              return (
                <div key={turn.id ?? turn.seq} className={`msg ${isUser ? 'user' : 'char ' + moodClass(turn.mood)}`}>
                  <span className="who">{isUser ? 'You' : charName}</span>
                  <div className="bubble">{turn.message}</div>
                </div>
              );
            })}
            {pendingText && (
              <div className="msg user pending"><span className="who">You</span><div className="bubble">{pendingText}</div></div>
            )}
            {sending && (
              <div className="msg char typing" role="status" aria-label={`${charName} is typing`}>
                <div className="bubble"><i /><i /><i /></div>
              </div>
            )}
          </div>

          {active ? (
            <div>
              {notice && <div className="notice spaced-sm">{notice}</div>}
              {waiting && (
                <div className="notice spaced-sm">
                  Your last message is still being answered.{' '}
                  <button type="button" className="linklike"
                    onClick={() => giveUp(waiting, 'You stopped waiting. If a reply shows up later, refresh to see it.')}>
                    Stop waiting
                  </button>
                </div>
              )}
              {error && <ErrorBox error={error} />}
              <div className="composer">
                <textarea ref={inputRef} rows={2} maxLength={1000} placeholder="Type what you would say…" aria-label="Your message"
                  value={text} disabled={sending}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (e.target.value) tabStore.set(draftKey, e.target.value); else tabStore.del(draftKey);
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
                <button type="button" className="btn primary" onClick={send} disabled={sending}>{sending ? 'Waiting…' : 'Send'}</button>
              </div>
              <div className="counter">{text.length} / 1000</div>
            </div>
          ) : (
            <div>
              <div className="banner">
                <div>
                  <strong>{done ? 'This conversation is finished.' : 'The conversation has reached its end.'}</strong>
                  <div className="small muted">{done ? 'Your feedback is saved.' : 'Get your evaluation and see alternative replies.'}</div>
                </div>
                <button type="button" className="btn primary" disabled={completing} onClick={() => getFeedback(done)}>
                  {completing ? <><span className="spinner inline" aria-hidden="true" /> Processing…</> : done ? 'View feedback' : 'Get my feedback'}
                </button>
              </div>
              {completeError && <ErrorBox error={completeError} />}
            </div>
          )}
        </div>

        <aside className="side">
          <section className="card sticky-note">
            <h3>Your goal</h3>
            <p className="small">{session.scenario.objective}</p>
            <ul className="checklist small">{session.scenario.successCriteria.map((c) => <li key={c}>{c}</li>)}</ul>
          </section>
          <section className="card">
            <h3>Scene</h3>
            <p className="small scene-note">{session.sceneState}</p>
            {active && (
              <button type="button" className="btn small" disabled={sending || session.userTurnCount < 1}
                onClick={() => navigate(`/results/${session.id}`)}>
                End now and get feedback
              </button>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
