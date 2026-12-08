import { apiRequest } from './apiClient';

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  });

  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export const ITEM_CATEGORIES = [
  { value: 'electronics', label: 'Electronics' },
  { value: 'documents', label: 'Documents' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'bags', label: 'Bags' },
  { value: 'keys', label: 'Keys' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'valuables', label: 'Valuables' },
  { value: 'other', label: 'Other' },
];

export function fetchItems(params = {}) {
  return apiRequest(`/items${buildQueryString(params)}`);
}

export function fetchMyItems(params = {}, token) {
  return apiRequest(`/items/my${buildQueryString(params)}`, { token });
}

export function fetchItemById(type, id) {
  return apiRequest(`/items/${encodeURIComponent(type)}/${encodeURIComponent(id)}`);
}

export function createItem(payload, token) {
  return apiRequest('/items', {
    method: 'POST',
    body: payload,
    token,
  });
}

export function updateItem(type, id, payload, token) {
  return apiRequest(`/items/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
    token,
  });
}

export function deleteItem(type, id, token) {
  return apiRequest(`/items/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}
