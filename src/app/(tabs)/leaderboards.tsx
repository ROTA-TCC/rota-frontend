import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LeaderboardPodium } from '@/components/leaderboards/LeaderboardPodium';
import { RankCard } from '@/components/leaderboards/RankCard';
import { LeaderboardList } from '@/components/leaderboards/LeaderboardList';
import { TopClubsList } from '@/components/leaderboards/TopClubCard';
import { useLeaderboardsColors, type LeaderboardsPalette } from '@/constants/leaderboardsTheme';
import {
  getRanking,
  getRankingMe,
  type RankingMember,
} from '@/services/api/rankingService';
import { listClubs } from '@/services/api/clubService';
import { LeaderboardsSkeleton } from '@/components/skeleton/LeaderboardsSkeleton';
import { useT } from '@/providers/I18nProvider';

export default function LeaderboardsScreen() {
  const t = useT();
  const router = useRouter();
  const colors = useLeaderboardsColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [loading, setLoading] = useState(true);
  const [myRank, setMyRank] = useState<RankingMember | null>(null);
  const [top3, setTop3] = useState<RankingMember[]>([]);
  const [bestRunners, setBestRunners] = useState<RankingMember[]>([]);
  const [topClubs, setTopClubs] = useState<{ id: string; name: string; members: number; logoUrl?: string | null; coverUrl?: string | null }[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [ranking, me, clubs] = await Promise.all([
          getRanking({
            period: 'month',
            limit: 10,
            offset: 0,
            compare: 'week',
          }),
          getRankingMe(),
          listClubs(5, 0),
        ]);
        if (!active) return;

        const members = Array.isArray(ranking?.members) ? ranking.members : [];
        setTop3(members.slice(0, 3));
        setBestRunners(members);
        setMyRank(me?.me ?? null);

        if (Array.isArray(clubs)) {
          setTopClubs(
            clubs.map((c: any) => ({
              id: c.id,
              name: c.name,
              members: c.members ?? 0,
              logoUrl: c.logoUrl ?? null,
              coverUrl: c.coverUrl ?? null,
            })),
          );
        }
      } catch {
        // keep empty
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) {
    return <LeaderboardsSkeleton />;
  }

  const openRunnerProfile = (runner: RankingMember) => {
    if (runner.userId) router.push(`/profile/${runner.userId}`);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <LeaderboardPodium onRunnerPress={openRunnerProfile} top3={top3} />
        <RankCard rank={myRank?.rank ?? 0} />
        <LeaderboardList
          title={t("Melhores Corredores")}
          items={bestRunners}
          onPress={() => router.push('/best-runners')}
          onItemPress={openRunnerProfile}
        />
        <TopClubsList
          title={t("Clubes de Corrida Top")}
          clubs={topClubs}
          onPress={() => router.push('/clubs')}
          onClubPress={(club) => router.push(`/clubs/${club.id}`)}
        />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: LeaderboardsPalette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { padding: 16, gap: 12, paddingBottom: 100 },
  });
