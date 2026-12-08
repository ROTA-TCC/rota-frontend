import api from './client';

const unwrap = (body: any) => body?.data ?? body ?? {};

export type RankingPeriod = 'week' | 'month' | 'year' | 'all';
export type RankingComparison = 'day' | 'week' | 'month' | 'period';
export type RankingCategory = 'all' | 'friends' | 'age' | 'gender';
export type RankingDirection = 'up' | 'down' | 'same' | 'new';

export interface RankingMember {
  rank: number;
  userId: string;
  alias: string;
  avatarUrl: string | null;
  points: number;
  positionLabel: string;
  previousRank?: number | null;
  positionDelta?: number | null;
  direction?: RankingDirection;
}

export interface RankingLeaderboard {
  period: RankingPeriod;
  compare: RankingComparison;
  since: string | null;
  comparisonSince: string;
  category: RankingCategory;
  members: RankingMember[];
}

export interface RankingChanges {
  period: RankingPeriod;
  compare: RankingComparison;
  since: string;
  up: RankingMember[];
  down: RankingMember[];
}

export interface RankingMe {
  period: RankingPeriod;
  comparisonSince: string;
  me: RankingMember;
  rivals: {
    ahead: RankingMember | null;
    behind: RankingMember | null;
  };
}

export const getRanking = async (params?: {
  period?: RankingPeriod;
  compare?: RankingComparison;
  category?: RankingCategory;
  search?: string;
  /** Restringe o ranking aos membros de um clube. */
  clubId?: string;
  limit?: number;
  offset?: number;
}): Promise<RankingLeaderboard> => {
  const response = await api.get('/ranking', { params });
  return unwrap(response.data);
};

export const getRankingChanges = async (params?: {
  period?: RankingPeriod;
  compare?: RankingComparison;
  limit?: number;
}): Promise<RankingChanges> => {
  const response = await api.get('/ranking/changes', { params });
  return unwrap(response.data);
};

export const getRankingEvolution = async (params?: { period?: string; history?: string }) => {
  const response = await api.get('/ranking/evolution', { params });
  return unwrap(response.data);
};

export const getRankingMe = async (params?: { period?: RankingPeriod }): Promise<RankingMe> => {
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
