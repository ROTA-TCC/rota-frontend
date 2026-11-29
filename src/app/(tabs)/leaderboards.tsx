import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, ScrollView, View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { LeaderboardPodium } from '@/components/leaderboards/LeaderboardPodium';
import { RankCard } from '@/components/leaderboards/RankCard';
import { LeaderboardList } from '@/components/leaderboards/LeaderboardList';
import { TopClubsList } from '@/components/leaderboards/TopClubCard';
import { Confetti, ConfettiRef } from '@/components/leaderboards/Confetti';
import { useLeaderboardsColors, type LeaderboardsPalette } from '@/constants/leaderboardsTheme';
import { getRanking, getRankingMe } from '@/services/api/rankingService';
import { listClubs } from '@/services/api/clubService';
import { Skeleton } from '@/components/ui/Skeleton';

export default function LeaderboardsScreen() {
  const router = useRouter();
  const confettiRef = useRef<ConfettiRef>(null);
  const colors = useLeaderboardsColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [loading, setLoading] = useState(true);
  const [myRank, setMyRank] = useState(0);
  const [top3, setTop3] = useState<{ rank: number; name: string; points: number; image?: string }[]>([]);
  const [bestRunners, setBestRunners] = useState<{ name: string; points: number; rank: number; direction: 'up'; image: string }[]>([]);
  const [topClubs, setTopClubs] = useState<{ name: string; members: number }[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [ranking, me, clubs] = await Promise.all([
          getRanking({ limit: 10, offset: 0 }),
          getRankingMe(),
          listClubs(5, 0),
        ]);
        if (!active) return;
        const members = Array.isArray(ranking?.members) ? ranking.members : [];
        setTop3(
          members.slice(0, 3).map((m: any) => ({
            rank: m.rank,
            name: m.alias,
            points: m.points,
            image: m.avatarUrl || undefined,
          })),
        );
        setBestRunners(
          members.map((m: any) => ({
            name: m.alias,
            points: m.points,
            rank: m.rank,
            direction: 'up' as const,
            image: m.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
          })),
        );
        if (me?.me?.rank) setMyRank(me.me.rank);
        if (Array.isArray(clubs)) {
          setTopClubs(clubs.map((c: any) => ({ name: c.name, members: c.members ?? 0 })));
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
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', gap: 12 }]}>
        <Skeleton height={120} borderRadius={24} />
        <Skeleton height={60} borderRadius={12} />
        <Skeleton height={60} borderRadius={12} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <LeaderboardPodium onTriggerConfetti={() => confettiRef.current?.fire()} top3={top3} />
        <RankCard rank={myRank || 0} />
        <LeaderboardList
          title="Melhores Corredores"
          items={bestRunners}
          onPress={() => router.push('/best-runners')}
        />
        <TopClubsList
          title="Clubes de Corrida Top"
          clubs={topClubs}
          onPress={() => router.push('/clubs')}
        />
      </ScrollView>

      <Confetti ref={confettiRef} count={80} manualstart={true} />
    </View>
  );
}

const createStyles = (colors: LeaderboardsPalette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { padding: 16, gap: 12, paddingBottom: 100 },
  });