import api from './client';

const unwrap = (body: any) => body?.data ?? body ?? {};

export const getRanking = async (params?: { period?: string; limit?: number; offset?: number }) => {
  const response = await api.get('/ranking', { params });
  return unwrap(response.data);
};

export const getRankingEvolution = async (params?: { period?: string; history?: string }) => {
  const response = await api.get('/ranking/evolution', { params });
  return unwrap(response.data);
};

export const getRankingMe = async (params?: { period?: string }) => {
  const response = await api.get('/ranking/me', { params });
  return unwrap(response.data);
};

export const getRankingHistory = async (range: '4w' | '3m' = '4w') => {
  const response = await api.get('/ranking/history', { params: { range } });
  return unwrap(response.data);
};

export const getRankingSuggestions = async (params?: { period?: string }) => {
  const response = await api.get('/ranking/suggestions', { params });
  return unwrap(response.data);
};

export const getRankingPoints = async (limit = 20, offset = 0) => {
  const response = await api.get('/ranking/points', { params: { limit, offset } });
  return unwrap(response.data);
};