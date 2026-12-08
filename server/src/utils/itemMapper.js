export function toIsoString(value) {
  if (!value) {
    return null;
  }
  if (typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function serializeItem(doc, fallbackType = null) {
  if (!doc) {
    return null;
  }
  return {
    id: doc.id,
    type: doc.type || fallbackType,
    reporterUid: doc.reporterUid,
    status: doc.status || 'open',
    title: doc.title,
    category: doc.category,
    description: doc.description,
    occurredAt: toIsoString(doc.occurredAt),
    location: {
      label: doc.location?.label || '',
      lat: doc.location?.lat ?? null,
      lng: doc.location?.lng ?? null,
    },
    images: Array.isArray(doc.images) ? doc.images : [],
    createdAt: toIsoString(doc.createdAt),
    updatedAt: toIsoString(doc.updatedAt),
  };
}
