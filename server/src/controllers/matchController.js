import asyncHandler from '../utils/asyncHandler.js';
import * as matchingService from '../services/matchingService.js';

/**
 * GET /api/v1/matches
 * Lists AI-discovered matches involving the authenticated user's reported items.
 */
export const getMyMatches = asyncHandler(async (req, res) => {
  const result = await matchingService.listMatchesForUser(req.user.uid, req.query);

  res.status(200).json({
    status: 'success',
    ...result,
  });
});

/**
 * GET /api/v1/matches/:matchId
 * Fetches a single match involving the authenticated user.
 */
export const getMatch = asyncHandler(async (req, res) => {
  const match = await matchingService.getMatchByIdForUser(req.params.matchId, req.user.uid);

  res.status(200).json({
    status: 'success',
    match,
  });
});

/**
 * POST /api/v1/matches/rescan/:type/:id
 * Re-runs AI matching for a Lost or Found item owned by the authenticated user.
 */
export const rescanItem = asyncHandler(async (req, res) => {
  const matches = await matchingService.rescanItemMatchesForUser(
    req.params.type,
    req.params.id,
    req.user.uid
  );

  res.status(200).json({
    status: 'success',
    matchesCreated: matches.length,
    matches,
  });
});

/**
 * POST /api/v1/matches/:matchId/dismiss
 * Marks a match involving the authenticated user as dismissed.
 */
export const dismissMatch = asyncHandler(async (req, res) => {
  const match = await matchingService.dismissMatchForUser(req.params.matchId, req.user.uid);

  res.status(200).json({
    status: 'success',
    match,
  });
});
