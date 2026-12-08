import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck } from 'lucide-react';
import StatusNotice from '../common/StatusNotice';

function formatNotificationTime(isoValue) {
  if (!isoValue) {
    return '';
  }
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * In-app notifications panel with unread count, read toggles, and deep links.
 */
export default function NotificationsPanel({
  notifications,
  unreadCount,
  loading,
  error,
  onMarkRead,
  onMarkAllRead,
  markingAll = false,
}) {
  return (
    <section
      aria-labelledby="notifications-heading"
      className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <hgroup className="flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-sky-400" aria-hidden="true" />
          <h2 id="notifications-heading" className="text-lg font-semibold text-white">
            Notifications
          </h2>
          <strong
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              unreadCount > 0
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {unreadCount} unread
          </strong>
        </hgroup>

        {unreadCount > 0 && onMarkAllRead && (
          <button
            type="button"
            onClick={onMarkAllRead}
            disabled={markingAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700 hover:text-white disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {markingAll ? 'Updating...' : 'Mark All as Read'}
          </button>
        )}
      </header>

      {loading && (
        <StatusNotice title="Loading notifications...">
          Fetching your latest match and verification alerts.
        </StatusNotice>
      )}

      {!loading && error && (
        <StatusNotice variant="error" title="Could not load notifications">
          {error}
        </StatusNotice>
      )}

      {!loading && !error && notifications.length === 0 && (
        <StatusNotice title="No notifications yet">
          Alerts for discovered matches, verification submissions, and verification decisions will
          appear here.
        </StatusNotice>
      )}

      {!loading && !error && notifications.length > 0 && (
        <ul className="space-y-3">
          {notifications.map((note) => (
            <li key={note.id}>
              <article
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-start ${
                  note.isRead
                    ? 'border-slate-800 bg-slate-950/40'
                    : 'border-sky-500/40 bg-sky-950/25'
                }`}
              >
                <section className="space-y-1">
                  <header className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">{note.title}</h3>
                    {!note.isRead && (
                      <small className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                        New
                      </small>
                    )}
                  </header>
                  <p className="text-sm text-slate-300">{note.message}</p>
                  <footer className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-400">
                    {note.createdAt && (
                      <time dateTime={note.createdAt}>
                        {formatNotificationTime(note.createdAt)}
                      </time>
                    )}
                    {note.relatedMatchId && (
                      <Link
                        to={`/matches/${note.relatedMatchId}`}
                        className="font-medium text-sky-400 hover:text-sky-300"
                      >
                        Open Verification Room
                      </Link>
                    )}
                  </footer>
                </section>

                {!note.isRead && onMarkRead && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(note.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark Read
                  </button>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
