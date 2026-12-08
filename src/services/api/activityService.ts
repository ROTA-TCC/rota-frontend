import api from './client';
import { CreateRunDto } from '@ROTA-TCC/types/runs';
import type { RunType } from '@/constants/runTypes';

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

/** Frequência cardíaca real registrada nos últimos `days` dias (média por atividade). */
export const getHeartRateRuns = async (days = 7) => {
  const response = await api.get('/activities/heart-rate/runs', { params: { days } });
  return unwrap(response.data);
};

export const createActivityRun = async (data: {
  startTime: string;
  endTime: string;
  durationSeconds: number;
  distanceMeters: number;
  calories?: number;
  type?: RunType;
}) => {
  const response = await api.post('/activities/runs', data);
  return unwrap(response.data);
};

export const createGoal = async (data: {
  scope?: 'ALL' | 'RUN';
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