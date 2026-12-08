import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { HomeFeedSkeleton } from '@/components/skeleton/HomeFeedSkeleton';

import { ExploreHeader } from '@/components/explore/ExploreHeader';
import { Stories } from '@/components/explore/Stories';
import { GoalBanner } from '@/components/explore/GoalBanner';
import { DailyAverageCard } from '@/components/explore/DailyAverageCard';
import { MetricCard } from '@/components/explore/MetricCard';
import { HeartIcon } from '@/components/explore/icons';
import { ActivityPostCard } from '@/components/social/ActivityPostCard';
import {
  CreatePostSheet,
  type PostMediaDraft,
} from '@/components/social/CreatePostSheet';
import { useExploreColors, type ExplorePalette } from '@/constants/exploreTheme';
import { useTheme } from '@/providers/ThemeProvider';
import {
  getFeed,
  createPost,
  uploadPostImages,
  uploadPostVideos,
} from '@/services/api/socialService';
import { getMe, resolveAvatarUrl } from '@/services/api/profileService';
import { getDailySummary } from '@/services/api/activityService';
import { emptyDailyActivityDays, getDailyActivityDays } from '@/services/api/dailyActivityService';
import { createStory, listStories, markStoryViewed, uploadStoryImage } from '@/services/api/storiesService';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { mapFeedCard } from '@/utils/feed';
import type { ActivityPost } from '@/types/social';
import type { StoryGroup } from '@/types/story';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';
import { useFeedback } from '@/providers/FeedbackProvider';

