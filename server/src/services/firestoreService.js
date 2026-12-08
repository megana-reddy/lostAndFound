import {
  FieldValue,
  getFirestoreDb,
  isFirebaseAdminConfigured,
} from '../config/firebaseAdmin.js';

/**
 * Canonical Cloud Firestore collection names for The Lost & Found Detective.
 */
export const COLLECTIONS = Object.freeze({
  USERS: 'users',
  LOST_ITEMS: 'lostItems',
  FOUND_ITEMS: 'foundItems',
  MATCH_REQUESTS: 'matchRequests',
  VERIFICATION_CHALLENGES: 'verificationChallenges',
  NOTIFICATIONS: 'notifications',
});

const ALLOWED_COLLECTIONS = new Set(Object.values(COLLECTIONS));

function assertValidCollection(collectionName) {
  if (!ALLOWED_COLLECTIONS.has(collectionName)) {
    throw new Error(`Unsupported Firestore collection: ${collectionName}`);
  }
}

/**
 * Reusable Cloud Firestore data access service built on Firebase Admin SDK.
 * Domain services in Phases 2-5 use these primitives to read and write collections.
 */
export const firestoreService = {
  collections: COLLECTIONS,

  isReady() {
    return isFirebaseAdminConfigured();
  },

  getCollection(collectionName) {
    assertValidCollection(collectionName);
    return getFirestoreDb().collection(collectionName);
  },

  async getDocumentById(collectionName, docId) {
    const docRef = this.getCollection(collectionName).doc(docId);
    const snapshot = await docRef.get();
    if (!snapshot.exists) {
      return null;
    }
    return { id: snapshot.id, ...snapshot.data() };
  },

  async createDocument(collectionName, data, customId = null) {
    const collection = this.getCollection(collectionName);
    const timestamp = FieldValue.serverTimestamp();
    const payload = {
      ...data,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    if (customId) {
      const docRef = collection.doc(customId);
      await docRef.set(payload);
      return { id: docRef.id, ...payload };
    }

    const docRef = await collection.add(payload);
    return { id: docRef.id, ...payload };
  },

  async updateDocument(collectionName, docId, updates) {
    const docRef = this.getCollection(collectionName).doc(docId);
    const payload = {
      ...updates,
      updatedAt: FieldValue.serverTimestamp(),
    };
    await docRef.update(payload);
    return { id: docId, ...payload };
  },

  async deleteDocument(collectionName, docId) {
    const docRef = this.getCollection(collectionName).doc(docId);
    await docRef.delete();
    return { deleted: true, id: docId };
  },

  async queryCollection(
    collectionName,
    { filters = [], orderByField = null, orderDirection = 'desc', limit = 50 } = {}
  ) {
    let query = this.getCollection(collectionName);

    for (const { field, operator, value } of filters) {
      query = query.where(field, operator, value);
    }

    if (orderByField) {
      query = query.orderBy(orderByField, orderDirection);
    }

    if (limit) {
      query = query.limit(limit);
    }

    const snapshot = await query.get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  },
};

export default firestoreService;
