import api from './client';

const unwrap = (body: any) => body?.data ?? body ?? {};

export const listClubs = async (limit = 20, offset = 0) => {
  const response = await api.get('/clubs', { params: { limit, offset } });
  return unwrap(response.data);
};

export const getClub = async (clubId: string) => {
  const response = await api.get(`/clubs/${clubId}`);
  return unwrap(response.data);
};

export const createClub = async (data: any) => {
  const response = await api.post('/clubs', data);
  return unwrap(response.data);
};

export const joinClub = async (clubId: string) => {
  const response = await api.post(`/clubs/${clubId}/join`);
  return unwrap(response.data);
};

export const leaveClub = async (clubId: string) => {
  const response = await api.delete(`/clubs/${clubId}/join`);
  return unwrap(response.data);
};

export const listClubEvents = async (clubId: string, params?: { status?: string; limit?: number; offset?: number }) => {
  const response = await api.get(`/clubs/${clubId}/events`, { params });
  return unwrap(response.data);
};

export const createClubEvent = async (clubId: string, data: any) => {
  const response = await api.post(`/clubs/${clubId}/events`, data);
  return unwrap(response.data);
};

export const getClubLeaderboard = async (clubId: string, params?: { period?: string; limit?: number; offset?: number }) => {
  const response = await api.get(`/clubs/${clubId}/leaderboard`, { params });
  return unwrap(response.data);
};

export const getClubFeed = async (clubId: string, limit = 20, offset = 0) => {
  const response = await api.get(`/clubs/${clubId}/feed`, { params: { limit, offset } });
  return unwrap(response.data);
};

export const createClubPost = async (
  clubId: string,
  data: {
    content?: string;
    runId?: string;
    imageUrls?: string[];
    videoUrls?: string[];
  },
) => {
  const response = await api.post(`/clubs/${clubId}/posts`, data);
  return unwrap(response.data);
};