import React, { useMemo } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLeaderboardsColors, type LeaderboardsPalette } from '@/constants/leaderboardsTheme';
import type { RankingMember } from '@/services/api/rankingService';
import { UserAvatar } from '@/components/common/UserAvatar';
import { T } from '@/i18n/T';

export const LeaderboardList = ({
  title,
  items,
  onPress,
  onItemPress,
}: {
  title: string;
  items: RankingMember[];
  onPress?: () => void;
  onItemPress?: (item: RankingMember) => void;
}) => {
  const colors = useLeaderboardsColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        hitSlop={8}
        style={({ pressed }) => [styles.header, pressed && styles.headerPressed]}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={onPress ? `Ver ${title} completo` : undefined}
      >
        <Text style={styles.headerText}>{title}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
      </Pressable>
      {items.map((item) => (
        <Pressable
          key={item.userId}
          onPress={onItemPress ? () => onItemPress(item) : undefined}
          disabled={!onItemPress}
          accessibilityRole={onItemPress ? 'button' : undefined}
          accessibilityLabel={onItemPress ? `Ver perfil de ${item.alias}` : undefined}
          style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
        >
          <View style={styles.itemLeft}>
            <View style={styles.avatar}>
              <UserAvatar
                uri={item.avatarUrl}
                style={styles.avatarImg}
                label={`Foto de ${item.alias}`}
              />
            </View>
            <View>
              <Text style={styles.name}>{item.alias}</Text>
              <Text style={styles.sub}>{item.points} <T k="pontos" /></Text>
            </View>
          </View>
          <View style={styles.itemRight}>
            <Text style={styles.rank}>{item.rank}</Text>
            <MaterialCommunityIcons
              name={
                item.direction === 'down'
                  ? 'chevron-double-down'
                  : item.direction === 'same'
                    ? 'minus'
                    : item.direction === 'new'
                      ? 'star-four-points-outline'
                      : 'chevron-double-up'
              }
              size={18}
              color={
                item.direction === 'down'
                  ? colors.negative
                  : item.direction === 'up' || item.direction === undefined
                    ? colors.positive
                    : colors.textSecondary
              }
            />
          </View>
        </Pressable>
      ))}
    </View>
  );
};

const createStyles = (colors: LeaderboardsPalette) =>
  StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: 20, padding: 20, gap: 20 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerPressed: { opacity: 0.7 },
    headerText: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
    item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    itemPressed: { opacity: 0.6 },
    itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.avatarBackground },
    avatarImg: { width: '100%', height: '100%', borderRadius: 22 },
    name: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
    sub: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
    itemRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    rank: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  });
