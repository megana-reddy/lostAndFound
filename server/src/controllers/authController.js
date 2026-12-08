import asyncHandler from '../utils/asyncHandler.js';
import { getUserProfileByUid, syncAuthenticatedUser } from '../services/userService.js';

/**
 * POST /api/v1/auth/sync
 * Creates or updates the authenticated user's Firestore profile strictly from
 * verified Firebase ID token claims (never trusts identity fields from req.body).
 */
export const syncProfile = asyncHandler(async (req, res) => {
  const userProfile = await syncAuthenticatedUser(req.user);

  res.status(200).json({
    status: 'success',
    user: userProfile,
  });
});

/**
 * GET /api/v1/auth/me
 * Returns the authenticated user's Firestore profile and verified token identity.
 */
export const getMe = asyncHandler(async (req, res) => {
  let userProfile = await getUserProfileByUid(req.user.uid);
  if (!userProfile) {
    userProfile = await syncAuthenticatedUser(req.user);
  }

  res.status(200).json({
    status: 'success',
    user: userProfile,
    auth: {
      uid: req.user.uid,
      email: req.user.email,
      emailVerified: req.user.emailVerified,
      provider: req.user.provider,
    },
  });
});

/**
 * GET /api/v1/auth/verify
 * Protected test endpoint confirming Firebase ID token verification succeeds.
 */
export const verifyAuthSession = asyncHandler(async (req, res) => {
  res.status(200).json({
    status: 'success',
    authenticated: true,
    message: 'Firebase ID token verified successfully.',
    user: {
      uid: req.user.uid,
      email: req.user.email,
      name: req.user.name,
      picture: req.user.picture,
      emailVerified: req.user.emailVerified,
      role: req.user.role,
      provider: req.user.provider,
    },
  });
});
