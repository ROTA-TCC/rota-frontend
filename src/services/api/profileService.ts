import api from './client';
import { env } from '@/config/env';
import { UpdateProfileDto } from '@ROTA-TCC/types/profile';

export const resolveAvatarUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  if (/^(https?:|data:|file:)/i.test(url)) return url;
  const base = env.apiUrl.replace(/\/$/, '');
  return url.startsWith('/') ? `${base}${url}` : `${base}/${url}`;
};

export interface ProfileMeResponse {
  user: {
    id: string;
    alias: string;
    email?: string;
    plan: string;
    createdAt: string | Date;
  };
  profile: {
    avatarUrl: string | null;
    bio: string | null;
    peso: number | null;
    altura: number | null;
    idade: number | null;
    nivelDificuldade: string | null;
    fullName: string | null;
    phone: string | null;
    latitude: number | null;
    longitude: number | null;
    hideoutRadius: number | null;
  };
  stats: {
    posts: number;
    runs: number;
    followers: number;
    following: number;
    likesReceived: number;
  };
}

const unwrap = (body: any) => body?.data ?? body ?? {};

export const getMe = async (): Promise<ProfileMeResponse> => {
  const response = await api.get('/profile');
  return unwrap(response.data) as ProfileMeResponse;
};

export const updateProfile = async (data: UpdateProfileDto): Promise<void> => {
  await api.patch('/profile', data);
};

export const deleteAccount = async (): Promise<void> => {
  await api.delete('/profile');
};

export const uploadAvatar = async (fileUri: string): Promise<{ avatarUrl: string }> => {
  const formData = new FormData();
  formData.append('file', {
    uri: fileUri,
    name: 'avatar.jpg',
    type: 'image/jpeg',
  } as any);

  const response = await api.post('/profile/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return unwrap(response.data) as { avatarUrl: string };
};