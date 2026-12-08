import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter as useExpoRouter } from 'expo-router';
import { useSocialColors, type SocialPalette } from '@/constants/socialTheme';
import type { ActivityPost } from '@/types/social';
import { deletePost, toggleLike, toggleSave } from '@/services/api/socialService';
import { PostVideo } from './PostVideo';
import { PostOptionsSheet } from './PostOptionsSheet';
import { CommentsSheet } from './CommentsSheet';
import { HexBadge } from '@/components/ui/HexBadge';
import {
  BookmarkIcon,
  CommentIcon,
  HeartIcon,
  MoreIcon,
  ShareIcon,
  TrophyIcon,
  VerifiedIcon,
} from './icons';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';
import { useFeedback } from '@/providers/FeedbackProvider';

interface ActivityPostCardProps {
  post: ActivityPost;
  onAuthorPress?: () => void;
  onChallengePress?: () => void;
  onCommentPress?: () => void;
  onPostPress?: () => void;
  onSharePress?: () => void;
  onDeleted?: (postId: string) => void;
  /** Chamado após o servidor confirmar salvar/remover dos salvos. */
  onSavedChange?: (postId: string, saved: boolean) => void;
  showFollowControl?: boolean;
  isFollowing?: boolean;
  followLoading?: boolean;
  onFollowPress?: () => void;
}

function formatKudos(count: number) {
  return count.toLocaleString('pt-BR');
}

