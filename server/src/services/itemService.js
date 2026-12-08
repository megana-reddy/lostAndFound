import { Timestamp } from 'firebase-admin/firestore';
import firestoreService, { COLLECTIONS } from './firestoreService.js';
import { deleteItemImage, uploadItemImage } from './mediaService.js';
import { deleteMatchesForItem, findAndSaveMatchesForItem } from './matchingService.js';
import AppError from '../utils/AppError.js';
import { serializeItem } from '../utils/itemMapper.js';
import {
  ITEM_CATEGORIES,
  validateCreateItemPayload,
  validateItemType,
  validateUpdateItemPayload,
} from '../utils/itemValidation.js';

function getCollectionForType(type) {
  const normalizedType = validateItemType(type);
  return normalizedType === 'lost' ? COLLECTIONS.LOST_ITEMS : COLLECTIONS.FOUND_ITEMS;
}

function buildSearchKeywords({ title, category, description, locationLabel }) {
  const raw = `${title} ${category} ${description} ${locationLabel}`.toLowerCase();
  const tokens = raw.split(/[^a-z0-9]+/).filter((token) => token.length >= 2);
  return Array.from(new Set(tokens));
}

function matchesFilters(item, { category, q, location, date, dateFrom, dateTo }) {
  if (item.status === 'archived') {
    return false;
  }

  if (category && category !== 'all' && item.category !== category) {
    return false;
  }

  if (q) {
    const queryLower = q.toLowerCase();
    const inTitle = item.title?.toLowerCase().includes(queryLower);
    const inDesc = item.description?.toLowerCase().includes(queryLower);
    if (!inTitle && !inDesc) {
      return false;
    }
  }

  if (location) {
    const locationLower = location.toLowerCase();
    const inLocation = item.location?.label?.toLowerCase().includes(locationLower);
    if (!inLocation) {
      return false;
    }
  }

  if (date) {
    const itemDay = item.occurredAt ? item.occurredAt.slice(0, 10) : '';
    if (itemDay !== date) {
      return false;
    }
  }

  if (dateFrom) {
    const fromTime = new Date(dateFrom).getTime();
    const itemTime = item.occurredAt ? new Date(item.occurredAt).getTime() : 0;
    if (Number.isFinite(fromTime) && itemTime < fromTime) {
      return false;
    }
  }

  if (dateTo) {
    const toDate = new Date(dateTo);
    toDate.setUTCHours(23, 59, 59, 999);
    const toTime = toDate.getTime();
    const itemTime = item.occurredAt ? new Date(item.occurredAt).getTime() : 0;
    if (Number.isFinite(toTime) && itemTime > toTime) {
      return false;
    }
  }

  return true;
}

function sortByNewest(a, b) {
  const timeA = new Date(a.createdAt || a.occurredAt || 0).getTime();
  const timeB = new Date(b.createdAt || b.occurredAt || 0).getTime();
  return timeB - timeA;
}

/**
 * Creates a new lost or found item in Cloud Firestore (`lostItems` or `foundItems`).
 */
export async function createItem({ body, file, reporterUid }) {
  const validated = validateCreateItemPayload(body);
  const collectionName = getCollectionForType(validated.type);

  const uploadedImage = await uploadItemImage(file, validated.title);
  const images = uploadedImage ? [uploadedImage] : [];

  const itemDocument = {
    type: validated.type,
    reporterUid,
    status: 'open',
    title: validated.title,
    category: validated.category,
    description: validated.description,
    occurredAt: Timestamp.fromDate(validated.occurredAtDate),
    location: {
      label: validated.locationLabel,
      lat: validated.lat,
      lng: validated.lng,
    },
    images,
    searchKeywords: buildSearchKeywords({
      title: validated.title,
      category: validated.category,
      description: validated.description,
      locationLabel: validated.locationLabel,
    }),
  };

  const created = await firestoreService.createDocument(collectionName, itemDocument);
  const persisted = await firestoreService.getDocumentById(collectionName, created.id);
  const serialized = serializeItem(persisted || created, validated.type);

  let matchesCreated = 0;
  try {
    const newMatches = await findAndSaveMatchesForItem(serialized);
    matchesCreated = newMatches.length;
  } catch (error) {
    console.warn('[Matching] Non-blocking match run failed after item creation:', error.message);
  }

  return {
    item: serialized,
    matchesCreated,
  };
}

/**
 * Lists and filters lost/found items with pagination.
 */
