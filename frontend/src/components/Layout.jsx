import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { notifications } from '../lib/notifications';
import { Bell, Toasts } from './Notifications';
import ThemeToggle from './ThemeToggle';

export default function Layout() {
  const { user, loggedIn, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onHistory = pathname.startsWith('/history');

  useEffect(() => {
    if (loggedIn) notifications.start(); else notifications.stop();
  }, [loggedIn]);

  useEffect(() => {
    const m = pathname.match(/^\/results\/([\w-]+)/);
    notifications.setViewing(m ? m[1] : null);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" to="/">
            Engish<span className="brand-star" aria-hidden="true">✦</span>
          </Link>
          <div className="topbar-right">
          {loggedIn && (
            <nav aria-label="Main">
              <Link to="/" className={!onHistory ? 'active' : undefined}>Scenarios</Link>
              <Link to="/history" className={onHistory ? 'active' : undefined}>History</Link>
              <Bell />
              <span className="userbox">
                {user && <span className="muted small username">{user.displayName}</span>}
                <button type="button" className="linklike" onClick={() => { logout(); navigate('/login', { replace: true }); }}>Log out</button>
              </span>
            </nav>
          )}
          <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
      <Toasts />
    </>
  );
}
