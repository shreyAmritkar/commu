import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ErrorBox } from '../components/ui';

function ProfileForm() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.displayName || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true); setErr(null); setSaved(false);
    try {
      updateUser(await Api.updateProfile(name));
      setSaved(true);
    } catch (ex) { setErr(ex); } finally { setBusy(false); }
  }

  return (
    <form className="card form" onSubmit={onSubmit}>
      <h2>Profile</h2>
      <label htmlFor="acc-email">Email</label>
      <input id="acc-email" type="email" value={user?.email || ''} disabled />
      <label htmlFor="acc-name">Display name</label>
      <input id="acc-name" type="text" required maxLength={80} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
      {err && <ErrorBox error={err} />}
      <div className="btn-row">
        <button type="submit" className="btn primary" disabled={busy || !name.trim() || name.trim() === user?.displayName}>{busy ? 'Saving…' : 'Save name'}</button>
        {saved && <span className="saved-note" role="status">Saved ✓</span>}
      </div>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [done, setDone] = useState(false);
  const mismatch = confirm && next !== confirm;

  async function onSubmit(e) {
    e.preventDefault();
    if (next !== confirm) return;
    setBusy(true); setErr(null); setDone(false);
    try {
      await Api.changePassword(current, next);
      setCurrent(''); setNext(''); setConfirm(''); setDone(true);
    } catch (ex) { setErr(ex); } finally { setBusy(false); }
  }

  return (
    <form className="card form" onSubmit={onSubmit}>
      <h2>Password</h2>
      <label htmlFor="pw-cur">Current password</label>
      <input id="pw-cur" type="password" required maxLength={72} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <label htmlFor="pw-new">New password (at least 8 characters)</label>
      <input id="pw-new" type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      <label htmlFor="pw-confirm">Repeat new password</label>
      <input id="pw-confirm" type="password" required maxLength={72} autoComplete="new-password" value={confirm}
        aria-invalid={mismatch || undefined} onChange={(e) => setConfirm(e.target.value)} />
      {mismatch && <p className="field-error">The new passwords do not match.</p>}
      {err && <ErrorBox error={err} />}
      <div className="btn-row">
        <button type="submit" className="btn primary" disabled={busy || mismatch}>{busy ? 'Changing…' : 'Change password'}</button>
        {done && <span className="saved-note" role="status">Password changed ✓</span>}
      </div>
    </form>
  );
}

function DeleteAccount() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      await Api.deleteAccount(password);
      logout();
      navigate('/register', { replace: true });
    } catch (ex) { setErr(ex); setBusy(false); }
  }

  return (
    <form className="card form danger-zone" onSubmit={onSubmit}>
      <h2>Delete account</h2>
      <p className="small">This permanently deletes your account, every session, all feedback and notifications. It cannot be undone.</p>
      <label htmlFor="del-pw">Your password</label>
      <input id="del-pw" type="password" required maxLength={72} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <label htmlFor="del-typed">Type DELETE to confirm</label>
      <input id="del-typed" type="text" value={typed} onChange={(e) => setTyped(e.target.value)} />
      {err && <ErrorBox error={err} />}
      <div className="btn-row">
        <button type="submit" className="btn danger" disabled={busy || typed !== 'DELETE' || !password}>{busy ? 'Deleting…' : 'Delete my account'}</button>
      </div>
    </form>
  );
}

export default function Account() {
  return (
    <div>
      <h1>Your account</h1>
      <div className="two-col">
        <ProfileForm />
        <PasswordForm />
      </div>
      <div className="spaced"><DeleteAccount /></div>
    </div>
  );
}