import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useLeaderboardsColors,
  type LeaderboardsPalette,
} from '@/constants/leaderboardsTheme';
import {
  getRanking,
  getRankingMe,
  type RankingCategory,
  type RankingDirection,
  type RankingMember,
  type RankingPeriod,
} from '@/services/api/rankingService';
import { UserAvatar } from '@/components/common/UserAvatar';
import { ClubSheet } from '@/components/leaderboards/ClubSheet';
import {
  type ActiveClub,
  readActiveClub,
  readClubMembersOnly,
  writeActiveClub,
  writeClubMembersOnly,
} from '@/services/activeClubSetting';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';

type PeriodFilter = 'Semana' | 'Mês' | 'Ano' | 'Geral';
type CategoryFilter = 'Geral' | 'Amigos' | 'Idade' | 'Género';

const PERIOD_FILTERS: PeriodFilter[] = ['Semana', 'Mês', 'Ano', 'Geral'];
const CATEGORY_FILTERS: CategoryFilter[] = ['Geral', 'Amigos', 'Idade', 'Género'];

const API_PERIOD: Record<PeriodFilter, RankingPeriod> = {
  Semana: 'week',
  Mês: 'month',
  Ano: 'year',
  Geral: 'all',
};

const API_CATEGORY: Record<CategoryFilter, RankingCategory> = {
  Geral: 'all',
  Amigos: 'friends',
  Idade: 'age',
  Género: 'gender',
};


