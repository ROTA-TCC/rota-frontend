import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { ProfileSkeleton } from '@/components/skeleton/ProfileSkeleton';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { ProfileTopBar } from '@/components/profile/ProfileTopBar';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileTabs, type ProfileTab } from '@/components/profile/ProfileTabs';
import { ProfileEmptyState } from '@/components/profile/ProfileEmptyState';
import { ConnectionsModal } from '@/components/profile/ConnectionsModal';
import { ActivityPostCard } from '@/components/social/ActivityPostCard';
import { ChallengeIcon, MedalIcon } from '@/components/profile/icons';
import { HexBadge } from '@/components/ui/HexBadge';
import { useProfileColors, type ProfilePalette } from '@/constants/profileTheme';
import { useTheme } from '@/providers/ThemeProvider';
import { getMe, resolveAvatarUrl } from '@/services/api/profileService';
import {
  listFollowers,
  listFollowing,
  listProfilePosts,
  type ConnectionProfile,
} from '@/services/api/socialService';
import { getMedals, getChallenges } from '@/services/api/achievementsService';
import { mapFeedCard } from '@/utils/feed';
import type { ActivityPost } from '@/types/social';

export default function ProfileScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = useProfileColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [activeTab, setActiveTab] = useState<ProfileTab>('feed');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isPro, setIsPro] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [experience] = useState(0);
  const [posts, setPosts] = useState<ActivityPost[]>([]);
  const [medals, setMedals] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any>(null);
  const [connectionsMode, setConnectionsMode] = useState<'followers' | 'following' | null>(null);
  const [connections, setConnections] = useState<ConnectionProfile[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(false);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      getMe()
        .then((me) => {
          if (!active) return;
          setIsPro(me?.user?.plan === 'PRO');
          setUserId(me?.user?.id ?? null);
          setName(me?.profile?.fullName || me?.user?.alias || '');
          setAvatarUrl(resolveAvatarUrl(me?.profile?.avatarUrl));
          setFollowers(me?.stats?.followers ?? 0);
          setFollowing(me?.stats?.following ?? 0);
        })
        .catch(() => undefined);

      return () => {
        active = false;
      };
    }, []),
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [me, meds, chals] = await Promise.all([getMe(), getMedals(), getChallenges()]);
        if (!active) return;
        setName(me?.profile?.fullName || me?.user?.alias || '');
        setAvatarUrl(resolveAvatarUrl(me?.profile?.avatarUrl));
        setIsPro(me?.user?.plan === 'PRO');
        setUserId(me?.user?.id ?? null);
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

  const handleAuthorPress = useCallback(
    (post: ActivityPost) => {
      if (!post.author.id || post.author.id === userId) return;

      router.push({
        pathname: '/profile/[id]',
        params: { id: post.author.id },
      });
    },
    [router, userId],
  );

  const handlePostDeleted = useCallback((postId: string) => {
    setPosts((current) => current.filter((post) => post.id !== postId));
  }, []);

  const openConnections = useCallback(
    async (mode: 'followers' | 'following') => {
      setConnectionsMode(mode);
      setConnections([]);
      setConnectionsError(null);
      setConnectionsLoading(true);

      try {
        const targetId = userId ?? (await getMe())?.user?.id;
        if (!targetId) throw new Error('Não foi possível identificar o perfil.');

        const list =
          mode === 'followers'
            ? await listFollowers(targetId)
            : await listFollowing(targetId);
        setConnections(list);
      } catch (e: any) {
        setConnectionsError(e?.message ?? 'Não foi possível carregar os perfis.');
      } finally {
        setConnectionsLoading(false);
      }
    },
    [userId],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ProfileTopBar experience={experience} onSettingsPress={() => router.push('/settings')} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? <ProfileSkeleton /> : error ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : (
          <>
            <ProfileHeader
              name={name}
              avatarUrl={avatarUrl ?? ''}
              followers={followers}
              following={following}
              verified
              isPro={isPro}
              onFollowersPress={() => { void openConnections('followers'); }}
              onFollowingPress={() => { void openConnections('following'); }}
            />
            <ProfileTabs activeTab={activeTab} onChange={setActiveTab} />

            {activeTab === 'feed' && (
              <View style={styles.feed}>
                {posts.length === 0 ? (
                  <ProfileEmptyState icon={ChallengeIcon} title="Nenhuma publicação" description="Suas publicações aparecerão aqui." />
                ) : (
                  posts.map((p) => (
                    <ActivityPostCard
                      key={p.id}
                      post={p}
                      onAuthorPress={() => handleAuthorPress(p)}
                      onDeleted={handlePostDeleted}
                    />
                  ))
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
                        <HexBadge size={40} color={colors.achievement} accessibilityLabel={c.title}>
                          <ChallengeIcon size={18} color={colors.achievement} />
                        </HexBadge>
                        <View style={styles.challengeInfo}>
                          <Text style={styles.challengeTitle}>{c.title}</Text>
                          <Text style={styles.challengeProgress}>{c.completedWorkouts}/{c.targetWorkouts} treinos ({c.progressPercent}%)</Text>
                        </View>
                      </View>
                    ))}
                    {(challenges.clubs || []).map((c: any) => (
                      <View key={c.id} style={styles.challengeCard}>
                        <HexBadge size={40} color={colors.achievement} accessibilityLabel={c.title}>
                          <ChallengeIcon size={18} color={colors.achievement} />
                        </HexBadge>
                        <View style={styles.challengeInfo}>
                          <Text style={styles.challengeTitle}>{c.title}</Text>
                          <Text style={styles.challengeProgress}>{c.currentKm}/{c.targetKm} km ({c.progressPercent}%)</Text>
                        </View>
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
                      <View key={m.id} style={styles.medalCard}>
                        <HexBadge
                          size={76}
                          color={m.earned ? colors.achievement : colors.surfaceElevated}
                          accessibilityLabel={m.earned ? m.title : `${m.title} (bloqueada)`}
                        >
                          <Text style={[styles.medalIcon, !m.earned && styles.medalIconLocked]}>{m.icon}</Text>
                        </HexBadge>
                        <Text style={[styles.medalTitle, !m.earned && styles.medalTextLocked]}>{m.title}</Text>
                        <Text style={[styles.medalDesc, !m.earned && styles.medalTextLocked]}>{m.description}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <ConnectionsModal
        visible={connectionsMode !== null}
        title={connectionsMode === 'followers' ? 'Seguidores' : 'Seguindo'}
        profiles={connections}
        loading={connectionsLoading}
        error={connectionsError}
        onClose={() => setConnectionsMode(null)}
        onRetry={
          connectionsMode
            ? () => { void openConnections(connectionsMode); }
            : undefined
        }
      />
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
    challengeCard: { padding: 14, borderRadius: 12, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 12 },
    challengeInfo: { flex: 1, gap: 4 },
    challengeTitle: { fontWeight: '700', color: colors.textPrimary },
    challengeProgress: { color: colors.textSecondary, fontSize: 12 },
    medalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    medalCard: { width: '47%', padding: 14, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border },
    medalIcon: { fontSize: 30 },
    medalIconLocked: { opacity: 0.4 },
    medalTextLocked: { opacity: 0.5 },
    medalTitle: { fontWeight: '700', fontSize: 12, color: colors.textPrimary, textAlign: 'center' },
    medalDesc: { fontSize: 10, color: colors.textSecondary, textAlign: 'center' },
  });