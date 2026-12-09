import api from './client';

const unwrap = (body: any) => body?.data ?? body ?? {};

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

const toMemberCount = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const count = Number(value);
  if (!Number.isFinite(count) || count < 0) return null;
  return Math.trunc(count);
};

const readListedMemberCount = (club: Record<string, unknown>): number | null =>
  toMemberCount(club.members) ?? toMemberCount(club.memberCount) ?? toMemberCount(club.totalMembers);

const readDetailedMemberCount = (club: unknown): number | null => {
  const value = asRecord(club);
  const stats = asRecord(value.stats);
  return (
    toMemberCount(stats.members) ??
    toMemberCount(value.members) ??
    toMemberCount(value.memberCount) ??
    toMemberCount(value.totalMembers)
  );
};

export const getClub = async (clubId: string) => {
  const response = await api.get(`/clubs/${clubId}`);
  return unwrap(response.data);
};

async function withRealMembers(club: unknown): Promise<unknown> {
  const value = asRecord(club);
  const id = typeof value.id === 'string' ? value.id.trim() : '';
  const listedMembers = readListedMemberCount(value);

  if (!id) return club;
  if (listedMembers !== null && listedMembers > 0) return { ...value, members: listedMembers };

  try {
    const detail = await getClub(id);
    const realMembers = readDetailedMemberCount(detail);
    if (realMembers !== null) return { ...value, members: realMembers };
  } catch {
    // Preserve the listed member count when club details are unavailable.
  }

  return listedMembers === null ? club : { ...value, members: listedMembers };
}

export const listClubs = async (limit = 20, offset = 0) => {
  const response = await api.get('/clubs', { params: { limit, offset } });
  const clubs = unwrap(response.data);
  if (!Array.isArray(clubs)) return clubs;
  return Promise.all(clubs.map((club) => withRealMembers(club)));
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