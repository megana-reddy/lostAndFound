import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

/**
 * Verifies that required Firebase client environment variables are configured.
 * Does not hardcode credentials or pretend Firebase is active when unconfigured.
 */
export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let firebaseApp = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured()) {
  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export function getFirebaseAuthInstance() {
  if (!auth) {
    throw new Error(
      'Firebase client is not configured. Populate VITE_FIREBASE_* variables in client/.env.'
    );
  }
  return auth;
}

export function getGoogleAuthProvider() {
  if (!googleProvider) {
    throw new Error(
      'Google Authentication is unavailable because Firebase client is not configured.'
    );
  }
  return googleProvider;
}

export function getFirestoreInstance() {
  if (!db) {
    throw new Error(
      'Firebase Firestore is not configured. Populate VITE_FIREBASE_* variables in client/.env.'
    );
  }
  return db;
}

export { firebaseApp, auth, db, googleProvider };
