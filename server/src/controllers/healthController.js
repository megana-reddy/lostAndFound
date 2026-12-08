import env from '../config/env.js';
import { getFirebaseAdminStatus, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { COLLECTIONS } from '../services/firestoreService.js';
import { isGeminiConfigured, getGeminiModelName } from '../config/gemini.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { isMailerConfigured } from '../config/mailer.js';

/**
 * Reports service health, Firebase Firestore/Auth state, and integration configuration status
 * (booleans only—never returns secrets or credentials).
 */
export function getHealthStatus(_req, res) {
  const firebaseStatus = getFirebaseAdminStatus();

  res.status(200).json({
    status: 'ok',
    service: 'The Lost & Found Detective API',
    version: 'v1',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    database: {
      provider: 'firebase-firestore',
      status: firebaseStatus.status,
      configured: firebaseStatus.configured,
      collections: Object.values(COLLECTIONS),
      ...(firebaseStatus.error ? { error: firebaseStatus.error } : {}),
    },
    integrations: {
      firebaseAuth: {
        configured: isFirebaseAdminConfigured(),
      },
      gemini: {
        configured: isGeminiConfigured(),
        model: getGeminiModelName(),
      },
      cloudinary: {
        configured: isCloudinaryConfigured(),
      },
      mailer: {
        configured: isMailerConfigured(),
      },
    },
  });
}
