import type { RunType } from '@/constants/runTypes';

export interface ActivityAuthor {
  id?: string;
  name: string;
  avatarUrl: string;
  verified?: boolean;
}

export interface ActivityStat {
  id: string;
  label: string;
  value: string;
}

export interface ActivityChallenge {
  title: string;
  progress: string;
  badgeLabel: string;
  actionLabel: string;
}

export interface ActivityKudos {
  count: number;
  avatarUrls: string[];
}

export interface ActivityCommentAuthor {
  id: string;
  alias: string;
  avatarUrl: string | null;
}

export interface ActivityComment {
  id: string;
  postId: string;
  parentId?: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: ActivityCommentAuthor;
  likes?: number;
  isPostAuthor?: boolean;
  replyCount?: number;
  viewer: {
    isAuthor: boolean;
    liked?: boolean;
  };
}

export type ActivitySport = RunType;

export interface ActivityPost {
  id: string;
  author: ActivityAuthor;
  timeLabel: string;
  location?: string;
  title: string;
  stats: ActivityStat[];
  achievements?: number;
  challenge?: ActivityChallenge;
  imageUrls: string[];
  videoUrls: string[];
  kudos: ActivityKudos;
  comments: number;
  isOwn?: boolean;
  likedByViewer?: boolean;
  savedByViewer?: boolean;
  /** Data de criação usada para filtrar estatísticas por período. */
  createdAt?: string;
  /** Esporte vinculado à atividade da publicação, quando existir. */
  sportType?: ActivitySport;
  /** Distância da atividade em km, quando existir. */
  distanceKm?: number;
  /** Duração da atividade em segundos, quando existir. */
  durationSeconds?: number;
}
