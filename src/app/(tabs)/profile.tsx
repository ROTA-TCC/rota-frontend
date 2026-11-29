import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Skeleton } from '@/components/ui/Skeleton';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ProfileTopBar } from '@/components/profile/ProfileTopBar';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileTabs, type ProfileTab } from '@/components/profile/ProfileTabs';
import { PostCard } from '@/components/profile/PostCard';
import { ProfileEmptyState } from '@/components/profile/ProfileEmptyState';
import { ActivityPostCard } from '@/components/social/ActivityPostCard';
import { ChallengeIcon, MedalIcon } from '@/components/profile/icons';
import { useProfileColors, type ProfilePalette } from '@/constants/profileTheme';
import { useTheme } from '@/providers/ThemeProvider';
import { getMe, resolveAvatarUrl } from '@/services/api/profileService';
import { listProfilePosts } from '@/services/api/socialService';
import { getMedals, getChallenges } from '@/services/api/achievementsService';
import type { ActivityPost } from '@/types/social';

const mapFeedCard = (card: any): ActivityPost => ({
  id: card.id,
  author: { name: card.author?.alias ?? 'Usuário', avatarUrl: card.author?.avatarUrl ?? '', verified: false },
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

export default function ProfileScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = useProfileColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [activeTab, setActiveTab] = useState<ProfileTab>('feed');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [experience, setExperience] = useState(0);
  const [posts, setPosts] = useState<ActivityPost[]>([]);
  const [medals, setMedals] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [me, meds, chals] = await Promise.all([getMe(), getMedals(), getChallenges()]);
        if (!active) return;
        setName(me?.profile?.fullName || me?.user?.alias || '');
        setUsername(`@${me?.user?.alias ?? ''}`);
        setAvatarUrl(resolveAvatarUrl(me?.profile?.avatarUrl));
        setFollowers(me?.stats?.followers ?? 0);
        setFollowing(me?.stats?.following ?? 0);
        setMedals(Array.isArray(meds) ? meds : meds?.data ?? []);
        setChallenges(chals?.data ?? chals ?? null);

        const userId = me?.user?.id;
        if (userId) {
          const list = await listProfilePosts(userId, 20, 0);
          const cards = Array.isArray(list) ? list : list?.data ?? list?.items ?? [];
          if (active) setPosts((cards || []).map(mapFeedCard));
        }
      } catch (e: any) {
        if (active) setError(e?.message ?? 'Não foi possível carregar o perfil.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ProfileTopBar experience={experience} onSettingsPress={() => router.push('/settings')} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.center}>
            <Skeleton height={16} width="60%" />
            <Skeleton height={16} width="40%" />
            <Skeleton height={100} borderRadius={12} />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : (
          <>
            <ProfileHeader name={name} avatarUrl={avatarUrl ?? ''} followers={followers} following={following} verified />
            <ProfileTabs activeTab={activeTab} onChange={setActiveTab} />

            {activeTab === 'feed' && (
              <View style={styles.feed}>
                {posts.length === 0 ? (
                  <ProfileEmptyState icon={ChallengeIcon} title="Nenhuma publicação" description="Suas publicações aparecerão aqui." />
                ) : (
                  posts.map((p) => <ActivityPostCard key={p.id} post={p} />)
                )}
              </View>
            )}
            {activeTab === 'challenge' && (
              <View style={styles.feed}>
                {!challenges || ((challenges.personal?.length ?? 0) === 0 && (challenges.clubs?.length ?? 0) === 0) ? (
                  <ProfileEmptyState icon={ChallengeIcon} title="Nenhum desafio ativo" description="Crie metas ou participe de clubes para ter desafios." />
                ) : (
                  <>
                    {(challenges.personal || []).map((c: any) => (
                      <View key={c.id} style={styles.challengeCard}>
                        <Text style={styles.challengeTitle}>{c.title}</Text>
                        <Text style={styles.challengeProgress}>{c.completedWorkouts}/{c.targetWorkouts} treinos ({c.progressPercent}%)</Text>
                      </View>
                    ))}
                    {(challenges.clubs || []).map((c: any) => (
                      <View key={c.id} style={styles.challengeCard}>
                        <Text style={styles.challengeTitle}>{c.title}</Text>
                        <Text style={styles.challengeProgress}>{c.currentKm}/{c.targetKm} km ({c.progressPercent}%)</Text>
                      </View>
                    ))}
                  </>
                )}
              </View>
            )}
            {activeTab === 'medals' && (
              <View style={styles.feed}>
                {medals.length === 0 ? (
                  <ProfileEmptyState icon={MedalIcon} title="Nenhuma medalha ainda" description="Conclua atividades para conquistar medalhas." />
                ) : (
                  <View style={styles.medalsGrid}>
                    {medals.map((m: any) => (
                      <View key={m.id} style={[styles.medalCard, !m.earned && styles.medalLocked]}>
                        <Text style={styles.medalIcon}>{m.icon}</Text>
                        <Text style={styles.medalTitle}>{m.title}</Text>
                        <Text style={styles.medalDesc}>{m.description}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ProfilePalette) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: 18, paddingBottom: 28 },
    feed: { gap: 14 },
    center: { paddingVertical: 40, alignItems: 'center' },
    errorText: { color: '#c00', textAlign: 'center' },
    challengeCard: { padding: 14, borderRadius: 12, backgroundColor: colors.surface, gap: 4 },
    challengeTitle: { fontWeight: '700', color: colors.textPrimary },
    challengeProgress: { color: colors.textSecondary, fontSize: 12 },
    medalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    medalCard: { width: '47%', padding: 12, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', gap: 4 },
    medalLocked: { opacity: 0.4 },
    medalIcon: { fontSize: 28 },
    medalTitle: { fontWeight: '700', fontSize: 12, color: colors.textPrimary, textAlign: 'center' },
    medalDesc: { fontSize: 10, color: colors.textSecondary, textAlign: 'center' },
  });