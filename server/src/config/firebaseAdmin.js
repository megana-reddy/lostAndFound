import fs from 'node:fs';
import path from 'node:path';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import env from './env.js';

let initializationState = 'not_configured';
let initializationError = null;

/**
 * Checks whether Firebase Admin credentials are provided via either
 * a local service account JSON file path or individual environment variables.
 */
export function isFirebaseAdminConfigured() {
  const { serviceAccountPath, projectId, clientEmail, privateKey } = env.firebase;
  return Boolean(serviceAccountPath || (projectId && clientEmail && privateKey));
}

function resolveServiceAccountPath(targetPath) {
  if (path.isAbsolute(targetPath)) {
    return targetPath;
  }

  const resolvedFromBackendRoot = path.resolve(env.backendRoot, targetPath);
  if (fs.existsSync(resolvedFromBackendRoot)) {
    return resolvedFromBackendRoot;
  }

  return path.resolve(process.cwd(), targetPath);
}

function loadServiceAccountCredential() {
  const { serviceAccountPath, projectId, clientEmail, privateKey } = env.firebase;

  if (serviceAccountPath) {
    const resolvedPath = resolveServiceAccountPath(serviceAccountPath);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Firebase service account file not found at: ${resolvedPath}`);
    }
    const rawJson = fs.readFileSync(resolvedPath, 'utf8');
    return JSON.parse(rawJson);
  }

  return {
    projectId,
    clientEmail,
    privateKey,
  };
}

/**
 * Initializes the Firebase Admin SDK once using server-side credentials.
 * Does not pretend Firebase is connected when credentials are missing or invalid.
 */
export function initializeFirebaseAdmin() {
  if (getApps().length > 0) {
    initializationState = 'initialized';
    return { initialized: true, status: initializationState };
  }

  if (!isFirebaseAdminConfigured()) {
    initializationState = 'not_configured';
    console.warn(
      '[Firebase Admin] Credentials are not set. Skipping Firebase Admin initialization.'
    );
    return { initialized: false, status: initializationState };
  }

  try {
    const credentialPayload = loadServiceAccountCredential();
    initializeApp({
      credential: cert(credentialPayload),
    });
    initializationState = 'initialized';
    initializationError = null;
    console.info('[Firebase Admin] Initialized Cloud Firestore and Firebase Auth.');
    return { initialized: true, status: initializationState };
  } catch (error) {
    initializationState = 'error';
    initializationError = error.message;
    console.error('[Firebase Admin] Initialization failed:', error.message);
    return { initialized: false, status: initializationState, error: error.message };
  }
}

export function getFirebaseAdminStatus() {
  return {
    status: initializationState,
    configured: isFirebaseAdminConfigured(),
    ...(initializationError ? { error: initializationError } : {}),
  };
}

function ensureInitializedApp() {
  if (getApps().length === 0) {
    const result = initializeFirebaseAdmin();
    if (!result.initialized) {
      throw new Error(
        'Firebase Admin is not initialized. Configure service account credentials first.'
      );
    }
  }
  return getApp();
}

/**
 * Returns the Firestore database instance when Firebase Admin is initialized.
 */
export function getFirestoreDb() {
  return getFirestore(ensureInitializedApp());
}

/**
 * Returns the Firebase Admin Auth instance when initialized.
 */
export function getFirebaseAuth() {
  return getAuth(ensureInitializedApp());
}

export { FieldValue };
