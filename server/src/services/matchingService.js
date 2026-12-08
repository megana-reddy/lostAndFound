import firestoreService, { COLLECTIONS } from './firestoreService.js';
import { analyzeMatchPair } from './aiService.js';
import { createAndSendNotification } from './notificationService.js';
import AppError from '../utils/AppError.js';
import { serializeItem, toIsoString } from '../utils/itemMapper.js';

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'was',
  'were',
  'lost',
  'found',
  'near',
  'around',
  'from',
  'that',
  'this',
  'have',
  'has',
  'had',
  'item',
  'into',
  'inside',
]);

const COMPATIBLE_CATEGORY_GROUPS = [
  new Set(['electronics', 'accessories']),
  new Set(['bags', 'accessories', 'valuables']),
  new Set(['documents', 'valuables', 'bags']),
];

const MAX_GEMINI_CANDIDATES = 8;
const MIN_DETERMINISTIC_PREFILTER = 32;
const MIN_FINAL_MATCH_SCORE = 45;

function tokenize(text = '') {
  return Array.from(
    new Set(
      String(text)
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length >= 2 && !STOP_WORDS.has(token))
    )
  );
}

function computeTokenSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) {
    return { score: 0, shared: [] };
  }
  const setB = new Set(tokensB);
  const shared = tokensA.filter((token) => setB.has(token));
  const unionSize = new Set([...tokensA, ...tokensB]).size;
  const jaccard = unionSize > 0 ? shared.length / unionSize : 0;
  const overlapRatio = shared.length / Math.min(tokensA.length, tokensB.length);
  const score = Math.round(Math.min(100, (0.55 * overlapRatio + 0.45 * jaccard) * 100));
  return { score, shared };
}

function computeCategoryScore(catA, catB) {
  if (catA === catB) {
    return 100;
  }
  const isAdjacent = COMPATIBLE_CATEGORY_GROUPS.some(
    (group) => group.has(catA) && group.has(catB)
  );
  return isAdjacent ? 55 : 0;
}

function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function computeSpatialScore(locA, locB) {
  if (
    typeof locA?.lat === 'number' &&
    typeof locA?.lng === 'number' &&
    typeof locB?.lat === 'number' &&
    typeof locB?.lng === 'number'
  ) {
    const distanceKm = haversineDistanceKm(locA.lat, locA.lng, locB.lat, locB.lng);
    return {
      score: Math.round(100 * Math.exp(-distanceKm / 10)),
      sharedLocationTerms: [],
    };
  }

  const labelA = String(locA?.label || '').trim().toLowerCase();
  const labelB = String(locB?.label || '').trim().toLowerCase();
  if (!labelA || !labelB) {
    return { score: 35, sharedLocationTerms: [] };
  }
  if (labelA === labelB || labelA.includes(labelB) || labelB.includes(labelA)) {
    return { score: 95, sharedLocationTerms: [labelA] };
  }

  const tokensA = tokenize(labelA);
  const tokensB = tokenize(labelB);
  const { score, shared } = computeTokenSimilarity(tokensA, tokensB);
  return {
    score: shared.length > 0 ? Math.max(55, score) : 25,
    sharedLocationTerms: shared,
  };
}

function computeTemporalScore(lostOccurredAt, foundOccurredAt) {
  const lostTime = new Date(lostOccurredAt || 0).getTime();
  const foundTime = new Date(foundOccurredAt || 0).getTime();
  if (!Number.isFinite(lostTime) || !Number.isFinite(foundTime) || !lostTime || !foundTime) {
    return 50;
  }

  const diffHours = (foundTime - lostTime) / (1000 * 60 * 60);
  // Allow up to 24h clock/memory variance before penalizing "found before lost"
  if (diffHours < -24) {
    const daysEarly = Math.abs(diffHours) / 24;
    return Math.max(0, Math.round(35 * Math.exp(-daysEarly / 3)));
  }

  const absDays = Math.abs(diffHours) / 24;
  return Math.max(15, Math.round(100 * Math.exp(-absDays / 14)));
}

