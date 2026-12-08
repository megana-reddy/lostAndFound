import { apiRequest } from './apiClient';

/**
 * Synchronizes the authenticated Firebase user with the Firestore `users` collection.
 * User identity is derived strictly on the backend from the Bearer Firebase ID token.
 */
export function syncAuthenticatedProfile(token) {
  return apiRequest('/auth/sync', {
    method: 'POST',
    token,
  });
}

/**
 * Fetches the authenticated user's Firestore profile and token identity.
 */
export function fetchCurrentUserProfile(token) {
  return apiRequest('/auth/me', {
    token,
  });
}

/**
 * Calls the protected backend test endpoint to verify Firebase ID token validation.
 */
export function verifyBackendAuth(token) {
  return apiRequest('/auth/verify', {
    token,
  });
}
