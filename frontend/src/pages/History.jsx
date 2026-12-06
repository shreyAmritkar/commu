import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Api } from '../lib/api';
import { fmtDate } from '../lib/constants';
import { useLoad } from '../lib/useLoad';
import { ConfirmButton, Doodle, ErrorBox, PageError, Pager, Spinner } from '../components/ui';

const PAGE_SIZE = 8;
const STATE_TEXT = { ACTIVE: 'In progress', FINISHED: 'Awaiting feedback', COMPLETED: 'Completed' };
const FILTERS = [['', 'All'], ['ACTIVE', 'In progress'], ['FINISHED', 'Awaiting feedback'], ['COMPLETED', 'Completed']];

export default function History() {
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState('');
  const { loading, data, error, reload } = useLoad(() => Api.history(page, PAGE_SIZE, status), [page, status]);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  async function remove(id) {
    setActionError(null);
    setDeletingId(id);
    try {
      await Api.deleteSession(id);
      // deleting the last row on a page: step back a page instead of showing an empty one
      if (data.items.length === 1 && page > 0) setPage(page - 1); else reload();
    } catch (e) {
      setActionError(e);
    } finally {
      setDeletingId(null);
    }
  }

  const changeFilter = (value) => { setStatus(value); setPage(0); };

  if (error) return <PageError error={error} onRetry={reload} />;

  if (!loading && data.totalElements === 0 && !status) {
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
      <p className="muted">{data ? `${data.totalElements} session${data.totalElements === 1 ? '' : 's'}` : ' '}</p>

      <div className="chip-row" role="group" aria-label="Filter by status">
        {FILTERS.map(([value, label]) => (
          <button key={value || 'all'} type="button" className="chip-btn" aria-pressed={status === value} onClick={() => changeFilter(value)}>{label}</button>
        ))}
      </div>

      {actionError && <ErrorBox error={actionError} />}

      {loading ? <Spinner label="Loading your sessions…" /> : (
        <>
          {data.items.length === 0 && <p className="notice">No sessions match this filter.</p>}
          <div className="history-list">
            {data.items.map((s) => (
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
                <div className="btn-row">
                  <Link className={`btn${s.status === 'ACTIVE' ? ' primary' : ''}`} to={s.status === 'ACTIVE' ? `/chat/${s.id}` : `/results/${s.id}`}>
                    {s.status === 'ACTIVE' ? 'Continue' : s.status === 'FINISHED' ? 'Get feedback' : 'View results'}
                  </Link>
                  <ConfirmButton busy={deletingId === s.id} onConfirm={() => remove(s.id)} />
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