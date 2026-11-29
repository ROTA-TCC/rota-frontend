import React, { useMemo } from 'react';
import { StyleSheet, View, Text, Image, TouchableOpacity } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { useLeaderboardsColors, type LeaderboardsPalette } from '@/constants/leaderboardsTheme';

type LeaderboardPodiumProps = {
  onTriggerConfetti?: () => void;
  top3?: { rank: number; name: string; points: number; image?: string }[];
};

const DEFAULT_IMG = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80';

export const LeaderboardPodium = ({ onTriggerConfetti, top3 }: LeaderboardPodiumProps) => {
  const colors = useLeaderboardsColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const first = top3?.find((t) => t.rank === 1) ?? top3?.[0];
  const second = top3?.find((t) => t.rank === 2) ?? top3?.[1];
  const third = top3?.find((t) => t.rank === 3) ?? top3?.[2];

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Classificações</Text>

      <View style={styles.podiumContainer}>
        <PodiumCol
          rank={2}
          name={second?.name ?? '-'}
          points={`${second?.points ?? 0} pt`}
          image={second?.image ?? DEFAULT_IMG}
          styles={styles}
        />
        <PodiumCol
          rank={1}
          name={first?.name ?? '-'}
          points={`${first?.points ?? 0} pt`}
          image={first?.image ?? DEFAULT_IMG}
          isFirst
          onPress={onTriggerConfetti}
          styles={styles}
        />
        <PodiumCol
          rank={3}
          name={third?.name ?? '-'}
          points={`${third?.points ?? 0} pt`}
          image={third?.image ?? DEFAULT_IMG}
          styles={styles}
        />
      </View>
    </View>
  );
};

const PodiumCol = ({ rank, name, points, image, isFirst, onPress, styles }: any) => (
  <TouchableOpacity
    activeOpacity={1}
    onPress={onPress}
    style={[styles.podiumCol, isFirst && styles.first]}
  >
    <View style={[styles.awardIcon, rank === 1 ? styles.trophy : styles.star]}>
      {rank === 1 ? (
        <FontAwesome5 name="trophy" size={20} color="#FFD700" />
      ) : (
        <FontAwesome5
          name="star"
          size={20}
          color={rank === 2 ? '#C0C0C0' : '#CD7F32'}
        />
      )}
      {rank !== 1 && <Text style={styles.rankNum}>{rank}</Text>}
    </View>
    <View style={styles.avatarRing}>
      <Image source={{ uri: image }} style={styles.avatarImg} />
    </View>
    <Text style={styles.userName}>{name}</Text>
    <Text style={styles.userPts}>{points}</Text>
  </TouchableOpacity>
);

const createStyles = (colors: LeaderboardsPalette) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 24,
      padding: 24,
      alignItems: 'center',
      position: 'relative',
    },
    title: { color: colors.textPrimary, fontSize: 22, fontWeight: '700', marginBottom: 4 },
    subtitle: { color: colors.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 0 },
    podiumContainer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 20,
      marginTop: 24,
    },
    podiumCol: { alignItems: 'center' },
    first: { marginBottom: 20 },
    awardIcon: { marginBottom: 8, justifyContent: 'center', alignItems: 'center' },
    star: { position: 'relative' },
    trophy: {},
    rankNum: { position: 'absolute', fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
    avatarRing: {
      width: 64,
      height: 64,
      borderRadius: 32,
      marginBottom: 12,
      borderWidth: 2,
      borderColor: colors.card,
    },
    avatarImg: { width: '100%', height: '100%', borderRadius: 32 },
    userName: { color: colors.accent, fontSize: 12, fontWeight: '700', marginBottom: 2 },
    userPts: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  });
