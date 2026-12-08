import React, { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useProfileColors, type ProfilePalette } from '@/constants/profileTheme';
import { ProBadge } from '@/components/plans/ProBadge';
import { VerifiedIcon } from './icons';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';

interface ProfileHeaderProps {
  name: string;
  avatarUrl: string;
  followers: number;
  following: number;
  verified?: boolean;
  isPro?: boolean;
  onFollowersPress?: () => void;
  onFollowingPress?: () => void;
}

function formatCompactNumber(value: number) {
  if (value < 1000) {
    return String(value);
  }

  const compact = value / 1000;
  const formatted = Number.isInteger(compact)
    ? String(compact)
    : compact.toFixed(1).replace('.', ',');

  return `${formatted}k`;
}

export function ProfileHeader({
  name,
  avatarUrl,
  followers,
  following,
  verified = false,
  isPro = false,
  onFollowersPress,
  onFollowingPress,
}: ProfileHeaderProps) {
  const t = useT();
  const colors = useProfileColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <View style={styles.avatarWrapper}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} resizeMode="cover" />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Ionicons name="person" size={34} color={colors.textSecondary} />
          </View>
        )}
      </View>

      <View style={styles.nameRow}>
        <Text style={styles.name}>{name}</Text>
        {isPro && <ProBadge size="sm" />}
        {verified && (
          <View style={styles.verifiedBadge} accessibilityLabel={t("Perfil verificado")}>
            <VerifiedIcon size={12} color={colors.accentText} />
          </View>
        )}
      </View>

      <View style={styles.statsRow}>
        <Pressable
          onPress={onFollowersPress}
          disabled={!onFollowersPress}
          hitSlop={8}
          style={({ pressed }) => [styles.statButton, pressed && styles.statPressed]}
          accessibilityRole={onFollowersPress ? 'button' : undefined}
          accessibilityLabel={`${followers} seguidores`}
        >
          <Text style={styles.statValue}>{formatCompactNumber(followers)}</Text>
          <Text style={styles.statLabel}><T k="seguidores" /></Text>
        </Pressable>

        <View style={styles.statDivider} />

        <Pressable
          onPress={onFollowingPress}
          disabled={!onFollowingPress}
          hitSlop={8}
          style={({ pressed }) => [styles.statButton, pressed && styles.statPressed]}
          accessibilityRole={onFollowingPress ? 'button' : undefined}
          accessibilityLabel={`${following} seguindo`}
        >
          <Text style={styles.statValue}>{formatCompactNumber(following)}</Text>
          <Text style={styles.statLabel}><T k="seguindo" /></Text>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (colors: ProfilePalette) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      marginBottom: 22,
    },
    avatarWrapper: {
      width: 90,
      height: 90,
      borderRadius: 45,
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: colors.surface,
      marginBottom: 12,
    },
    avatar: {
      width: '100%',
      height: '100%',
    },
    avatarFallback: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceElevated,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 4,
    },
    name: {
      color: colors.textPrimary,
      fontSize: 20,
      fontWeight: '700',
    },
    verifiedBadge: {
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 18,
      marginTop: 2,
    },
    statButton: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 4,
    },
    statValue: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    statLabel: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '400',
    },
    statDivider: {
      width: 1,
      height: 12,
      backgroundColor: colors.border,
    },
    statPressed: {
      opacity: 0.6,
    },
  });
