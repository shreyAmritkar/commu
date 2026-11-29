import { Link } from 'react-router-dom';

// A calm "working on it" screen, re-rendered while we poll.
export default function ProgressCard({ title, detail, seconds }) {
  return (
    <div className="card progress-card taped" role="status" aria-live="polite">
      <div className="spinner big" aria-hidden="true" />
      <h2>{title}</h2>
      {detail && <p className="muted">{detail}</p>}
      {seconds > 5 && <div className="small muted">Waiting for {seconds} seconds so far</div>}
      <div className="btn-row center spaced">
        <Link className="btn" to="/history">Go to History</Link>
        <Link className="btn" to="/">Practise another scenario</Link>
      </div>
    </div>
  );
}
