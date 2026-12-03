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
  replyCount?: number;
  viewer: {
    isAuthor: boolean;
    liked?: boolean;
  };
}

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
}
