import api from './client';
import { CreateRunDto } from '@ROTA-TCC/types/runs';

const unwrap = (body: any) => body?.data ?? body ?? {};

export const getDailySummary = async () => {
  const response = await api.get('/activities/daily');
  return unwrap(response.data);
};

export const getActivitiesSummary = async () => {
  const response = await api.get('/activities/summary');
  return unwrap(response.data);
};

export const listRuns = async (limit = 20, offset = 0) => {
  const response = await api.get('/activities/runs', { params: { limit, offset } });
  return unwrap(response.data);
};

export const listCycling = async (limit = 20, offset = 0) => {
  const response = await api.get('/activities/cycling', { params: { limit, offset } });
  return unwrap(response.data);
};

export const createActivityRun = async (data: {
  startTime: string;
  endTime: string;
  durationSeconds: number;
  distanceMeters: number;
  calories?: number;
}) => {
  const response = await api.post('/activities/runs', data);
  return unwrap(response.data);
};

export const createActivityCycling = async (data: {
  startTime: string;
  endTime: string;
  durationSeconds: number;
  distanceMeters: number;
  calories?: number;
}) => {
  const response = await api.post('/activities/cycling', data);
  return unwrap(response.data);
};

export const createGoal = async (data: {
  scope?: 'ALL' | 'RUN' | 'BIKE';
  period?: 'WEEK' | 'MONTH';
  targetWorkouts: number;
  startsAt?: string;
  endsAt?: string;
}) => {
  const response = await api.post('/goals', data);
  return unwrap(response.data);
};

export const getGoalProgress = async (params?: { scope?: string; period?: string }) => {
  const response = await api.get('/goals/progress', { params });
  return unwrap(response.data);
};