export function ActivityPostCard({
  post,
  onAuthorPress,
  onChallengePress,
  onCommentPress,
  onPostPress,
  onSharePress,
  onDeleted,
  onSavedChange,
  showFollowControl = false,
  isFollowing = false,
  followLoading = false,
  onFollowPress,
}: ActivityPostCardProps) {
  const t = useT();
  const { toast, confirm } = useFeedback();
  const colors = useSocialColors();
  const postRouter = useExpoRouter();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [hasGivenKudos, setHasGivenKudos] = useState(Boolean(post.likedByViewer));
  const [kudosCount, setKudosCount] = useState(post.kudos.count);
  const [isSaved, setIsSaved] = useState(Boolean(post.savedByViewer));
  const [commentsCount, setCommentsCount] = useState(post.comments ?? 0);
  const [commentsVisible, setCommentsVisible] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);

  useEffect(() => {
    setHasGivenKudos(Boolean(post.likedByViewer));
    setKudosCount(post.kudos.count);
  }, [post.id, post.likedByViewer, post.kudos.count]);

  useEffect(() => {
    setIsSaved(Boolean(post.savedByViewer));
  }, [post.id, post.savedByViewer]);

  useEffect(() => {
    setCommentsCount(post.comments ?? 0);
  }, [post.id, post.comments]);

  const stats = post.stats ?? [];
  const imageUrls = post.imageUrls ?? [];
  const videoUrls = post.videoUrls ?? [];
  const hasStats = stats.length > 0 || typeof post.achievements === 'number';
  const subtitle = [post.timeLabel, post.location].filter(Boolean).join(' · ');

  const handleToggleLike = useCallback(async () => {
    const next = !hasGivenKudos;
    const previousCount = kudosCount;

    setHasGivenKudos(next);
    setKudosCount(Math.max(0, previousCount + (next ? 1 : -1)));

    try {
      const result = await toggleLike(post.id);
      if (typeof result?.liked === 'boolean') setHasGivenKudos(result.liked);
      if (typeof result?.likes === 'number') setKudosCount(result.likes);
    } catch {
      setHasGivenKudos(!next);
      setKudosCount(previousCount);
    }
  }, [hasGivenKudos, kudosCount, post.id]);

  const handleToggleSave = useCallback(async () => {
    const next = !isSaved;
    setIsSaved(next);

    try {
      const result = await toggleSave(post.id);
      const saved = typeof result?.saved === 'boolean' ? result.saved : next;
      setIsSaved(saved);
      onSavedChange?.(post.id, saved);
    } catch {
      setIsSaved(!next);
    }
  }, [isSaved, onSavedChange, post.id]);

  const handleShare = useCallback(async () => {
    if (onSharePress) {
      onSharePress();
      return;
    }

    try {
      await Share.share({
        message: `${post.author.name} no Rota: ${post.title}`,
      });
    } catch {
      // compartilhamento cancelado
    }
  }, [onSharePress, post.author.name, post.title]);

  const handleDelete = useCallback(async () => {
    setOptionsVisible(false);

    const confirmed = await confirm({
      title: 'Excluir publicação',
      message: 'Essa ação não pode ser desfeita. Deseja continuar?',
      confirmLabel: 'Excluir',
      cancelLabel: 'Cancelar',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await deletePost(post.id);
      onDeleted?.(post.id);
    } catch {
      toast.error('Não foi possível excluir a publicação.', 'Erro');
    }
  }, [confirm, onDeleted, post.id, toast]);

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={onPostPress ? 0.9 : 1}
      onPress={onPostPress}
      disabled={!onPostPress}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.authorButton}
          activeOpacity={0.8}
          onPress={onAuthorPress}
          disabled={!onAuthorPress}
          accessibilityRole={onAuthorPress ? 'button' : undefined}
          accessibilityLabel={`Ver perfil de ${post.author.name}`}
        >
          <View style={styles.avatarWrapper}>
            {post.author.avatarUrl ? (
              <Image
                source={{ uri: post.author.avatarUrl }}
                style={styles.avatar}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Ionicons name="person" size={22} color={colors.textSecondary} />
              </View>
            )}
            {post.author.verified && (
              <View style={styles.verifiedBadge}>
                <VerifiedIcon size={10} color={colors.verifiedText} />
              </View>
            )}
          </View>

          <View style={styles.authorInfo}>
            <View style={styles.authorNameRow}>
              <Text style={styles.authorName} numberOfLines={1}>
                {post.author.name}
              </Text>
              {showFollowControl && !post.isOwn && (
                <TouchableOpacity
                  style={[styles.miniFollowButton, isFollowing && styles.miniFollowingButton]}
                  activeOpacity={0.7}
                  onPress={onFollowPress}
                  disabled={followLoading}
                  accessibilityRole="button"
                  accessibilityLabel={isFollowing ? 'Seguindo autor' : 'Seguir autor'}
                >
                  <Text style={[styles.miniFollowText, isFollowing && styles.miniFollowingText]}>
                    {isFollowing ? 'Seguindo' : 'Seguir'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          activeOpacity={0.7}
          onPress={() => setOptionsVisible(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t("Mais opções da atividade")}
        >
          <MoreIcon size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>{post.title}</Text>

      {hasStats && (
        <View style={styles.stats}>
          {stats.map((stat, index) => (
            <React.Fragment key={stat.id}>
              {index > 0 && <View style={styles.statDivider} />}
              <View style={styles.stat}>
                <Text style={styles.statLabel}>{stat.label}</Text>
                <Text style={styles.statValue} numberOfLines={1}>
                  {stat.value}
                </Text>
              </View>
            </React.Fragment>
          ))}

          {typeof post.achievements === 'number' && (
            <>
              {stats.length > 0 && <View style={styles.statDivider} />}
              <View style={[styles.stat, styles.achievements]}>
                <Text style={styles.statLabel}><T k="Conquistas" /></Text>
                <View style={styles.achievementValue}>
                  <HexBadge size={24} color={colors.achievement} accessibilityLabel={t("Conquistas")}>
                    <TrophyIcon size={12} color={colors.trophy} />
                  </HexBadge>
                  <Text style={styles.statValue}>{post.achievements}</Text>
                </View>
              </View>
            </>
          )}
        </View>
      )}

      {post.challenge && (
        <View style={styles.challenge}>
          <View style={styles.challengeLeft}>
            <View style={styles.challengeLogo}>
              <Text style={styles.challengeLogoText} numberOfLines={2}>
                {post.challenge.badgeLabel}
              </Text>
            </View>

            <View style={styles.challengeInfo}>
              <Text style={styles.challengeTitle} numberOfLines={2}>
                {post.challenge.title}
              </Text>
              <Text style={styles.challengeProgress}>{post.challenge.progress}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.challengeButton}
            activeOpacity={0.8}
            onPress={onChallengePress}
            disabled={!onChallengePress}
            accessibilityRole={onChallengePress ? 'button' : undefined}
            accessibilityLabel={post.challenge.actionLabel}
          >
            <Text style={styles.challengeButtonLabel}>{post.challenge.actionLabel}</Text>
          </TouchableOpacity>
        </View>
      )}

      {imageUrls.length > 0 && (
        <View style={styles.imageGrid}>
          {Array.from(
            { length: Math.ceil(imageUrls.length / 2) },
            (_, rowIndex) => imageUrls.slice(rowIndex * 2, rowIndex * 2 + 2),
          ).map((row, rowIndex) => (
            <View key={`${post.id}-image-row-${rowIndex}`} style={styles.imageRow}>
              {row.map((imageUrl, index) => {
                const imageIndex = rowIndex * 2 + index;
                return (
                  <Image
                    key={`${post.id}-image-${imageIndex}`}
                    source={{ uri: imageUrl }}
                    style={[styles.image, imageUrls.length === 1 && styles.singleImage]}
                    resizeMode="cover"
                    accessibilityLabel={`Imagem ${imageIndex + 1} da atividade ${post.title}${
                      /\.gif($|\?)/i.test(imageUrl) ? ' (GIF)' : ''
                    }`}
                  />
                );
              })}
            </View>
          ))}
        </View>
      )}

      {videoUrls.length > 0 && (
        <View style={styles.videos}>
          {videoUrls.map((videoUrl, index) => (
            <PostVideo
              key={`${post.id}-video-${index}`}
              uri={videoUrl}
              accessibilityLabel={`Vídeo ${index + 1} da atividade ${post.title}`}
            />
          ))}
        </View>
      )}

      <View style={styles.kudosRow}>
        {post.kudos.avatarUrls.length > 0 && (
          <View style={styles.kudosAvatars}>
            {post.kudos.avatarUrls.map((avatarUrl, index) => (
              <Image
                key={`${post.id}-kudos-${index}`}
                source={{ uri: avatarUrl }}
                style={styles.kudosAvatar}
                resizeMode="cover"
              />
            ))}
          </View>
        )}
        <Text style={styles.kudosText}>{formatKudos(kudosCount)} <T k="deram Kudos" /></Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.action, hasGivenKudos && styles.actionActive]}
            activeOpacity={0.7}
            onPress={() => { void handleToggleLike(); }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={hasGivenKudos ? 'Remover kudos' : 'Dar kudos'}
            accessibilityState={{ selected: hasGivenKudos }}
          >
            <HeartIcon
              size={18}
              color={hasGivenKudos ? colors.accent : colors.textSecondary}
              filled={hasGivenKudos}
            />
            <Text style={[styles.actionCount, hasGivenKudos && styles.actionCountActive]}>
              {formatKudos(kudosCount)}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.action}
            activeOpacity={0.7}
            onPress={() => {
              if (onCommentPress) {
                onCommentPress();
                return;
              }
              postRouter.push({
                pathname: '/post/[id]',
                params: { id: post.id },
              });
            }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Comentários: ${commentsCount}`}
          >
            <CommentIcon size={18} color={colors.textSecondary} />
            <Text style={styles.actionCount}>{formatKudos(commentsCount)}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.action, styles.iconAction]}
            activeOpacity={0.7}
            onPress={() => { void handleShare(); }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={t("Compartilhar atividade")}
          >
            <ShareIcon size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, isSaved && styles.saveButtonActive]}
          activeOpacity={0.7}
          onPress={() => { void handleToggleSave(); }}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Remover dos salvos' : 'Salvar atividade'}
          accessibilityState={{ selected: isSaved }}
        >
          <BookmarkIcon
            size={18}
            color={isSaved ? colors.accent : colors.textSecondary}
            filled={isSaved}
          />
        </TouchableOpacity>
      </View>

      <PostOptionsSheet
        visible={optionsVisible}
        authorName={post.author.name}
        isOwn={Boolean(post.isOwn)}
        isSaved={isSaved}
        onClose={() => setOptionsVisible(false)}
        onOpenAuthor={() => {
          setOptionsVisible(false);
          onAuthorPress?.();
        }}
        onToggleSave={() => {
          setOptionsVisible(false);
          void handleToggleSave();
        }}
        onShare={() => {
          setOptionsVisible(false);
          void handleShare();
        }}
        onDelete={handleDelete}
      />

      <CommentsSheet
        visible={commentsVisible}
        postId={post.id}
        initialCount={commentsCount}
        onClose={() => setCommentsVisible(false)}
        onCountChange={setCommentsCount}
      />
    </TouchableOpacity>
  );
}

const createStyles = (colors: SocialPalette) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 14,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 14,
      elevation: 2,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    authorButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatarWrapper: {
      width: 46,
      height: 46,
    },
    avatar: {
      width: '100%',
      height: '100%',
      borderRadius: 23,
      borderWidth: 1,
      borderColor: colors.border,
    },
    avatarFallback: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceElevated,
    },
    verifiedBadge: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      width: 17,
      height: 17,
      borderRadius: 9,
      backgroundColor: colors.verified,
      borderWidth: 2,
      borderColor: colors.avatarBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    authorInfo: {
      flex: 1,
      gap: 3,
    },
    authorNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    authorName: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '600',
      flexShrink: 1,
    },
    miniFollowButton: {
      height: 26,
      paddingHorizontal: 10,
      borderRadius: 13,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    miniFollowingButton: {
      backgroundColor: colors.surfaceElevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    miniFollowText: {
      color: colors.accentText,
      fontSize: 11,
      fontWeight: '700',
    },
    miniFollowingText: {
      color: colors.textPrimary,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    iconButton: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: colors.textPrimary,
      fontSize: 19,
      fontWeight: '700',
      letterSpacing: -0.2,
      lineHeight: 25,
    },
    stats: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceElevated,
      borderRadius: 16,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    stat: {
      flex: 1,
      gap: 3,
    },
    statDivider: {
      width: 1,
      height: 30,
      marginHorizontal: 12,
      backgroundColor: colors.divider,
    },
    achievements: {
      alignItems: 'flex-end',
    },
    statLabel: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    statValue: {
      color: colors.textPrimary,
      fontSize: 17,
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    achievementValue: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    challenge: {
      backgroundColor: colors.surfaceElevated,
      borderRadius: 16,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    challengeLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    challengeLogo: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.badgeBackground,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 4,
    },
    challengeLogoText: {
      color: colors.badgeText,
      fontSize: 10,
      fontWeight: '700',
      textAlign: 'center',
      lineHeight: 12,
    },
    challengeInfo: {
      flex: 1,
      gap: 3,
    },
    challengeTitle: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '600',
      lineHeight: 16,
    },
    challengeProgress: {
      color: colors.textSecondary,
      fontSize: 11,
    },
    challengeButton: {
      height: 32,
      paddingHorizontal: 14,
      borderRadius: 16,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    challengeButtonLabel: {
      color: colors.accentText,
      fontSize: 12,
      fontWeight: '700',
    },
    imageGrid: {
      gap: 8,
    },
    imageRow: {
      flexDirection: 'row',
      gap: 8,
    },
    image: {
      flex: 1,
      height: 170,
      borderRadius: 14,
      backgroundColor: colors.surfaceElevated,
    },
    singleImage: {
      height: 220,
    },
    videos: {
      gap: 8,
    },
    kudosRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    kudosAvatars: {
      flexDirection: 'row',
      paddingLeft: 6,
    },
    kudosAvatar: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.avatarBorder,
      marginLeft: -6,
    },
    kudosText: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderTopWidth: 1,
      borderTopColor: colors.divider,
      paddingTop: 12,
      paddingHorizontal: 2,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    action: {
      height: 36,
      paddingHorizontal: 10,
      borderRadius: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    actionActive: {
      backgroundColor: colors.accentSoft,
    },
    iconAction: {
      width: 36,
      paddingHorizontal: 0,
      justifyContent: 'center',
    },
    actionCount: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    actionCountActive: {
      color: colors.accent,
    },
    saveButton: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceElevated,
    },
    saveButtonActive: {
      backgroundColor: colors.accentSoft,
    },
  });
