import api from './client';

const unwrap = (body: any) => body?.data ?? body ?? {};

export const getMedals = async () => {
  const response = await api.get('/achievements/medals');
  return unwrap(response.data);
};

export const getChallenges = async () => {
  const response = await api.get('/achievements/challenges');
  return unwrap(response.data);
};

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  todayActive: boolean;
}

export const getStreak = async (): Promise<StreakInfo> => {
  const response = await api.get('/achievements/streak');
  const data = unwrap(response.data);
  return {
    currentStreak: Number(data?.currentStreak ?? 0),
    longestStreak: Number(data?.longestStreak ?? 0),
    lastActivityDate: data?.lastActivityDate ?? null,
    todayActive: Boolean(data?.todayActive ?? false),
  };
};