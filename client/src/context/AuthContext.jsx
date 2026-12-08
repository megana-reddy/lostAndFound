import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  auth,
  getFirebaseAuthInstance,
  getGoogleAuthProvider,
  isFirebaseConfigured,
} from '../config/firebase';
import { syncAuthenticatedProfile, verifyBackendAuth } from '../services/authService';

const AuthContext = createContext(null);

function formatFirebaseAuthError(error) {
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled because another sign-in request started.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Firebase Google Authentication. Add it in Firebase Console.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled in Firebase Authentication yet.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

/**
 * Reusable Google Authentication provider powered by Firebase Auth (`onAuthStateChanged`)
 * with automatic session persistence and backend Firestore user synchronization.
 */
export function AuthProvider({ children }) {
  const firebaseConfigured = isFirebaseConfigured();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(firebaseConfigured);
  const [authPending, setAuthPending] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const syncProfileWithBackend = useCallback(async (firebaseUser) => {
    try {
      const token = await firebaseUser.getIdToken();
      const response = await syncAuthenticatedProfile(token);
      setProfile(response.user || null);
      setSyncError(null);
      return response.user || null;
    } catch (error) {
      setSyncError(error.message);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await syncProfileWithBackend(firebaseUser);
      } else {
        setProfile(null);
        setSyncError(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [firebaseConfigured, syncProfileWithBackend]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setSyncError(null);
    setAuthPending(true);

    try {
      const authInstance = getFirebaseAuthInstance();
      const provider = getGoogleAuthProvider();
      await setPersistence(authInstance, browserLocalPersistence);
      const credential = await signInWithPopup(authInstance, provider);
      setUser(credential.user);
      await syncProfileWithBackend(credential.user);
      return credential.user;
    } catch (error) {
      const friendlyMessage = formatFirebaseAuthError(error);
      setAuthError(friendlyMessage);
      throw new Error(friendlyMessage);
    } finally {
      setAuthPending(false);
    }
  }, [syncProfileWithBackend]);

  const signOut = useCallback(async () => {
    setAuthError(null);
    setSyncError(null);
    const authInstance = getFirebaseAuthInstance();
    await firebaseSignOut(authInstance);
    setUser(null);
    setProfile(null);
  }, []);

  const getIdToken = useCallback(
    async (forceRefresh = false) => {
      if (!user) {
        return null;
      }
      return user.getIdToken(forceRefresh);
    },
    [user]
  );

  const verifyBackendSession = useCallback(async () => {
    if (!user) {
      throw new Error('You must sign in with Google first.');
    }
    const token = await user.getIdToken();
    return verifyBackendAuth(token);
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      authPending,
      authError,
      syncError,
      firebaseConfigured,
      isAuthenticated: Boolean(user),
      signInWithGoogle,
      signOut,
      getIdToken,
      verifyBackendSession,
    }),
    [
      user,
      profile,
      loading,
      authPending,
      authError,
      syncError,
      firebaseConfigured,
      signInWithGoogle,
      signOut,
      getIdToken,
      verifyBackendSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
