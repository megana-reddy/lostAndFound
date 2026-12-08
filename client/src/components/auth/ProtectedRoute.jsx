import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import StatusNotice from '../common/StatusNotice';

/**
 * Route guard that waits for Firebase session restoration before redirecting
 * unauthenticated visitors to /login.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Restoring authentication session" className="py-10">
        <StatusNotice title="Restoring your session...">
          Checking Firebase Authentication state before opening this page.
        </StatusNotice>
      </section>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
