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
  const section = pathname.startsWith('/history') ? 'history'
    : pathname.startsWith('/admin') ? 'admin'
      : pathname.startsWith('/account') ? 'account' : 'library';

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
            Tonely<span className="brand-star" aria-hidden="true">✦</span>
          </Link>
          <div className="topbar-right">
            {loggedIn && (
              <nav aria-label="Main">
                <Link to="/" className={section === 'library' ? 'active' : undefined}>Scenarios</Link>
                <Link to="/history" className={section === 'history' ? 'active' : undefined}>History</Link>
                {user?.role === 'ADMIN' && <Link to="/admin/scenarios" className={section === 'admin' ? 'active' : undefined}>Admin</Link>}
                <Bell />
                <span className="userbox">
                  {user && <Link to="/account" className={`username${section === 'account' ? ' active' : ''}`} title="Your account">{user.displayName}</Link>}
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
