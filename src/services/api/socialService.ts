import api from './client';

const unwrap = (body: any) => body?.data ?? body ?? {};

export interface CreatePostInput {
  content?: string;
  runId?: string;
  imageUrls?: string[];
  videoUrls?: string[];
}

export interface PostMediaUpload {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
}

export type PostImageUpload = PostMediaUpload;
export type PostVideoUpload = PostMediaUpload;

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  m4v: 'video/x-m4v',
  mov: 'video/quicktime',
  webm: 'video/webm',
};

const inferMimeType = (media: PostMediaUpload) => {
  if (media.mimeType) return media.mimeType;
  const extension = media.fileName?.split('.').pop()?.toLowerCase();
  return (extension && MIME_BY_EXTENSION[extension]) || 'image/jpeg';
};

const inferFileName = (media: PostMediaUpload, index: number) => {
  if (media.fileName) return media.fileName;
  const extension = inferMimeType(media).split('/').pop() ?? 'jpg';
  return `post-${Date.now()}-${index}.${extension}`;
};

const uploadPostMedia = async (
  endpoint: string,
  media: PostMediaUpload[]
): Promise<{ urls: string[] }> => {
  const formData = new FormData();

  media.forEach((item, index) => {
    formData.append('files', {
      uri: item.uri,
      name: inferFileName(item, index),
      type: inferMimeType(item),
    } as any);
  });

  const response = await api.post(endpoint, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  const data = unwrap(response.data);
  return { urls: Array.isArray(data?.urls) ? data.urls : [] };
};

export const getFeed = async (params?: { scope?: string; limit?: number; offset?: number }) => {
  const response = await api.get('/feed', { params });
  return unwrap(response.data);
};

export const getPost = async (postId: string) => {
  const response = await api.get(`/posts/${postId}`);
  return unwrap(response.data);
};

export const uploadPostImages = (images: PostImageUpload[]) =>
  uploadPostMedia('/posts/images', images);

export const uploadPostVideos = (videos: PostVideoUpload[]) =>
  uploadPostMedia('/posts/videos', videos);

export const createPost = async (data: CreatePostInput) => {
  const response = await api.post('/posts', data);
  return unwrap(response.data);
};

export const updatePost = async (postId: string, data: CreatePostInput) => {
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

export const toggleCommentLike = async (commentId: string) => {
  const response = await api.post(`/comments/${commentId}/like`);
  return unwrap(response.data);
};

export const createComment = async (
  postId: string,
  content: string,
  parentId?: string,
) => {
  const response = await api.post(`/posts/${postId}/comments`, {
    content,
    parentId,
  });
  return unwrap(response.data);
};

export const listComments = async (
  postId: string,
  limit = 20,
  offset = 0,
  sort?: 'relevant' | 'newest',
) => {
  const response = await api.get(`/posts/${postId}/comments`, {
    params: { limit, offset, ...(sort ? { sort } : {}) },
  });
  return unwrap(response.data);
};

export const updateComment = async (commentId: string, content: string) => {
  const response = await api.patch(`/comments/${commentId}`, { content });
  return unwrap(response.data);
};

export const deleteComment = async (commentId: string) => {
  const response = await api.delete(`/comments/${commentId}`);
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

export interface ConnectionProfile {
  id: string;
  alias: string;
  avatarUrl: string | null;
  followedAt: string;
}

export const listFollowers = async (
  userId: string,
  limit = 50,
  offset = 0,
): Promise<ConnectionProfile[]> => {
  const response = await api.get(`/profiles/${userId}/followers`, {
    params: { limit, offset },
  });
  const data = unwrap(response.data);
  return Array.isArray(data) ? data : data?.items ?? [];
};

export const listFollowing = async (
  userId: string,
  limit = 50,
  offset = 0,
): Promise<ConnectionProfile[]> => {
  const response = await api.get(`/profiles/${userId}/following`, {
    params: { limit, offset },
  });
  const data = unwrap(response.data);
  return Array.isArray(data) ? data : data?.items ?? [];
};