function computeDeterministicSignals(lostItem, foundItem) {
  const titleSim = computeTokenSimilarity(tokenize(lostItem.title), tokenize(foundItem.title));
  const combinedLost = tokenize(`${lostItem.title} ${lostItem.description}`);
  const combinedFound = tokenize(`${foundItem.title} ${foundItem.description}`);
  const descSim = computeTokenSimilarity(combinedLost, combinedFound);

  const semantic = Math.min(100, Math.round(0.45 * titleSim.score + 0.55 * descSim.score));
  const category = computeCategoryScore(lostItem.category, foundItem.category);
  const { score: spatial, sharedLocationTerms } = computeSpatialScore(
    lostItem.location,
    foundItem.location
  );
  const temporal = computeTemporalScore(lostItem.occurredAt, foundItem.occurredAt);

  const deterministicScore = Math.min(
    100,
    Math.max(0, Math.round(0.45 * semantic + 0.25 * category + 0.2 * spatial + 0.1 * temporal))
  );

  return {
    signals: { semantic, category, spatial, temporal },
    deterministicScore,
    sharedKeywords: descSim.shared,
    sharedLocationTerms,
  };
}

function buildFallbackRationale(lostItem, foundItem, evaluation) {
  const reasons = [];

  if (lostItem.category === foundItem.category) {
    reasons.push(`Both reports belong to the "${lostItem.category}" category.`);
  } else if (evaluation.signals.category > 0) {
    reasons.push(
      `The categories ("${lostItem.category}" and "${foundItem.category}") are closely related.`
    );
  }

  if (evaluation.sharedKeywords.length > 0) {
    reasons.push(
      `Shared descriptive keywords: ${evaluation.sharedKeywords.slice(0, 5).join(', ')}.`
    );
  }

  if (evaluation.sharedLocationTerms.length > 0) {
    reasons.push(
      `Both locations reference similar place terms (${evaluation.sharedLocationTerms
        .slice(0, 3)
        .join(', ')}).`
    );
  }

  if (evaluation.signals.temporal >= 70) {
    reasons.push('The reported dates are temporally consistent.');
  }

  if (reasons.length === 0) {
    reasons.push(
      'Matched based on combined category, description, location, and timing compatibility.'
    );
  }

  return reasons.join(' ');
}

function buildMatchDocId(lostItemId, foundItemId) {
  return `${lostItemId}__${foundItemId}`;
}

function serializeMatch(doc) {
  if (!doc) {
    return null;
  }
  return {
    id: doc.id,
    lostItemId: doc.lostItemId,
    foundItemId: doc.foundItemId,
    lostUserUid: doc.lostUserUid,
    foundUserUid: doc.foundUserUid,
    lostItem: doc.lostItemSnapshot || null,
    foundItem: doc.foundItemSnapshot || null,
    scores: doc.scores || { composite: 0 },
    aiRationale: doc.aiRationale || '',
    aiProvider: doc.aiProvider || 'deterministic-fallback',
    status: doc.status || 'suggested',
    verificationStatus: doc.verificationStatus || null,
    verificationConfidence: doc.verificationConfidence ?? null,
    createdAt: toIsoString(doc.createdAt),
    updatedAt: toIsoString(doc.updatedAt),
  };
}

/**
 * Compares a newly reported (or rescanned) Lost or Found item against active
 * items of the opposite type, scores pairs, obtains Gemini explanations, and
 * persists non-duplicate match records in Firestore `matchRequests`.
 */
