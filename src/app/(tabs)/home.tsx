import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Skeleton } from '@/components/ui/Skeleton';

import { ExploreHeader } from '@/components/explore/ExploreHeader';
import { NearbyPeople } from '@/components/explore/NearbyPeople';
import { GoalBanner } from '@/components/explore/GoalBanner';
import { DailyAverageCard } from '@/components/explore/DailyAverageCard';
import { MetricCard } from '@/components/explore/MetricCard';
import { HeartIcon } from '@/components/explore/icons';
import { ActivityPostCard } from '@/components/social/ActivityPostCard';
import { useExploreColors, type ExplorePalette } from '@/constants/exploreTheme';
import { useTheme } from '@/providers/ThemeProvider';
// nearby people now comes from backend (empty until endpoint exists)
import { getFeed, createPost } from '@/services/api/socialService';
import { getMe, resolveAvatarUrl } from '@/services/api/profileService';
import { getDailySummary } from '@/services/api/activityService';
import type { ActivityPost } from '@/types/social';

const mapFeedCard = (card: any): ActivityPost => ({
  id: card.id,
  author: {
    name: card.author?.alias ?? 'Usuário',
    avatarUrl: card.author?.avatarUrl ?? '',
    verified: false,
  },
  timeLabel: card.createdAt ? new Date(card.createdAt).toLocaleDateString('pt-BR') : '',
  location: undefined,
  title: card.content || 'Nova atividade',
  stats: card.activity
    ? [
        { id: 'distance', label: 'Distância', value: `${card.activity.distanceKm} km` },
        { id: 'pace', label: 'Ritmo', value: card.activity.averagePaceFormatted || '' },
      ]
    : [],
  imageUrls: [],
  kudos: { count: card.stats?.likes ?? 0, avatarUrls: [] },
  comments: card.stats?.comments ?? 0,
});

export default function HomeScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = useExploreColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [posts, setPosts] = useState<ActivityPost[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);
  const [daily, setDaily] = useState<{ steps: number; calories: number; averageHeartRate: number | null }>({ steps: 0, calories: 0, averageHeartRate: null });

  const [composerVisible, setComposerVisible] = useState(false);
  const [composerText, setComposerText] = useState('');
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [feed, me, dailySummary] = await Promise.all([getFeed({ scope: 'all', limit: 20 }), getMe(), getDailySummary()]);
      const cards = Array.isArray(feed) ? feed : feed?.data ?? feed?.items ?? [];
      setPosts((cards || []).map(mapFeedCard));
      setAvatarUrl(resolveAvatarUrl(me?.profile?.avatarUrl) ?? undefined);
      setDaily({
        steps: dailySummary?.steps ?? 0,
        calories: dailySummary?.calories ?? 0,
        averageHeartRate: dailySummary?.averageHeartRate ?? null,
      });
    } catch (e: any) {
      setError(e?.message ?? 'Não foi possível carregar o feed.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreatePost = async () => {
    if (!composerText.trim()) return;
    setPosting(true);
    try {
      await createPost({ content: composerText.trim() });
      setComposerText('');
      setComposerVisible(false);
      setRefreshing(true);
      await load();
    } catch (e: any) {
      Alert.alert('Erro', e?.message ?? 'Não foi possível publicar.');
    } finally {
      setPosting(false);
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
        />

        <NearbyPeople people={[]} />

        <GoalBanner goal="5 km" />

        <DailyAverageCard
          title="Atividade diária"
          value={daily.steps}
          unit="Passos"
          data={[{ label: 'Hoje', value: daily.steps }]}
          highlightIndex={0}
        />

        <View style={styles.metricsGrid}>
          <MetricCard
            title="Batimentos"
            icon={HeartIcon}
            value={daily.averageHeartRate ?? 0}
            unit="BPM"
            average={`${daily.averageHeartRate ?? 0} BPM`}
          />
          <MetricCard
            title="Calorias"
            icon={HeartIcon}
            value={daily.calories}
            unit="CAL"
            average={`${daily.calories} CAL`}
            variant="accent"
          />
        </View>

        <View style={styles.feedSection}>
          <Text style={styles.feedTitle}>Feed da comunidade</Text>
          {loading ? (
            <View style={styles.center}>
              <Skeleton height={12} />
              <Skeleton height={12} width="80%" />
              <Skeleton height={12} width="60%" />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.retryButton} onPress={() => { setLoading(true); void load(); }}>
                <Text style={styles.retryText}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : posts.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.emptyText}>Nenhuma publicação ainda. Seja o primeiro a postar!</Text>
            </View>
          ) : (
            posts.map((post) => <ActivityPostCard key={post.id} post={post} />)
          )}
        </View>
      </ScrollView>

      <Pressable style={styles.fab} onPress={() => setComposerVisible(true)} accessibilityLabel="Criar post">
        <Ionicons name="add" size={26} color="#fff" />
      </Pressable>

      <Modal visible={composerVisible} animationType="slide" transparent onRequestClose={() => setComposerVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nova publicação</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="O que está acontecendo?"
              value={composerText}
              onChangeText={setComposerText}
              multiline
              autoFocus
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancel} onPress={() => setComposerVisible(false)}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[styles.modalSubmit, posting && styles.modalSubmitDisabled]}
                onPress={handleCreatePost}
                disabled={posting}
              >
                <Text style={styles.modalSubmitText}>{posting ? 'Publicando...' : 'Publicar'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    modalCard: { backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 16, borderTopRightRadius: 16, gap: 12 },
    modalTitle: { fontSize: 16, fontWeight: '700' },
    modalInput: { minHeight: 100, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, textAlignVertical: 'top' },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
    modalCancel: { paddingHorizontal: 16, paddingVertical: 10 },
    modalCancelText: { color: '#666' },
    modalSubmit: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.accentPrimary },
    modalSubmitDisabled: { opacity: 0.6 },
    modalSubmitText: { color: '#fff', fontWeight: '600' },
  });