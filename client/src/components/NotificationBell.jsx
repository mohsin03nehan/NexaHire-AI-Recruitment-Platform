import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationApi } from '../services/api.js';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const panelRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await notificationApi.list();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setError('');
    } catch {
      setError('Notifications could not be loaded');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    function onClickOutside(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  async function handleMarkRead(notification) {
    if (notification.isRead) return;
    try {
      await notificationApi.markRead(notification.id);
      setNotifications((items) => items.map(
        (item) => (item.id === notification.id ? { ...item, isRead: true } : item)));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch {
      setError('Could not mark that notification as read');
    }
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => { setOpen((value) => !value); if (!open) load(); }}
        aria-expanded={open}
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        className="relative rounded-control border border-line bg-card p-2 text-ink transition duration-state ease-out hover:border-primary/40 hover:text-primary"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="metric absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-pill bg-primary px-1 text-[11px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-card border border-line bg-card shadow-card md:left-0 md:right-auto" role="menu" aria-label="Notifications">
          <div className="border-b border-line px-4 py-3">
            <p className="font-heading text-sm font-semibold">Notifications</p>
          </div>
          {error && <p className="px-4 py-3 text-sm text-error">{error}</p>}
          {!error && notifications.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-muted">No notifications yet</p>
          )}
          <ul className="max-h-96 overflow-y-auto">
            {notifications.map((notification) => (
              <li key={notification.id} className="border-b border-line last:border-b-0">
                <div className={`px-4 py-3 ${notification.isRead ? '' : 'bg-primary-container/40'}`}>
                  <p className="text-sm font-semibold text-ink">{notification.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{notification.message}</p>
                  <p className="metric mt-1 font-mono text-xs text-muted">
                    {notification.createdAt
                      ? new Date(notification.createdAt).toLocaleString('en-GB', {
                        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                      })
                      : ''}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    {notification.link && (
                      <Link
                        to={notification.link}
                        onClick={() => { handleMarkRead(notification); setOpen(false); }}
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        Open
                      </Link>
                    )}
                    {!notification.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(notification)}
                        className="text-sm font-medium text-muted hover:text-ink"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
