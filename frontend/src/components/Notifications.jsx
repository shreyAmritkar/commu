import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notifications, useNotifications } from '../lib/notifications';
import { fmtDate } from '../lib/constants';

function useOpenNotification() {
  const navigate = useNavigate();
  return (n) => {
    notifications.markRead(n.id);
    if (n.sessionId) navigate(`/results/${n.sessionId}`);
  };
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18.2 8.3C17.8 4.6 15.2 2.8 12 2.9 8.6 3 6.2 5 6 8.6c-.3 6.6-3.1 8.3-3.1 8.6 0 .2 7.5.1 18.3-.1-.1-.3-2.7-2.1-3-8.8" />
      <path d="M13.8 20.9c-.6 1.1-2.9 1.2-3.6-.1" />
    </svg>
  );
}

export function Bell() {
  const { items, unread } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const openNotification = useOpenNotification();

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <span className="bell" ref={ref}>
      <button type="button" className="bell-btn" aria-haspopup="true" aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} onClick={() => setOpen((o) => !o)}>
        <BellIcon />
        {unread > 0 && <span className="bell-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="notif-panel" role="region" aria-label="Notifications">
          <div className="notif-head">
            <strong>Notifications</strong>
            {unread > 0 && <button type="button" className="linklike" onClick={notifications.markAllRead}>Mark all as read</button>}
          </div>
          <div className="notif-list">
            {items.length === 0 && <p className="muted small notif-empty">No notifications yet.</p>}
            {items.map((n) => (
              <button key={n.id} type="button" className={`notif-item${n.read ? '' : ' unread'}`}
                onClick={() => { setOpen(false); openNotification(n); }}>
                <span className="notif-title">{n.title}</span>
                {n.body && <span className="small muted">{n.body}</span>}
                <span className="small muted">{fmtDate(n.createdAt)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}

export function Toasts() {
  const { toasts } = useNotifications();
  const openNotification = useOpenNotification();
  if (!toasts.length) return null;
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map(({ key, n }) => (
        <div key={key} className="toast" role="status">
          <strong>{n.title}</strong>
          {n.body && <div className="small">{n.body}</div>}
          <div className="btn-row">
            <button type="button" className="btn small primary" onClick={() => { notifications.dismissToast(key); openNotification(n); }}>View</button>
            <button type="button" className="btn small" onClick={() => notifications.dismissToast(key)}>Dismiss</button>
          </div>
        </div>
      ))}
    </div>
  );
}
