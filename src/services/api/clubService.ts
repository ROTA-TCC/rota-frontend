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

/**
 * Cria/atualiza o desafio coletivo do clube. Ação separada da criação do
 * clube; somente o fundador (owner) pode definir. POST /clubs/:id/challenge
 */
export const createClubChallenge = async (
  clubId: string,
  data: {
    title?: string;
    description?: string;
    targetKm: number;
    startsAt?: string;
    endsAt?: string;
  },
) => {
  const response = await api.post(`/clubs/${clubId}/challenge`, data);
  return unwrap(response.data);
};

/** Adiciona um novo desafio coletivo (máx. 5, somente fundador). POST /clubs/:id/challenges */
export const addClubChallenge = async (
  clubId: string,
  data: { title?: string; description?: string; targetKm: number; startsAt?: string; endsAt?: string },
) => {
  const response = await api.post(`/clubs/${clubId}/challenges`, data);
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

/** Gera link/convite de compartilhamento. POST /clubs/:id/invite */
export const inviteClub = async (clubId: string) => {
  const response = await api.post(`/clubs/${clubId}/invite`);
  return unwrap(response.data);
};

/**
 * Envia capa ou logo do clube (multipart/form-data, campo "file"). Somente fundador.
 * POST /clubs/:id/logo  |  POST /clubs/:id/cover
 */
export const uploadClubImage = async (
  clubId: string,
  kind: 'logo' | 'cover',
  fileUri: string,
  options?: { mimeType?: string; fileName?: string },
): Promise<{ logoUrl?: string; coverUrl?: string }> => {
  const formData = new FormData();
  const type = options?.mimeType ?? 'image/jpeg';
  const ext = (options?.fileName?.split('.').pop() ?? fileUri.split('.').pop() ?? 'jpg').toLowerCase();
  const name = options?.fileName ?? `${kind}.${ext || 'jpg'}`;
  formData.append('file', { uri: fileUri, name, type } as any);
  const response = await api.post(`/clubs/${clubId}/${kind}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return unwrap(response.data);
};

export const listClubEvents = async (clubId: string, params?: { status?: string; limit?: number; offset?: number }) => {
  const response = await api.get(`/clubs/${clubId}/events`, { params });
  return unwrap(response.data);
};

export interface CreateClubEventInput {
  title: string;
  description?: string;
  startsAt: string;
  location?: string;
  distanceLabel?: string;
  /** Duração do treino em minutos. */
  durationMin?: number;
}

export const createClubEvent = async (clubId: string, data: CreateClubEventInput) => {
  const response = await api.post(`/clubs/${clubId}/events`, data);
  return unwrap(response.data);
};

export interface ClubEventAttendanceResult {
  eventId: string;
  attending: boolean;
  attendeesCount: number;
}

export const joinClubEvent = async (clubId: string, eventId: string): Promise<ClubEventAttendanceResult> => {
  const response = await api.post(`/clubs/${clubId}/events/${eventId}/attendance`);
  return unwrap(response.data);
};

export const leaveClubEvent = async (clubId: string, eventId: string): Promise<ClubEventAttendanceResult> => {
  const response = await api.delete(`/clubs/${clubId}/events/${eventId}/attendance`);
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