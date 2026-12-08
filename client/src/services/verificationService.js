import { apiRequest } from './apiClient';

export function initiateVerificationChallenge(matchId, token) {
  return apiRequest(`/verification/${encodeURIComponent(matchId)}/challenge`, {
    method: 'POST',
    token,
  });
}

export function fetchVerificationChallenge(matchId, token) {
  return apiRequest(`/verification/${encodeURIComponent(matchId)}`, {
    token,
  });
}

export function submitVerificationAnswers(matchId, answers, token) {
  return apiRequest(`/verification/${encodeURIComponent(matchId)}/submit`, {
    method: 'POST',
    body: JSON.stringify({ answers }),
    token,
  });
}

export function confirmVerificationDecision(matchId, decision, note, token) {
  return apiRequest(`/verification/${encodeURIComponent(matchId)}/confirm`, {
    method: 'POST',
    body: JSON.stringify({ decision, note }),
    token,
  });
}