export default function BestRunnersScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useLeaderboardsColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activePeriod, setActivePeriod] = useState<PeriodFilter>('Semana');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('Geral');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [runners, setRunners] = useState<RankingMember[]>([]);
  const [me, setMe] = useState<RankingMember | null>(null);
  const [loading, setLoading] = useState(true);

  const [clubSheetVisible, setClubSheetVisible] = useState(false);
  const [activeClub, setActiveClub] = useState<ActiveClub | null>(null);
  const [clubMembersOnly, setClubMembersOnly] = useState(false);
  const [clubToast, setClubToast] = useState('');
  const clubToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce: evita uma chamada à API a cada tecla da pesquisa.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    Promise.all([readActiveClub(), readClubMembersOnly()])
      .then(([club, membersOnly]) => {
        if (!active) return;
        setActiveClub(club);
        setClubMembersOnly(membersOnly);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (clubToastTimer.current) clearTimeout(clubToastTimer.current);
    };
  }, []);

  const clubId = clubMembersOnly && activeClub?.id ? activeClub.id : undefined;

  useEffect(() => {
    let active = true;
    setLoading(true);

    (async () => {
      try {
        const [ranking, mine] = await Promise.all([
          getRanking({
            period: API_PERIOD[activePeriod],
            category: API_CATEGORY[activeCategory],
            search: debouncedSearch || undefined,
            clubId,
            compare: 'week',
            limit: 50,
            offset: 0,
          }),
          getRankingMe({ period: API_PERIOD[activePeriod] }).catch(() => null),
        ]);
        if (!active) return;
        const members = Array.isArray(ranking?.members) ? ranking.members : [];
        setRunners(members);
        if (clubId) {
          const myUserId = mine?.me?.userId;
          setMe(members.find((runner) => runner.userId === myUserId) ?? null);
        } else {
          setMe(mine?.me ?? null);
        }
      } catch {
        if (active) {
          setRunners([]);
          setMe(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [activePeriod, activeCategory, debouncedSearch, clubId]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/leaderboards');
  };

  const handleOpenClubSheet = () => {
    setClubSheetVisible(true);
  };

  const showClubToast = (message: string) => {
    setClubToast(message);
    if (clubToastTimer.current) clearTimeout(clubToastTimer.current);
    clubToastTimer.current = setTimeout(() => setClubToast(''), 2600);
  };

  const handleApplyClub = async (club: ActiveClub | null) => {
    setActiveClub(club);
    await writeActiveClub(club);
    showClubToast(club ? `${t('A competir por')} ${club.name}` : t('Sem clube ativo'));
  };

  const handleClubMembersOnlyChange = async (value: boolean) => {
    setClubMembersOnly(value);
    await writeClubMembersOnly(value);
  };

  const openProfile = (userId?: string) => {
    if (userId) router.push(`/profile/${userId}`);
  };

  const renderTrend = (direction?: RankingDirection, delta?: number | null) => {
    const isUp = direction === 'up';
    const isDown = direction === 'down';
    const value = Math.abs(delta ?? 0);

    return (
      <View
        style={[
          styles.trendBadge,
          isUp ? styles.trendUp : isDown ? styles.trendDown : { backgroundColor: colors.cardAlt },
        ]}
      >
        <MaterialCommunityIcons
          name={
            isUp
              ? 'chevron-double-up'
              : isDown
                ? 'chevron-double-down'
                : direction === 'new'
                  ? 'star-four-points-outline'
                  : 'minus'
          }
          size={14}
          color={isUp ? colors.positive : isDown ? colors.negative : colors.textSecondary}
        />
        {(isUp || isDown) && value > 0 && (
          <Text style={[styles.trendText, isUp ? styles.trendTextUp : styles.trendTextDown]}>
            {isUp ? '+' : '-'}
            {value}
          </Text>
        )}
      </View>
    );
  };

  const getRankStyle = (rank: number) => {
    if (rank === 1) return styles.rankFirst;
    if (rank === 2) return styles.rankSecond;
    if (rank === 3) return styles.rankThird;
    return null;
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={handleBack}
          hitSlop={8}
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
          accessibilityRole="button"
          accessibilityLabel={t("Voltar")}
        >
          <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
        </Pressable>

        <Text style={styles.headerTitle}><T k="Best Runners" /></Text>

        <Pressable
          onPress={handleOpenClubSheet}
          hitSlop={8}
          style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
          accessibilityRole="button"
          accessibilityLabel={t("Clube ativo")}
        >
          <Ionicons name="people-outline" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 120 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.searchContainer, isSearchFocused && styles.searchContainerFocused]}>
          <Ionicons name="search" size={16} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            placeholder={t("Pesquisar atleta por nome...")}
            placeholderTextColor={colors.textSecondary}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel={t("Pesquisar atleta por nome")}
          />
          {!!search && (
            <Pressable
              onPress={() => setSearch('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("Limpar pesquisa")}
            >
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        <View style={styles.timeFilters}>
          {PERIOD_FILTERS.map((period) => {
            const isActive = activePeriod === period;

            return (
              <Pressable
                key={period}
                onPress={() => setActivePeriod(period)}
                style={[styles.chipButton, isActive && styles.chipButtonActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Filtrar por ${period}`}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{period}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.categoryTabs}>
          {CATEGORY_FILTERS.map((category) => {
            const isActive = activeCategory === category;

            return (
              <Pressable
                key={category}
                onPress={() => setActiveCategory(category)}
                style={[styles.tabItem, isActive && styles.tabItemActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Categoria ${category}`}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{category}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.list}>
          {loading && (
            <ActivityIndicator color={colors.accent} style={{ marginVertical: 40 }} />
          )}

          {!loading &&
            runners.map((runner) => (
              <Pressable
                key={runner.userId}
                onPress={() => openProfile(runner.userId)}
                style={({ pressed }) => [styles.runnerRow, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityLabel={`Ver perfil de ${runner.alias}`}
              >
                <View style={styles.runnerLeft}>
                  <Text style={[styles.rank, getRankStyle(runner.rank)]}>{runner.rank}</Text>

                  <UserAvatar
                    uri={runner.avatarUrl}
                    style={styles.avatar}
                    label={`Foto de ${runner.alias}`}
                  />

                  <View style={styles.runnerMeta}>
                    <Text style={styles.runnerName} numberOfLines={1}>
                      {runner.alias}
                    </Text>
                    <Text style={styles.runnerScore}>
                      {runner.points.toLocaleString('pt-BR')} <T k="pts" />
                    </Text>
                  </View>
                </View>

                {renderTrend(runner.direction, runner.positionDelta)}
              </Pressable>
            ))}

          {!loading && runners.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={30} color={colors.textSecondary} />
              <Text style={styles.emptyTitle}><T k="Nenhum corredor encontrado" /></Text>
              <Text style={styles.emptyText}>
                <T k="Tente buscar por outro nome ou ajuste os filtros." />
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {me ? (
        <View
          style={[
            styles.stickyPanel,
            { paddingBottom: Math.max(insets.bottom, 14) },
          ]}
        >
          <View style={styles.stickyUser}>
            <View style={styles.userAvatarRing}>
              <UserAvatar
                uri={me.avatarUrl}
                style={styles.userAvatar}
                label={`Foto de ${me.alias}`}
              />
            </View>

            <View>
              <Text style={styles.userBadge}><T k="Sua posição" /></Text>
              <Text style={styles.stickyName}>{me.alias}</Text>
              <Text style={styles.stickyScore}>
                {me.points.toLocaleString('pt-BR')} <T k="pts" />
              </Text>
            </View>
          </View>

          <View style={styles.stickyRank}>
            <Text style={styles.stickyRankText}>{me.rank}º</Text>
            {renderTrend(me.direction, me.positionDelta)}
          </View>
        </View>
      ) : null}

      <ClubSheet
        visible={clubSheetVisible}
        activeClub={activeClub}
        onClose={() => setClubSheetVisible(false)}
        onApply={handleApplyClub}
        clubMembersOnly={clubMembersOnly}
        onClubMembersOnlyChange={handleClubMembersOnlyChange}
      />

      {clubToast ? (
        <View
          style={[styles.clubToast, { bottom: Math.max(insets.bottom, 14) + 24 }]}
          accessibilityRole="alert"
          pointerEvents="none"
        >
          <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
          <Text style={styles.clubToastText} numberOfLines={1}>{clubToast}</Text>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: LeaderboardsPalette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingBottom: 14,
      backgroundColor: colors.background,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      zIndex: 5,
    },
    headerTitle: {
      color: colors.textPrimary,
      fontSize: 17,
      fontWeight: '600',
      letterSpacing: -0.3,
    },
    iconButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonPressed: {
      backgroundColor: colors.cardAlt,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 20,
    },
    searchContainer: {
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      marginBottom: 20,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    searchContainerFocused: {
      borderColor: colors.textSecondary,
    },
    searchInput: {
      flex: 1,
      height: '100%',
      padding: 0,
      color: colors.textPrimary,
      fontSize: 14,
    },
    timeFilters: {
      flexDirection: 'row',
      gap: 6,
      marginBottom: 20,
    },
    chipButton: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 9,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipButtonActive: {
      backgroundColor: colors.textPrimary,
      borderColor: colors.textPrimary,
    },
    chipText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '500',
    },
    chipTextActive: {
      color: colors.background,
      fontWeight: '600',
    },
    categoryTabs: {
      flexDirection: 'row',
      padding: 3,
      marginBottom: 24,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    tabItem: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
      borderRadius: 9,
    },
    tabItemActive: {
      backgroundColor: colors.cardAlt,
    },
    tabText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '500',
    },
    tabTextActive: {
      color: colors.textPrimary,
      fontWeight: '600',
    },
    list: {
      gap: 8,
    },
    runnerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    runnerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    rank: {
      width: 24,
      textAlign: 'center',
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '700',
    },
    rankFirst: {
      color: colors.rankFirst,
    },
    rankSecond: {
      color: colors.rankSecond,
    },
    rankThird: {
      color: colors.rankThird,
    },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.avatarBackground,
    },
    runnerMeta: {
      flex: 1,
      gap: 2,
    },
    runnerName: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '600',
    },
    runnerScore: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    trendBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 6,
    },
    trendUp: {
      backgroundColor: colors.positiveBackground,
    },
    trendDown: {
      backgroundColor: colors.negativeBackground,
    },
    trendText: {
      fontSize: 12,
      fontWeight: '600',
    },
    trendTextUp: {
      color: colors.positive,
    },
    trendTextDown: {
      color: colors.negative,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: 40,
      gap: 8,
    },
    emptyTitle: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '600',
    },
    emptyText: {
      color: colors.textSecondary,
      fontSize: 13,
      textAlign: 'center',
      paddingHorizontal: 24,
    },
    stickyPanel: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 14,
      paddingHorizontal: 16,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      backgroundColor: colors.stickyBackground,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 12,
    },
    stickyUser: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    userAvatarRing: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderWidth: 2,
      borderColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    userAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.avatarBackground,
    },
    userBadge: {
      color: colors.accent,
      fontSize: 10,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 1,
    },
    stickyName: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '600',
    },
    stickyScore: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 1,
    },
    stickyRank: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    stickyRankText: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700',
    },
    clubToast: {
      position: 'absolute',
      left: 18,
      right: 18,
      zIndex: 10001,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.24,
      shadowRadius: 18,
      elevation: 16,
    },
    clubToastText: {
      flexShrink: 1,
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '600',
    },
  });