export async function findAndSaveMatchesForItem(sourceItem) {
  if (!sourceItem || !sourceItem.id || !['lost', 'found'].includes(sourceItem.type)) {
    return [];
  }

  const oppositeCollection =
    sourceItem.type === 'lost' ? COLLECTIONS.FOUND_ITEMS : COLLECTIONS.LOST_ITEMS;
  const oppositeType = sourceItem.type === 'lost' ? 'found' : 'lost';

  const rawCandidates = await firestoreService.queryCollection(oppositeCollection, {
    orderByField: 'createdAt',
    orderDirection: 'desc',
    limit: 150,
  });

  const activeCandidates = rawCandidates
    .map((doc) => serializeItem(doc, oppositeType))
    .filter((candidate) => candidate.status !== 'archived' && candidate.status !== 'recovered');

  const preScored = activeCandidates
    .map((candidate) => {
      const lostItem = sourceItem.type === 'lost' ? sourceItem : candidate;
      const foundItem = sourceItem.type === 'found' ? sourceItem : candidate;
      const evaluation = computeDeterministicSignals(lostItem, foundItem);
      return { lostItem, foundItem, evaluation };
    })
    .filter(
      ({ evaluation }) =>
        evaluation.signals.category > 0 &&
        (evaluation.deterministicScore >= MIN_DETERMINISTIC_PREFILTER ||
          evaluation.signals.semantic >= 20)
    )
    .sort((a, b) => b.evaluation.deterministicScore - a.evaluation.deterministicScore)
    .slice(0, MAX_GEMINI_CANDIDATES);

  const createdMatches = [];

  for (const candidate of preScored) {
    const { lostItem, foundItem, evaluation } = candidate;
    const matchDocId = buildMatchDocId(lostItem.id, foundItem.id);

    // Prevent duplicate match records for the same Lost/Found item pair
    const existingMatch = await firestoreService.getDocumentById(
      COLLECTIONS.MATCH_REQUESTS,
      matchDocId
    );
    if (existingMatch) {
      continue;
    }

    const geminiResult = await analyzeMatchPair(lostItem, foundItem, evaluation.signals);

    const composite = geminiResult.usedGemini
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(0.65 * geminiResult.aiScore + 0.35 * evaluation.deterministicScore)
          )
        )
      : evaluation.deterministicScore;

    if (composite < MIN_FINAL_MATCH_SCORE) {
      continue;
    }

    const aiRationale =
      geminiResult.usedGemini && geminiResult.rationale
        ? geminiResult.rationale
        : buildFallbackRationale(lostItem, foundItem, evaluation);

    const matchRecord = {
      lostItemId: lostItem.id,
      foundItemId: foundItem.id,
      lostUserUid: lostItem.reporterUid,
      foundUserUid: foundItem.reporterUid,
      participantUids: Array.from(new Set([lostItem.reporterUid, foundItem.reporterUid])),
      lostItemSnapshot: lostItem,
      foundItemSnapshot: foundItem,
      scores: {
        semantic: evaluation.signals.semantic,
        category: evaluation.signals.category,
        spatial: evaluation.signals.spatial,
        temporal: evaluation.signals.temporal,
        ai: geminiResult.aiScore,
        composite,
      },
      aiRationale,
      aiProvider: geminiResult.usedGemini ? 'gemini' : 'deterministic-fallback',
      status: 'suggested',
    };

    await firestoreService.createDocument(COLLECTIONS.MATCH_REQUESTS, matchRecord, matchDocId);
    const persisted = await firestoreService.getDocumentById(
      COLLECTIONS.MATCH_REQUESTS,
      matchDocId
    );
    createdMatches.push(serializeMatch(persisted || { id: matchDocId, ...matchRecord }));

    try {
      const recipients = Array.from(new Set([lostItem.reporterUid, foundItem.reporterUid]));
      await Promise.all(
        recipients.map((recipientUid) =>
          createAndSendNotification({
            recipientUid,
            type: 'match_found',
            title: `Potential Match Found (${composite}%)`,
            message: `Detective AI matched lost "${lostItem.title}" with found "${foundItem.title}" (${composite}% confidence). Review it on your Dashboard.`,
            relatedItemId: recipientUid === lostItem.reporterUid ? lostItem.id : foundItem.id,
            relatedMatchId: matchDocId,
          })
        )
      );
    } catch (error) {
      console.warn('[Matching] Non-blocking match notification error:', error.message);
    }
  }

  return createdMatches;
}

/**
 * Lists matches involving the authenticated user (`lostUserUid` or `foundUserUid`).
 */
