import { Link } from 'react-router-dom';
import { Api } from '../lib/api';
import { fmtDate } from '../lib/constants';
import { useLoad } from '../lib/useLoad';
import { Doodle, PageError, Spinner } from '../components/ui';

const STATE_TEXT = { ACTIVE: 'In progress', FINISHED: 'Awaiting feedback', COMPLETED: 'Completed' };

export default function History() {
  const { loading, data: list, error, reload } = useLoad(() => Api.history(), []);
  if (loading) return <Spinner label="Loading your sessions…" />;
  if (error) return <PageError error={error} onRetry={reload} />;

  if (!list.length) {
    return (
      <div className="empty">
        <Doodle kind="bubbles" />
        <h2>No practice sessions yet</h2>
        <p>Your conversations will show up here.</p>
        <Link className="btn primary" to="/">Choose a scenario</Link>
      </div>
    );
  }

  return (
    <div>
      <h1>Your sessions</h1>
      <p className="muted">Saved for this browser. Guest sessions are tied to this device.</p>
      <div className="history-list">
        {list.map((s) => (
          <div className={`card history-row status-${s.status}`} key={s.id}>
            <div>
              <h3>{s.scenarioTitle}</h3>
              <div className="small muted">with {s.characterName}, {fmtDate(s.createdAt)}</div>
              <div className="chip-row tight">
                <span className="chip">{STATE_TEXT[s.status] || s.status}</span>
                <span className="chip plain">{s.userTurnCount}/{s.maxTurns} turns</span>
                {s.overallScore != null && <span className="chip plain">Score {s.overallScore}/10</span>}
              </div>
            </div>
            <Link className={`btn${s.status === 'ACTIVE' ? ' primary' : ''}`} to={s.status === 'ACTIVE' ? `/chat/${s.id}` : `/results/${s.id}`}>
              {s.status === 'ACTIVE' ? 'Continue' : s.status === 'FINISHED' ? 'Get feedback' : 'View results'}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
