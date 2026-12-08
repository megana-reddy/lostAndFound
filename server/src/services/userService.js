import { FieldValue } from '../config/firebaseAdmin.js';
import firestoreService, { COLLECTIONS } from './firestoreService.js';

function sanitizeUserRecord(record) {
  if (!record) {
    return null;
  }
  return {
    uid: record.uid || record.id,
    name: record.name || '',
    email: record.email || null,
    photoURL: record.photoURL || null,
    role: record.role || 'user',
    authProvider: record.authProvider || 'google.com',
    isActive: record.isActive !== false,
    reputationScore: typeof record.reputationScore === 'number' ? record.reputationScore : 100,
    notificationPrefs: record.notificationPrefs || {
      emailMatches: true,
      emailRecovery: true,
      minMatchScore: 55,
    },
  };
}

/**
 * Creates or updates the authenticated user's document in the Firestore `users`
 * collection using strictly verified token identity fields (`req.user`).
 */
export async function syncAuthenticatedUser(authUser) {
  const existingUser = await firestoreService.getDocumentById(COLLECTIONS.USERS, authUser.uid);

  if (!existingUser) {
    const newProfile = {
      uid: authUser.uid,
      name: authUser.name || '',
      email: authUser.email || null,
      photoURL: authUser.picture || null,
      role: authUser.role || 'user',
      authProvider: authUser.provider || 'google.com',
      isActive: true,
      reputationScore: 100,
      notificationPrefs: {
        emailMatches: true,
        emailRecovery: true,
        minMatchScore: 55,
      },
      lastLoginAt: FieldValue.serverTimestamp(),
    };

    const created = await firestoreService.createDocument(
      COLLECTIONS.USERS,
      newProfile,
      authUser.uid
    );
    return sanitizeUserRecord(created);
  }

  const updates = {
    email: authUser.email || existingUser.email || null,
    name: authUser.name || existingUser.name || '',
    photoURL: authUser.picture || existingUser.photoURL || null,
    authProvider: authUser.provider || existingUser.authProvider || 'google.com',
    lastLoginAt: FieldValue.serverTimestamp(),
  };

  await firestoreService.updateDocument(COLLECTIONS.USERS, authUser.uid, updates);
  const refreshed = await firestoreService.getDocumentById(COLLECTIONS.USERS, authUser.uid);
  return sanitizeUserRecord(refreshed);
}

/**
 * Fetches an authenticated user's profile from the Firestore `users` collection.
 */
export async function getUserProfileByUid(uid) {
  const userDoc = await firestoreService.getDocumentById(COLLECTIONS.USERS, uid);
  return sanitizeUserRecord(userDoc);
}
