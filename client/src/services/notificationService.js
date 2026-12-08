import { apiRequest } from './apiClient';

export function fetchMyNotifications({ limit = 25, unreadOnly = false } = {}, token) {
  const params = new URLSearchParams({
    limit: String(limit),
    ...(unreadOnly ? { unreadOnly: 'true' } : {}),
  });
  return apiRequest(`/notifications?${params.toString()}`, { token });
}

export function markNotificationAsRead(notificationId, token) {
  return apiRequest(`/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
    token,
  });
}

export function markAllNotificationsAsRead(token) {
  return apiRequest('/notifications/read-all', {
    method: 'PATCH',
    token,
  });
}
