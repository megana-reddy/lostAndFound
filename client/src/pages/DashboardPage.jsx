import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, PackageSearch, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusNotice from '../components/common/StatusNotice';
import ItemCard from '../components/items/ItemCard';
import MatchCard from '../components/matches/MatchCard';
import NotificationsPanel from '../components/notifications/NotificationsPanel';
import { useAuth } from '../context/AuthContext';
import { deleteItem, fetchMyItems } from '../services/itemService';
import { dismissMatch, fetchMyMatches, rescanItemMatches } from '../services/matchService';
import {
  fetchMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService';

export default function DashboardPage() {
  const { user, profile, syncError, getIdToken, verifyBackendSession } = useAuth();

  const [myItems, setMyItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [itemsError, setItemsError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const [matches, setMatches] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [matchesError, setMatchesError] = useState('');
  const [dismissingMatchId, setDismissingMatchId] = useState('');
  const [scanningMatches, setScanningMatches] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(true);
  const [notificationsError, setNotificationsError] = useState('');
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [verificationError, setVerificationError] = useState(null);

  const loadDashboardData = useCallback(async () => {
    setLoadingItems(true);
    setLoadingMatches(true);
    setLoadingNotifications(true);
    setItemsError('');
    setMatchesError('');
    setNotificationsError('');

    try {
      const token = await getIdToken();
      if (!token) {
        return;
      }

      const [itemsResult, matchesResult, notificationsResult] = await Promise.allSettled([
        fetchMyItems({ limit: 24 }, token),
        fetchMyMatches({ status: 'active', limit: 24 }, token),
        fetchMyNotifications({ limit: 25 }, token),
      ]);

      if (itemsResult.status === 'fulfilled') {
        setMyItems(itemsResult.value.items || []);
      } else {
        setItemsError(itemsResult.reason?.message || 'Failed to load your reported items.');
      }

      if (matchesResult.status === 'fulfilled') {
        setMatches(matchesResult.value.matches || []);
      } else {
        setMatchesError(matchesResult.reason?.message || 'Failed to load potential matches.');
      }

      if (notificationsResult.status === 'fulfilled') {
        setNotifications(notificationsResult.value.notifications || []);
        setUnreadCount(notificationsResult.value.unreadCount || 0);
      } else {
        setNotificationsError(
          notificationsResult.reason?.message || 'Failed to load notifications.'
        );
      }
    } finally {
      setLoadingItems(false);
      setLoadingMatches(false);
      setLoadingNotifications(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  async function handleDeleteItem(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) {
      return;
    }

    setDeletingId(item.id);
    setItemsError('');
    try {
      const token = await getIdToken();
      await deleteItem(item.type, item.id, token);
      setMyItems((prev) =>
        prev.filter((entry) => !(entry.id === item.id && entry.type === item.type))
      );
      setMatches((prev) =>
        prev.filter((m) => m.lostItemId !== item.id && m.foundItemId !== item.id)
      );
    } catch (error) {
      setItemsError(error.message || 'Failed to delete item.');
    } finally {
      setDeletingId('');
    }
  }

  async function handleDismissMatch(matchId) {
    setDismissingMatchId(matchId);
    setMatchesError('');
    try {
      const token = await getIdToken();
      await dismissMatch(matchId, token);
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
    } catch (error) {
      setMatchesError(error.message || 'Failed to dismiss match.');
    } finally {
      setDismissingMatchId('');
    }
  }

  async function handleRescanMyItems() {
    if (myItems.length === 0) {
      return;
    }
    setScanningMatches(true);
    setMatchesError('');
    try {
      const token = await getIdToken();
      for (const item of myItems) {
        await rescanItemMatches(item.type, item.id, token);
      }
      const [refreshedMatches, refreshedNotes] = await Promise.all([
        fetchMyMatches({ status: 'active', limit: 24 }, token),
        fetchMyNotifications({ limit: 25 }, token),
      ]);
      setMatches(refreshedMatches.matches || []);
      setNotifications(refreshedNotes.notifications || []);
      setUnreadCount(refreshedNotes.unreadCount || 0);
    } catch (error) {
      setMatchesError(error.message || 'Failed to scan items for matches.');
    } finally {
      setScanningMatches(false);
    }
  }

  async function handleMarkNotificationRead(notificationId) {
    setNotificationsError('');
    try {
      const token = await getIdToken();
      await markNotificationAsRead(notificationId, token);
      setNotifications((prev) =>
        prev.map((note) => (note.id === notificationId ? { ...note, isRead: true } : note))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      setNotificationsError(error.message || 'Failed to mark notification as read.');
    }
  }

  async function handleMarkAllNotificationsRead() {
    setMarkingAllRead(true);
    setNotificationsError('');
    try {
      const token = await getIdToken();
      await markAllNotificationsAsRead(token);
      setNotifications((prev) => prev.map((note) => ({ ...note, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      setNotificationsError(error.message || 'Failed to mark notifications as read.');
    } finally {
      setMarkingAllRead(false);
    }
  }

  async function handleVerifyBackend() {
    setVerifying(true);
    setVerificationError(null);
    try {
      const result = await verifyBackendSession();
      setVerificationResult(result);
    } catch (error) {
      setVerificationResult(null);
      setVerificationError(error.message);
    } finally {
      setVerifying(false);
    }
  }

  const lostCount = myItems.filter((item) => item.type === 'lost').length;
  const foundCount = myItems.filter((item) => item.type === 'found').length;

  return (
    <article className="space-y-10">
      <PageHeader
        eyebrow="Personal Case Center"
        title="Detective Dashboard"
        subtitle="Manage your reported items, review AI matches, complete blind ownership verification, and track notifications."
      />

      {syncError && (
        <StatusNotice variant="error" title="Backend Profile Sync Warning">
          Signed in with Google, but syncing your Firestore profile encountered an issue:{' '}
          {syncError}
        </StatusNotice>
      )}

      <section aria-labelledby="metrics-heading" className="space-y-4">
        <h2 id="metrics-heading" className="text-lg font-semibold text-white">
          Your Report Summary
        </h2>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-5">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total Reports
            </dt>
            <dd className="mt-2 text-2xl font-bold text-white">{myItems.length}</dd>
          </section>
          <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-5">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Lost Reports
            </dt>
            <dd className="mt-2 text-2xl font-bold text-white">{lostCount}</dd>
          </section>
          <section className="rounded-xl border border-slate-800 bg-slate-900/75 p-5">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Found Reports
            </dt>
            <dd className="mt-2 text-2xl font-bold text-white">{foundCount}</dd>
          </section>
          <section className="rounded-xl border border-sky-500/30 bg-sky-950/30 p-5">
            <dt className="text-xs font-medium uppercase tracking-wider text-sky-300">
              Potential Matches
            </dt>
            <dd className="mt-2 text-2xl font-bold text-white">{matches.length}</dd>
          </section>
        </dl>
      </section>

      <NotificationsPanel
        notifications={notifications}
        unreadCount={unreadCount}
        loading={loadingNotifications}
        error={notificationsError}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
        markingAll={markingAllRead}
      />

      <section aria-labelledby="matches-heading" className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <hgroup className="space-y-1">
            <h2
              id="matches-heading"
              className="flex items-center gap-2 text-lg font-semibold text-white"
            >
              <Sparkles className="h-5 w-5 text-sky-400" aria-hidden="true" />
              AI Potential Matches
            </h2>
            <p className="text-sm text-slate-400">
              Open the Verification Room on any match to initiate or answer blind ownership
              questions.
            </p>
          </hgroup>

          {myItems.length > 0 && (
            <button
              type="button"
              onClick={handleRescanMyItems}
              disabled={scanningMatches || loadingMatches}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${scanningMatches ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {scanningMatches ? 'Scanning...' : 'Scan My Items for Matches'}
            </button>
          )}
        </header>

        {loadingMatches && (
          <StatusNotice title="Loading potential matches...">
            Checking Cloud Firestore for matches involving your lost and found items.
          </StatusNotice>
        )}

        {!loadingMatches && matchesError && (
          <StatusNotice variant="error" title="Could not load potential matches">
            {matchesError}
          </StatusNotice>
        )}

        {!loadingMatches && !matchesError && matches.length === 0 && (
          <StatusNotice title="No potential matches found yet">
            {myItems.length > 0
              ? 'No matching opposite-type reports met the threshold yet. Click "Scan My Items for Matches" after new items are reported.'
              : 'Report a lost or found item first so Detective AI can compare it against existing listings.'}
          </StatusNotice>
        )}

        {!loadingMatches && !matchesError && matches.length > 0 && (
          <ul className="space-y-5">
            {matches.map((match) => (
              <li key={match.id}>
                <MatchCard
                  match={match}
                  onDismiss={handleDismissMatch}
                  dismissing={dismissingMatchId === match.id}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="my-reports-heading" className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="my-reports-heading"
            className="flex items-center gap-2 text-lg font-semibold text-white"
          >
            <PackageSearch className="h-5 w-5 text-sky-400" aria-hidden="true" />
            My Reported Items
          </h2>

          <nav aria-label="Quick report actions" className="flex flex-wrap gap-2">
            <Link
              to="/report-lost"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Report Lost
            </Link>
            <Link
              to="/report-found"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Report Found
            </Link>
          </nav>
        </header>

        {loadingItems && (
          <StatusNotice title="Loading your reports...">
            Fetching your lost and found items from Cloud Firestore.
          </StatusNotice>
        )}

        {!loadingItems && itemsError && (
          <StatusNotice variant="error" title="Could not load your items">
            {itemsError}
          </StatusNotice>
        )}

        {!loadingItems && !itemsError && myItems.length === 0 && (
          <StatusNotice title="No items reported yet">
            You have not submitted any lost or found items yet. Use "Report Lost" or "Report Found"
            above to create your first report.
          </StatusNotice>
        )}

        {!loadingItems && !itemsError && myItems.length > 0 && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {myItems.map((item) => (
              <li key={`${item.type}-${item.id}`}>
                <ItemCard
                  item={item}
                  showActions
                  onDelete={handleDeleteItem}
                  deleting={deletingId === item.id}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="auth-session-heading"
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
      >
        <header className="flex flex-wrap items-center justify-between gap-4">
          <hgroup className="space-y-1">
            <h2
              id="auth-session-heading"
              className="flex items-center gap-2 text-lg font-semibold text-white"
            >
              <ShieldCheck className="h-5 w-5 text-sky-400" aria-hidden="true" />
              Authenticated Google Session
            </h2>
            <p className="text-sm text-slate-400">
              Verified via Firebase Authentication &amp; Cloud Firestore users collection.
            </p>
          </hgroup>

          <button
            type="button"
            onClick={handleVerifyBackend}
            disabled={verifying}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {verifying ? 'Verifying Token...' : 'Verify Backend Token'}
          </button>
        </header>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">Name</dt>
            <dd className="mt-1 font-medium text-white">
              {profile?.name || user?.displayName || 'Not provided'}
            </dd>
          </section>
          <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">Email</dt>
            <dd className="mt-1 truncate font-medium text-white">
              {profile?.email || user?.email || 'Not provided'}
            </dd>
          </section>
          <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">Role</dt>
            <dd className="mt-1 font-medium text-white">{profile?.role || 'user'}</dd>
          </section>
          <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <dt className="text-xs uppercase tracking-wider text-slate-400">UID</dt>
            <dd className="mt-1 truncate font-mono text-xs text-slate-300">{user?.uid}</dd>
          </section>
        </dl>

        {verificationError && (
          <StatusNotice variant="error" title="Backend Token Verification Failed">
            {verificationError}
          </StatusNotice>
        )}

        {verificationResult && (
          <StatusNotice variant="success" title="Backend Token Verified">
            {verificationResult.message} (UID: {verificationResult.user?.uid}, Provider:{' '}
            {verificationResult.user?.provider})
          </StatusNotice>
        )}
      </section>
    </article>
  );
}
