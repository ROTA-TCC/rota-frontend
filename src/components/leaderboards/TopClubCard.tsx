import React, { useMemo, useState } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { BrandColors } from '@/constants/palette';
import { useLeaderboardsColors, type LeaderboardsPalette } from '@/constants/leaderboardsTheme';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { T } from '@/i18n/T';

interface TopClub {
  id: string;
  name: string;
  members: number;
  logoUrl?: string | null;
  coverUrl?: string | null;
}

/**
 * Logo real do clube (servido pelo backend em /uploads ou /assets).
 * Cai para um ícone profissional quando não há imagem ou ela falha ao carregar.
 */
const ClubAvatar = ({ uri, styles }: { uri?: string | null; styles: any }) => {
  const resolved = resolveMediaUrl(uri ?? null);
  const [failed, setFailed] = useState(false);

  if (!resolved || failed) {
    return (
      <View style={styles.clubIcon}>
        <FontAwesome5 name="users" size={20} color={BrandColors.orange} />
      </View>
    );
  }

  return (
    <Image
      source={resolved}
      style={styles.clubLogo}
      contentFit="cover"
      cachePolicy="memory-disk"
      transition={150}
      onError={() => setFailed(true)}
      accessibilityIgnoresInvertColors
    />
  );
};

export const TopClubsList = ({
  title,
  clubs,
  onPress,
  onClubPress,
}: {
  title: string;
  clubs: TopClub[];
  onPress?: () => void;
  onClubPress?: (club: TopClub) => void;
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
      <View style={styles.list}>
        {clubs.map((club, index) => (
          <Pressable
            key={club.id ?? index}
            onPress={onClubPress ? () => onClubPress(club) : undefined}
            disabled={!onClubPress}
            accessibilityRole={onClubPress ? 'button' : undefined}
            accessibilityLabel={onClubPress ? `Ver clube ${club.name}` : undefined}
            style={({ pressed }) => [
              styles.item,
              index !== clubs.length - 1 && styles.itemSeparator,
              pressed && styles.itemPressed,
            ]}
          >
            <View style={styles.itemLeft}>
              <ClubAvatar uri={club.logoUrl} styles={styles} />
              <View>
                <Text style={styles.name}>{club.name}</Text>
                <View style={styles.clubSub}>
                  <FontAwesome5 name="user" size={10} color={colors.textSecondary} />
                  <Text style={styles.sub}>{club.members.toLocaleString()} <T k="membros" /></Text>
                </View>
              </View>
            </View>
            {onClubPress ? (
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            ) : null}
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const createStyles = (colors: LeaderboardsPalette) =>
  StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: 20, padding: 20, gap: 20 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerPressed: { opacity: 0.7 },
    headerText: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
    list: { gap: 16 },
    item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    itemPressed: { opacity: 0.6 },
    itemSeparator: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 16 },
    itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    clubIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.cardAlt, justifyContent: 'center', alignItems: 'center' },
    clubLogo: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.cardAlt },
    name: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
    sub: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
    clubSub: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  });
