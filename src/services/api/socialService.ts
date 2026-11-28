import api from './client';

const unwrap = (body: any) => body?.data ?? body ?? {};

export const getFeed = async (params?: { scope?: string; limit?: number; offset?: number }) => {
  const response = await api.get('/feed', { params });
  return unwrap(response.data);
};

export const getPost = async (postId: string) => {
  const response = await api.get(`/posts/${postId}`);
  return unwrap(response.data);
};

export const createPost = async (data: { content?: string; runId?: string }) => {
  const response = await api.post('/posts', data);
  return unwrap(response.data);
};

export const updatePost = async (postId: string, data: { content?: string; runId?: string }) => {
  const response = await api.patch(`/posts/${postId}`, data);
  return unwrap(response.data);
};

export const deletePost = async (postId: string) => {
  const response = await api.delete(`/posts/${postId}`);
  return unwrap(response.data);
};

export const toggleLike = async (postId: string) => {
  const response = await api.post(`/posts/${postId}/like`);
  return unwrap(response.data);
};

export const toggleSave = async (postId: string) => {
  const response = await api.post(`/posts/${postId}/save`);
  return unwrap(response.data);
};

export const createComment = async (postId: string, content: string) => {
  const response = await api.post(`/posts/${postId}/comments`, { content });
  return unwrap(response.data);
};

export const listComments = async (postId: string, limit = 20, offset = 0) => {
  const response = await api.get(`/posts/${postId}/comments`, { params: { limit, offset } });
  return unwrap(response.data);
};

export const getSaved = async (limit = 20, offset = 0) => {
  const response = await api.get('/saved', { params: { limit, offset } });
  return unwrap(response.data);
};

export const getPublicProfile = async (userId: string) => {
  const response = await api.get(`/profiles/${userId}`);
  return unwrap(response.data);
};

export const listProfilePosts = async (userId: string, limit = 20, offset = 0) => {
  const response = await api.get(`/profiles/${userId}/posts`, { params: { limit, offset } });
  return unwrap(response.data);
};

export const toggleFollow = async (userId: string) => {
  const response = await api.post(`/profiles/${userId}/follow`);
  return unwrap(response.data);
};

export const unfollow = async (userId: string) => {
  const response = await api.delete(`/profiles/${userId}/follow`);
  return unwrap(response.data);
};