export async function listMatchesForUser(uid, query = {}) {
  const statusFilter = String(query.status || 'active').trim().toLowerCase();
  const page = Math.max(1, Number.parseInt(query.page || '1', 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit || '12', 10) || 12));

  const rawMatches = await firestoreService.queryCollection(COLLECTIONS.MATCH_REQUESTS, {
    filters: [{ field: 'participantUids', operator: 'array-contains', value: uid }],
    limit: 150,
  });

  const filtered = rawMatches
    .map(serializeMatch)
    .filter((match) => {
      if (match.lostUserUid !== uid && match.foundUserUid !== uid) {
        return false;
      }
      if (statusFilter === 'active') {
        return match.status !== 'dismissed';
      }
      if (statusFilter !== 'all') {
        return match.status === statusFilter;
      }
      return true;
    })
    .sort((a, b) => (b.scores?.composite || 0) - (a.scores?.composite || 0));

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * limit;

  return {
    matches: filtered.slice(startIndex, startIndex + limit),
    pagination: {
      page: safePage,
      limit,
      totalItems,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  };
}

/**
 * Fetches a single match only if the authenticated user owns either the lost or found item.
 */
export async function getMatchByIdForUser(matchId, uid) {
  const existing = await firestoreService.getDocumentById(COLLECTIONS.MATCH_REQUESTS, matchId);
  if (!existing) {
    throw new AppError('Match record not found.', 404);
  }

  if (existing.lostUserUid !== uid && existing.foundUserUid !== uid) {
    throw new AppError('You do not have permission to view this match.', 403);
  }

  return serializeMatch(existing);
}

/**
 * Dismisses a match involving the authenticated user.
 */
export async function dismissMatchForUser(matchId, uid) {
  const existing = await firestoreService.getDocumentById(COLLECTIONS.MATCH_REQUESTS, matchId);
  if (!existing) {
    throw new AppError('Match record not found.', 404);
  }

  if (existing.lostUserUid !== uid && existing.foundUserUid !== uid) {
    throw new AppError('You do not have permission to dismiss this match.', 403);
  }

  await firestoreService.updateDocument(COLLECTIONS.MATCH_REQUESTS, matchId, {
    status: 'dismissed',
  });
  const updated = await firestoreService.getDocumentById(COLLECTIONS.MATCH_REQUESTS, matchId);
  return serializeMatch(updated);
}

/**
 * Re-scans an existing item owned by the user against opposite-type items.
 */
export async function rescanItemMatchesForUser(type, itemId, uid) {
  const collectionName =
    type === 'lost'
      ? COLLECTIONS.LOST_ITEMS
      : type === 'found'
        ? COLLECTIONS.FOUND_ITEMS
        : null;

  if (!collectionName) {
    throw new AppError('Item type must be "lost" or "found".', 400);
  }

  const doc = await firestoreService.getDocumentById(collectionName, itemId);
  if (!doc) {
    throw new AppError('Item report not found.', 404);
  }

  if (doc.reporterUid !== uid) {
    throw new AppError('You can only scan matches for your own reported items.', 403);
  }

  const item = serializeItem(doc, type);
  return findAndSaveMatchesForItem(item);
}

/**
 * Removes match records referencing a deleted lost or found item.
 */
export async function deleteMatchesForItem(type, itemId) {
  const field = type === 'lost' ? 'lostItemId' : 'foundItemId';
  const linked = await firestoreService.queryCollection(COLLECTIONS.MATCH_REQUESTS, {
    filters: [{ field, operator: '==', value: itemId }],
    limit: 100,
  });

  await Promise.all(
    linked.map(async (match) => {
      await firestoreService.deleteDocument(COLLECTIONS.MATCH_REQUESTS, match.id);
      const challenge = await firestoreService.getDocumentById(
        COLLECTIONS.VERIFICATION_CHALLENGES,
        match.id
      );
      if (challenge) {
        await firestoreService.deleteDocument(COLLECTIONS.VERIFICATION_CHALLENGES, match.id);
      }
    })
  );
  return { deletedCount: linked.length };
}
