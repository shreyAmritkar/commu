import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { takeReturnTo, useAuth } from '../lib/auth';
import { ErrorBox, Scribble } from '../components/ui';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  async function onSubmit(e) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      if (isLogin) await login(email, pw);
      else await register(name, email, pw);
      navigate(takeReturnTo(), { replace: true });
    } catch (ex) {
      setErr(ex);
      setBusy(false);
    }
  }

  return (
    <form className="card auth-card taped" onSubmit={onSubmit}>
      <h1>{isLogin ? <>Welcome <Scribble>back</Scribble></> : <>Create your <Scribble>account</Scribble></>}</h1>
      <p className="muted">{isLogin ? 'Sign in to continue practising.' : 'Your sessions and feedback are saved to your account.'}</p>

      {!isLogin && (
        <>
          <label htmlFor="name">Name</label>
          <input id="name" type="text" required maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </>
      )}
      <label htmlFor="email">Email</label>
      <input id="email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label htmlFor="pw">Password{isLogin ? '' : ' (at least 8 characters)'}</label>
      <input id="pw" type="password" required minLength={isLogin ? undefined : 8} maxLength={72}
        autoComplete={isLogin ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} />

      {err && <ErrorBox error={err} />}
      <div className="spaced">
        <button type="submit" className="btn primary big" disabled={busy}>
          {busy ? 'One moment…' : isLogin ? 'Sign in' : 'Create account'}
        </button>
      </div>
      <p className="small muted spaced">
        {isLogin ? 'New here? ' : 'Already have an account? '}
        <Link to={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Sign in'}</Link>
      </p>
    </form>
  );
}