export default function HomeScreen() {
  const t = useT();
  const { toast } = useFeedback();
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = useExploreColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [posts, setPosts] = useState<ActivityPost[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [authorName, setAuthorName] = useState('Você');
  const [refreshing, setRefreshing] = useState(false);
  const [daily, setDaily] = useState<{ steps: number; calories: number; averageHeartRate: number | null }>({ steps: 0, calories: 0, averageHeartRate: null });
  const [dailyChartData, setDailyChartData] = useState(emptyDailyActivityDays);
  const [stories, setStories] = useState<StoryGroup[]>([]);

  const storyGroups = stories;

  const [composerVisible, setComposerVisible] = useState(false);
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const dailySummaryRequest = getDailySummary();
      const [feed, me, dailySummary, dailyChartData, storyGroupsResponse] = await Promise.all([
        getFeed({ scope: 'all', limit: 20 }),
        getMe(),
        dailySummaryRequest,
        dailySummaryRequest.then((summary) => getDailyActivityDays(summary?.steps ?? undefined)),
        listStories().catch(() => []),
      ]);
      const cards = Array.isArray(feed) ? feed : feed?.data ?? feed?.items ?? [];
      setPosts((cards || []).map(mapFeedCard));
      setAvatarUrl(resolveAvatarUrl(me?.profile?.avatarUrl) ?? undefined);
      setAuthorName(me?.profile?.fullName || me?.user?.alias || 'Você');
      setDaily({
        steps: dailySummary?.steps ?? 0,
        calories: dailySummary?.calories ?? 0,
        averageHeartRate: dailySummary?.averageHeartRate ?? null,
      });
      setDailyChartData(dailyChartData);

      const groups = Array.isArray(storyGroupsResponse)
        ? storyGroupsResponse
        : storyGroupsResponse?.data ?? storyGroupsResponse?.items ?? [];
      setStories(
        (groups || []).map((group: any) => ({
          id: group.user?.id ?? group.id,
          name: group.user?.alias ?? group.user?.name ?? 'Usuário',
          avatarUrl: resolveAvatarUrl(group.user?.avatarUrl) ?? undefined,
          isOwn: Boolean(group.isOwn),
          slides: (group.slides ?? []).map((slide: any) => ({
            id: slide.id,
            imageUrl: resolveMediaUrl(slide.imageUrl) ?? slide.imageUrl,
            mediaType: slide.mediaType === 'VIDEO' ? 'VIDEO' : 'IMAGE',
            caption: slide.caption ?? undefined,
            timeLabel: slide.createdAt
              ? new Date(slide.createdAt).toLocaleDateString('pt-BR')
              : undefined,
            seen: Boolean(slide.seen),
          })),
        })),
      );
    } catch (e: any) {
      setError(e?.message ?? 'Não foi possível carregar o feed.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const handleAuthorPress = useCallback(
    (post: ActivityPost) => {
      if (!post.author.id) return;

      if (post.isOwn) {
        router.navigate('/(tabs)/profile');
        return;
      }

      router.push({
        pathname: '/profile/[id]',
        params: { id: post.author.id },
      });
    },
    [router],
  );

  const handlePostDeleted = useCallback((postId: string) => {
    setPosts((current) => current.filter((post) => post.id !== postId));
  }, []);

  const handleCreatePost = async ({
    content,
    media,
  }: {
    content: string;
    media: PostMediaDraft[];
  }) => {
    if (!content && media.length === 0) return;

    setPosting(true);
    try {
      const images = media.filter((item) => item.type === 'image');
      const videos = media.filter((item) => item.type === 'video');

      const [uploadedImages, uploadedVideos] = await Promise.all([
        images.length > 0
          ? uploadPostImages(images)
          : Promise.resolve({ urls: [] as string[] }),
        videos.length > 0
          ? uploadPostVideos(videos)
          : Promise.resolve({ urls: [] as string[] }),
      ]);

      await createPost({
        content: content || undefined,
        imageUrls:
          uploadedImages.urls.length > 0 ? uploadedImages.urls : undefined,
        videoUrls:
          uploadedVideos.urls.length > 0 ? uploadedVideos.urls : undefined,
      });

      setComposerVisible(false);
      setRefreshing(true);
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? 'Não foi possível publicar.', 'Erro');
    } finally {
      setPosting(false);
    }
  };

  const handleCreateStory = async (image: { uri: string; fileName?: string | null; mimeType?: string | null }) => {
    try {
      const uploaded = await uploadStoryImage(image);
      const imageUrl = uploaded.urls[0];
      if (!imageUrl) throw new Error('Upload falhou.');
      const mediaType = image.mimeType?.startsWith('video/') ? 'VIDEO' : 'IMAGE';
      await createStory({ imageUrl, mediaType });
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? 'Não foi possível publicar o story.', 'Erro');
    }
  };

  const handleStoryViewed = async (storyId: string) => {
    try {
      await markStoryViewed(storyId);
    } catch {
      // silently ignore
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
      >
        <ExploreHeader
          avatarUrl={avatarUrl}
          onAvatarPress={() => router.navigate('/(tabs)/profile')}
          onNotificationsPress={() => router.push('/notifications')}
        />

        <Stories
          groups={storyGroups}
          authorName={authorName}
          authorAvatarUrl={avatarUrl}
          onAddStory={handleCreateStory}
          onViewed={handleStoryViewed}
        />

        <GoalBanner goal="5 km" />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Abrir atividade diária")}
          onPress={() => router.push('/activity/daily')}
        >
          <DailyAverageCard
            title={t("Atividade diária")}
            value={daily.steps}
            unit="Passos"
            data={dailyChartData}
            highlightIndex={Math.max(dailyChartData.length - 1, 0)}
          />
        </Pressable>

        <View style={styles.metricsGrid}>
          <MetricCard
            title={t("Batimentos")}
            icon={HeartIcon}
            value={daily.averageHeartRate ?? 0}
            unit="BPM"
            average={`${daily.averageHeartRate ?? 0} BPM`}
            onPress={() => router.push('/activity/heart-rate')}
          />
          <MetricCard
            title={t("Calorias")}
            icon={HeartIcon}
            value={daily.calories}
            unit="CAL"
            average={`${daily.calories} CAL`}
            variant="accent"
            onPress={() => router.push('/activity/calories')}
          />
        </View>

        <View style={styles.feedSection}>
          <Text style={styles.feedTitle}><T k="Feed da comunidade" /></Text>
          {loading ? <HomeFeedSkeleton /> : error ? (
            <View style={styles.center}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.retryButton} onPress={() => { setLoading(true); void load(); }}>
                <Text style={styles.retryText}><T k="Tentar novamente" /></Text>
              </Pressable>
            </View>
          ) : posts.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.emptyText}><T k="Nenhuma publicação ainda. Seja o primeiro a postar!" /></Text>
            </View>
          ) : (
            posts.map((post) => (
              <ActivityPostCard
                key={post.id}
                post={post}
                onAuthorPress={() => handleAuthorPress(post)}
                onDeleted={handlePostDeleted}
              />
            ))
          )}
        </View>
      </ScrollView>

      <Pressable style={styles.fab} onPress={() => setComposerVisible(true)} accessibilityLabel={t("Criar post")}>
        <Ionicons name="add" size={26} color="#fff" />
      </Pressable>

      <CreatePostSheet
        visible={composerVisible}
        posting={posting}
        authorName={authorName}
        authorAvatarUrl={avatarUrl}
        onClose={() => setComposerVisible(false)}
        onSubmit={handleCreatePost}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ExplorePalette) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: 14, paddingTop: 16, paddingBottom: 100, gap: 14 },
    metricsGrid: { flexDirection: 'row', gap: 12 },
    feedSection: { gap: 10, marginTop: 4 },
    feedTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '600', paddingLeft: 2 },
    center: { paddingVertical: 40, alignItems: 'center', justifyContent: 'center', gap: 12 },
    errorText: { color: '#c00', textAlign: 'center' },
    retryButton: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accentPrimary },
    retryText: { color: '#fff', fontWeight: '600' },
    emptyText: { color: colors.textPrimary, textAlign: 'center' },
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 24,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.accentPrimary,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 6,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
    },
  });