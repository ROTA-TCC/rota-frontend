import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ProfileSkeleton } from '@/components/skeleton/ProfileSkeleton';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { ProfileTopBar } from '@/components/profile/ProfileTopBar';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileTabs, type ProfileTab } from '@/components/profile/ProfileTabs';
import { ProfileEmptyState } from '@/components/profile/ProfileEmptyState';
import { ChallengeEmptyState } from '@/components/profile/ChallengeEmptyState';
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
import { getMedals, getChallenges, getStreak, type StreakInfo } from '@/services/api/achievementsService';
import { createGoal } from '@/services/api/activityService';
import { mapFeedCard } from '@/utils/feed';
import type { ActivityPost } from '@/types/social';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';
import { useFeedback } from '@/providers/FeedbackProvider';

export default function ProfileScreen() {
  const t = useT();
  const { toast } = useFeedback();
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
  const [posts, setPosts] = useState<ActivityPost[]>([]);
  const [medals, setMedals] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any>(null);
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [goalPeriod, setGoalPeriod] = useState<'WEEK' | 'MONTH'>('WEEK');
  const [goalTarget, setGoalTarget] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);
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
        const [me, meds, chals, streakInfo] = await Promise.all([getMe(), getMedals(), getChallenges(), getStreak().catch(() => null)]);
        if (!active) return;
        setName(me?.profile?.fullName || me?.user?.alias || '');
        setAvatarUrl(resolveAvatarUrl(me?.profile?.avatarUrl));
        setIsPro(me?.user?.plan === 'PRO');
        setUserId(me?.user?.id ?? null);
        setFollowers(me?.stats?.followers ?? 0);
        setFollowing(me?.stats?.following ?? 0);
        setMedals(Array.isArray(meds) ? meds : meds?.data ?? []);
        setChallenges(chals?.data ?? chals ?? null);
        setStreak(streakInfo);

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

  const refreshChallenges = useCallback(async () => {
    try {
      const chals = await getChallenges();
      setChallenges(chals?.data ?? chals ?? null);
    } catch {
      // mantém o estado atual
    }
  }, []);

  const handleSaveGoal = useCallback(async () => {
    const targetWorkouts = Number(goalTarget);
    if (!Number.isInteger(targetWorkouts) || targetWorkouts < 1) return;
    setSavingGoal(true);
    try {
      await createGoal({ scope: 'ALL', period: goalPeriod, targetWorkouts });
      setGoalModalVisible(false);
      await refreshChallenges();
    } catch {
      toast.error('Não foi possível criar o desafio. Tente novamente.', 'Erro');
    } finally {
      setSavingGoal(false);
    }
  }, [goalTarget, goalPeriod, refreshChallenges, toast]);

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

      <ProfileTopBar
        streakDays={streak?.currentStreak ?? 0}
        todayActive={streak?.todayActive ?? false}
        onSettingsPress={() => router.push('/settings')}
      />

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
                  <ProfileEmptyState icon={ChallengeIcon} title={t("Nenhuma publicação")} description={t("Suas publicações aparecerão aqui.")} />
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
                <View style={styles.challengeHeaderRow}>
                  <Text style={styles.challengeSectionTitle}><T k="Desafios" /></Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("Criar desafio pessoal")}
                    onPress={() => { setGoalTarget(''); setGoalPeriod('WEEK'); setGoalModalVisible(true); }}
                    style={styles.challengeCreateButton}
                  >
                    <Text style={styles.challengeCreateText}><T k="Criar desafio" /></Text>
                  </Pressable>
                </View>
                {!challenges || ((challenges.personal?.length ?? 0) === 0 && (challenges.clubs?.length ?? 0) === 0) ? (
                  <ChallengeEmptyState onActionPress={() => router.push('/clubs')} />
                ) : (
                  <View style={styles.medalsGrid}>
                    {(challenges.personal || []).map((c: any) => (
                      <View key={`personal-${c.id}`} style={styles.medalCard}>
                        <HexBadge size={76} color={colors.achievement} accessibilityLabel={c.title}>
                          <MaterialCommunityIcons name={challengeIconName(c)} size={30} color={colors.achievement} />
                        </HexBadge>
                        <Text style={styles.medalTitle}>{c.title}</Text>
                        <Text style={styles.medalDesc}>
                          {c.completedWorkouts}/{c.targetWorkouts} <T k="treinos (" />{c.progressPercent}%)
                        </Text>
                      </View>
                    ))}
                    {(challenges.clubs || []).map((c: any) => (
                      <View key={`club-${c.id}`} style={styles.medalCard}>
                        <HexBadge size={76} color={colors.achievement} accessibilityLabel={c.title}>
                          <MaterialCommunityIcons name={challengeIconName(c)} size={30} color={colors.achievement} />
                        </HexBadge>
                        <Text style={styles.medalTitle}>{c.title}</Text>
                        <Text style={styles.medalDesc}>
                          {c.currentKm}/{c.targetKm} <T k="km (" />{c.progressPercent}%)
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
            {activeTab === 'medals' && (
              <View style={styles.feed}>
                {medals.length === 0 ? (
                  <ProfileEmptyState icon={MedalIcon} title={t("Nenhuma medalha ainda")} description={t("Conclua atividades para conquistar medalhas.")} />
                ) : (
                  <View style={styles.medalsGrid}>
                    {medals.map((m: any) => (
                      <View key={m.id} style={styles.medalCard}>
                        <HexBadge
                          size={76}
                          color={m.earned ? colors.achievement : colors.surfaceElevated}
                          accessibilityLabel={m.earned ? m.title : `${m.title} (bloqueada)`}
                        >
                          <MaterialCommunityIcons
                            name={MEDAL_ICONS[m.id] ?? DEFAULT_MEDAL_ICON}
                            size={30}
                            color={m.earned ? colors.achievement : colors.textSecondary}
                            style={!m.earned ? styles.medalIconLocked : undefined}
                          />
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

      <Modal visible={goalModalVisible} animationType="slide" transparent onRequestClose={() => setGoalModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}><T k="Criar desafio pessoal" /></Text>

            <Text style={styles.modalLabel}><T k="Período" /></Text>
            <View style={styles.modalSegments}>
              {(['WEEK', 'MONTH'] as const).map((p) => (
                <Pressable
                  key={p}
                  accessibilityRole="button"
                  accessibilityState={{ selected: goalPeriod === p }}
                  onPress={() => setGoalPeriod(p)}
                  style={[styles.modalSegment, goalPeriod === p && styles.modalSegmentActive]}
                >
                  <Text style={[styles.modalSegmentText, goalPeriod === p && styles.modalSegmentTextActive]}>
                    {p === 'WEEK' ? 'Semanal' : 'Mensal'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.modalLabel}><T k="Número de treinos" /></Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t("Ex.: 3")}
              value={goalTarget}
              onChangeText={setGoalTarget}
              keyboardType="number-pad"
            />

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancel} onPress={() => setGoalModalVisible(false)}>
                <Text style={styles.modalCancelText}><T k="Cancelar" /></Text>
              </Pressable>
              <Pressable
                style={[styles.modalSubmit, savingGoal && styles.modalSubmitDisabled]}
                onPress={handleSaveGoal}
                disabled={savingGoal}
              >
                <Text style={styles.modalSubmitText}>{savingGoal ? 'Criando...' : 'Criar'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

type MedalIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

type ChallengeIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Ícone do desafio varia conforme o tipo: pessoal (RUN/ALL, semanal/mensal) ou clube. */
function challengeIconName(c: any): ChallengeIconName {
  if (c?.type === 'club') return 'account-group';

  const scope = String(c?.scope ?? '').toUpperCase();
  const period = String(c?.period ?? '').toUpperCase();
  const title = String(c?.title ?? '').toUpperCase();

  if (scope === 'RUN' || (!scope && title.includes('(RUN)'))) return 'run';

  const isWeek = period === 'WEEK' || (!period && title.includes('SEMANAL'));
  const isMonth = period === 'MONTH' || (!period && title.includes('MENSAL'));
  if (scope === 'ALL' || !scope) {
    if (isWeek) return 'calendar-week';
    if (isMonth) return 'calendar-month';
  }
  if (isWeek) return 'calendar-week';
  if (isMonth) return 'calendar-month';

  return 'flag';
}

const DEFAULT_MEDAL_ICON: MedalIconName = 'medal';

const MEDAL_ICONS: Record<string, MedalIconName> = {
  'first-run': 'run',
  '5k': 'medal',
  '10k': 'podium-silver',
  half: 'podium-bronze',
  marathon: 'trophy',
  '10-runs': 'fire',
  '50-runs': 'star',
};

const createStyles = (colors: ProfilePalette) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: 18, paddingBottom: 28 },
    feed: { gap: 14 },
    center: { paddingVertical: 40, alignItems: 'center' },
    errorText: { color: '#c00', textAlign: 'center' },
    challengeHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    challengeSectionTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
    challengeCreateButton: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.accent },
    challengeCreateText: { color: colors.accentText, fontSize: 13, fontWeight: '700' },
    medalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    medalCard: { width: '47%', padding: 14, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border },
    medalIconLocked: { opacity: 0.4 },
    medalTextLocked: { opacity: 0.5 },
    medalTitle: { fontWeight: '700', fontSize: 12, color: colors.textPrimary, textAlign: 'center' },
    medalDesc: { fontSize: 10, color: colors.textSecondary, textAlign: 'center' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    modalCard: { backgroundColor: colors.surface, padding: 20, borderTopLeftRadius: 16, borderTopRightRadius: 16, gap: 12 },
    modalTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    modalLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
    modalSegments: { flexDirection: 'row', gap: 8 },
    modalSegment: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
    modalSegmentActive: { backgroundColor: colors.accent, borderColor: colors.accent },
    modalSegmentText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
    modalSegmentTextActive: { color: colors.accentText },
    modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, color: colors.textPrimary, backgroundColor: colors.background },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
    modalCancel: { paddingHorizontal: 16, paddingVertical: 10 },
    modalCancelText: { color: colors.textSecondary },
    modalSubmit: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.accent },
    modalSubmitDisabled: { opacity: 0.6 },
    modalSubmitText: { color: colors.accentText, fontWeight: '600' },
  });