import { getFirebaseAuth, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Verifies the Firebase ID token sent in the `Authorization: Bearer <token>` header
 * using Firebase Admin SDK and attaches the decoded user identity to `req.user`.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  if (!isFirebaseAdminConfigured()) {
    throw new AppError('Firebase Authentication is not configured on the server.', 503);
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Provide a valid Bearer Firebase ID token.', 401);
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    throw new AppError('Authentication token is missing.', 401);
  }

  const decodedToken = await getFirebaseAuth().verifyIdToken(idToken);

  req.user = {
    uid: decodedToken.uid,
    email: decodedToken.email || null,
    emailVerified: Boolean(decodedToken.email_verified),
    name: decodedToken.name || null,
    picture: decodedToken.picture || null,
    provider: decodedToken.firebase?.sign_in_provider || null,
    role: decodedToken.role || 'user',
    claims: decodedToken,
  };

  next();
});

/**
 * Enforces role-based access control using custom claims or default user role.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    return next();
  };
}
