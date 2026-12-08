import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, ShieldCheck } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusNotice from '../components/common/StatusNotice';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const {
    isAuthenticated,
    loading,
    authPending,
    authError,
    firebaseConfigured,
    signInWithGoogle,
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  if (!loading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleGoogleSignIn() {
    try {
      await signInWithGoogle();
      navigate(redirectTo, { replace: true });
    } catch {
      // Error state is handled and exposed via AuthContext.authError
    }
  }

  return (
    <article className="mx-auto max-w-md space-y-6">
      <PageHeader
        eyebrow="Account Access"
        title="Sign In with Google"
        subtitle="Authenticate securely using your Google account to report items, verify ownership, and track recovery cases."
      />

      {!firebaseConfigured && (
        <StatusNotice variant="error" title="Firebase Client Not Configured">
          Populate your VITE_FIREBASE_* variables in client/.env to enable Google sign-in.
        </StatusNotice>
      )}

      {authError && (
        <StatusNotice variant="error" title="Sign-In Error">
          {authError}
        </StatusNotice>
      )}

      <section
        aria-labelledby="google-auth-heading"
        className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
      >
        <header className="space-y-2">
          <h2 id="google-auth-heading" className="flex items-center gap-2 text-lg font-semibold text-white">
            <ShieldCheck className="h-5 w-5 text-sky-400" aria-hidden="true" />
            Google Authentication
          </h2>
          <p className="text-sm text-slate-300">
            Your session stays active across page refreshes and sends verified Firebase ID tokens
            when communicating with the Detective API.
          </p>
        </header>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={!firebaseConfigured || loading || authPending}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          {authPending ? 'Signing in with Google...' : 'Continue with Google'}
        </button>

        <small className="block text-center text-xs text-slate-400">
          Passwords are never stored. Authentication is handled exclusively by Google &amp; Firebase
          Authentication.
        </small>
      </section>
    </article>
  );
}
