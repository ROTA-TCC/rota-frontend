import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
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

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await getMe();
        if (!active) return;
        setName(me?.profile?.fullName || me?.user?.alias || '');
        setUsername(`@${me?.user?.alias ?? ''}`);
        setAvatarUrl(resolveAvatarUrl(me?.profile?.avatarUrl));
        setFollowers(me?.stats?.followers ?? 0);
        setFollowing(me?.stats?.following ?? 0);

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
            <ActivityIndicator color={colors.textPrimary} />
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
              <ProfileEmptyState icon={ChallengeIcon} title="Nenhum desafio ativo" description="Participe de um desafio para acompanhar seu progresso por aqui." />
            )}
            {activeTab === 'medals' && (
              <ProfileEmptyState icon={MedalIcon} title="Nenhuma medalha ainda" description="Conclua desafios e atividades para conquistar suas primeiras medalhas." />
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
  });