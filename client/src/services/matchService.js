import { apiRequest } from './apiClient';

export function fetchMyMatches({ status = 'active', page = 1, limit = 12 } = {}, token) {
  const params = new URLSearchParams({
    status,
    page: String(page),
    limit: String(limit),
  });
  return apiRequest(`/matches?${params.toString()}`, { token });
}

export function fetchMatchById(matchId, token) {
  return apiRequest(`/matches/${encodeURIComponent(matchId)}`, { token });
}

export function rescanItemMatches(type, itemId, token) {
  return apiRequest(`/matches/rescan/${encodeURIComponent(type)}/${encodeURIComponent(itemId)}`, {
    method: 'POST',
    token,
  });
}

export function dismissMatch(matchId, token) {
  return apiRequest(`/matches/${encodeURIComponent(matchId)}/dismiss`, {
    method: 'POST',
    token,
  });
}
