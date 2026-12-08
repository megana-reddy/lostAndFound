import AppError from './AppError.js';

export const ITEM_TYPES = Object.freeze(['lost', 'found']);

export const ITEM_CATEGORIES = Object.freeze([
  'electronics',
  'documents',
  'accessories',
  'bags',
  'keys',
  'clothing',
  'valuables',
  'other',
]);

export const ITEM_STATUSES = Object.freeze(['open', 'archived']);

function parseOptionalNumber(value, fieldName, min, max) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new AppError(`${fieldName} must be a valid number between ${min} and ${max}.`, 400);
  }
  return num;
}

export function validateItemType(type) {
  const normalized = String(type || '').trim().toLowerCase();
  if (!ITEM_TYPES.includes(normalized)) {
    throw new AppError('Item type must be either "lost" or "found".', 400);
  }
  return normalized;
}

/**
 * Validates and normalizes payload fields for creating a lost or found item.
 */
export function validateCreateItemPayload(body = {}) {
  const type = validateItemType(body.type);

  const title = String(body.title || '').trim();
  if (title.length < 2 || title.length > 120) {
    throw new AppError('Item name must be between 2 and 120 characters.', 400);
  }

  const category = String(body.category || '').trim().toLowerCase();
  if (!ITEM_CATEGORIES.includes(category)) {
    throw new AppError(
      `Category must be one of: ${ITEM_CATEGORIES.join(', ')}.`,
      400
    );
  }

  const description = String(body.description || '').trim();
  if (description.length < 10 || description.length > 2000) {
    throw new AppError('Description must be between 10 and 2000 characters.', 400);
  }

  const rawDate = body.occurredAt;
  if (!rawDate) {
    throw new AppError(`Date ${type} is required.`, 400);
  }
  const occurredAtDate = new Date(rawDate);
  if (Number.isNaN(occurredAtDate.getTime())) {
    throw new AppError(`Date ${type} must be a valid date/time.`, 400);
  }

  const locationLabel = String(body.locationLabel || '').trim();
  if (locationLabel.length < 2 || locationLabel.length > 200) {
    throw new AppError(`Location ${type} must be between 2 and 200 characters.`, 400);
  }

  const lat = parseOptionalNumber(body.lat, 'Latitude', -90, 90);
  const lng = parseOptionalNumber(body.lng, 'Longitude', -180, 180);

  return {
    type,
    title,
    category,
    description,
    occurredAtDate,
    locationLabel,
    lat,
    lng,
  };
}

/**
 * Validates partial update payload for an existing lost or found item.
 */
export function validateUpdateItemPayload(body = {}, existingType) {
  const updates = {};

  if (body.title !== undefined) {
    const title = String(body.title).trim();
    if (title.length < 2 || title.length > 120) {
      throw new AppError('Item name must be between 2 and 120 characters.', 400);
    }
    updates.title = title;
  }

  if (body.category !== undefined) {
    const category = String(body.category).trim().toLowerCase();
    if (!ITEM_CATEGORIES.includes(category)) {
      throw new AppError(
        `Category must be one of: ${ITEM_CATEGORIES.join(', ')}.`,
        400
      );
    }
    updates.category = category;
  }

  if (body.description !== undefined) {
    const description = String(body.description).trim();
    if (description.length < 10 || description.length > 2000) {
      throw new AppError('Description must be between 10 and 2000 characters.', 400);
    }
    updates.description = description;
  }

  if (body.occurredAt !== undefined) {
    const occurredAtDate = new Date(body.occurredAt);
    if (Number.isNaN(occurredAtDate.getTime())) {
      throw new AppError(`Date ${existingType} must be a valid date/time.`, 400);
    }
    updates.occurredAtDate = occurredAtDate;
  }

  if (body.locationLabel !== undefined) {
    const locationLabel = String(body.locationLabel).trim();
    if (locationLabel.length < 2 || locationLabel.length > 200) {
      throw new AppError(
        `Location ${existingType} must be between 2 and 200 characters.`,
        400
      );
    }
    updates.locationLabel = locationLabel;
  }

  if (body.status !== undefined) {
    const status = String(body.status).trim().toLowerCase();
    if (!ITEM_STATUSES.includes(status)) {
      throw new AppError(`Status must be one of: ${ITEM_STATUSES.join(', ')}.`, 400);
    }
    updates.status = status;
  }

  if (body.lat !== undefined) {
    updates.lat = parseOptionalNumber(body.lat, 'Latitude', -90, 90);
  }
  if (body.lng !== undefined) {
    updates.lng = parseOptionalNumber(body.lng, 'Longitude', -180, 180);
  }

  if (body.removeImage === true || body.removeImage === 'true') {
    updates.removeImage = true;
  }

  return updates;
}