export async function listItems(query = {}, reporterUid = null) {
  const rawType = String(query.type || 'all').trim().toLowerCase();
  if (!['all', 'lost', 'found'].includes(rawType)) {
    throw new AppError('Filter type must be "all", "lost", or "found".', 400);
  }

  const rawCategory = String(query.category || 'all').trim().toLowerCase();
  if (rawCategory !== 'all' && !ITEM_CATEGORIES.includes(rawCategory)) {
    throw new AppError('Invalid category filter.', 400);
  }

  const page = Math.max(1, Number.parseInt(query.page || '1', 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit || '9', 10) || 9));

  const filters = reporterUid
    ? [{ field: 'reporterUid', operator: '==', value: reporterUid }]
    : [];

  const queryOptions = reporterUid
    ? { filters, limit: 200 }
    : { orderByField: 'createdAt', orderDirection: 'desc', limit: 200 };

  const tasks = [];
  if (rawType === 'all' || rawType === 'lost') {
    tasks.push(
      firestoreService
        .queryCollection(COLLECTIONS.LOST_ITEMS, queryOptions)
        .then((docs) => docs.map((doc) => serializeItem(doc, 'lost')))
    );
  }
  if (rawType === 'all' || rawType === 'found') {
    tasks.push(
      firestoreService
        .queryCollection(COLLECTIONS.FOUND_ITEMS, queryOptions)
        .then((docs) => docs.map((doc) => serializeItem(doc, 'found')))
    );
  }

  const results = (await Promise.all(tasks)).flat();

  const filterCriteria = {
    category: rawCategory,
    q: String(query.q || '').trim(),
    location: String(query.location || '').trim(),
    date: String(query.date || '').trim(),
    dateFrom: String(query.dateFrom || '').trim(),
    dateTo: String(query.dateTo || '').trim(),
  };

  const filtered = results
    .filter((item) => matchesFilters(item, filterCriteria))
    .sort(sortByNewest);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * limit;
  const paginatedItems = filtered.slice(startIndex, startIndex + limit);

  return {
    items: paginatedItems,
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
 * Fetches a single lost or found item by type and Firestore document ID.
 */
export async function getItemById(type, id) {
  const normalizedType = validateItemType(type);
  const collectionName = getCollectionForType(normalizedType);
  const existing = await firestoreService.getDocumentById(collectionName, id);

  if (!existing) {
    throw new AppError('Item report not found.', 404);
  }

  return serializeItem(existing, normalizedType);
}

/**
 * Updates an item report owned by the authenticated user.
 */
export async function updateItem({ type, id, body, file, requesterUid }) {
  const normalizedType = validateItemType(type);
  const collectionName = getCollectionForType(normalizedType);
  const existing = await firestoreService.getDocumentById(collectionName, id);

  if (!existing) {
    throw new AppError('Item report not found.', 404);
  }

  if (existing.reporterUid !== requesterUid) {
    throw new AppError('You do not have permission to update this item report.', 403);
  }

  const validated = validateUpdateItemPayload(body, normalizedType);
  const updateFields = {};

  if (validated.title !== undefined) updateFields.title = validated.title;
  if (validated.category !== undefined) updateFields.category = validated.category;
  if (validated.description !== undefined) updateFields.description = validated.description;
  if (validated.status !== undefined) updateFields.status = validated.status;
  if (validated.occurredAtDate !== undefined) {
    updateFields.occurredAt = Timestamp.fromDate(validated.occurredAtDate);
  }

  if (
    validated.locationLabel !== undefined ||
    validated.lat !== undefined ||
    validated.lng !== undefined
  ) {
    updateFields.location = {
      label: validated.locationLabel ?? existing.location?.label ?? '',
      lat: validated.lat !== undefined ? validated.lat : (existing.location?.lat ?? null),
      lng: validated.lng !== undefined ? validated.lng : (existing.location?.lng ?? null),
    };
  }

  const existingImages = Array.isArray(existing.images) ? existing.images : [];
  if (file) {
    const newImage = await uploadItemImage(file, validated.title || existing.title);
    for (const oldImg of existingImages) {
      await deleteItemImage(oldImg.publicId);
    }
    updateFields.images = [newImage];
  } else if (validated.removeImage) {
    for (const oldImg of existingImages) {
      await deleteItemImage(oldImg.publicId);
    }
    updateFields.images = [];
  }

  if (Object.keys(updateFields).length === 0) {
    throw new AppError('No valid fields provided for update.', 400);
  }

  updateFields.searchKeywords = buildSearchKeywords({
    title: updateFields.title ?? existing.title,
    category: updateFields.category ?? existing.category,
    description: updateFields.description ?? existing.description,
    locationLabel: updateFields.location?.label ?? existing.location?.label ?? '',
  });

  await firestoreService.updateDocument(collectionName, id, updateFields);
  const updated = await firestoreService.getDocumentById(collectionName, id);
  return serializeItem(updated, normalizedType);
}

/**
 * Deletes an item report owned by the authenticated user.
 */
export async function deleteItem({ type, id, requesterUid }) {
  const normalizedType = validateItemType(type);
  const collectionName = getCollectionForType(normalizedType);
  const existing = await firestoreService.getDocumentById(collectionName, id);

  if (!existing) {
    throw new AppError('Item report not found.', 404);
  }

  if (existing.reporterUid !== requesterUid) {
    throw new AppError('You do not have permission to delete this item report.', 403);
  }

  const existingImages = Array.isArray(existing.images) ? existing.images : [];
  for (const img of existingImages) {
    await deleteItemImage(img.publicId);
  }

  await firestoreService.deleteDocument(collectionName, id);
  try {
    await deleteMatchesForItem(normalizedType, id);
  } catch (error) {
    console.warn('[Matching] Non-blocking cleanup after item delete failed:', error.message);
  }
  return { deleted: true, id, type: normalizedType };
}
