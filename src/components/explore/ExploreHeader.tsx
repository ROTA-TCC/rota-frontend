import React, { useMemo } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useExploreColors, type ExplorePalette } from '@/constants/exploreTheme';
import { RotaLogo } from '@/components/brand/RotaLogo';
import { BellIcon, PersonIcon } from './icons';
import { useT } from '@/providers/I18nProvider';

interface ExploreHeaderProps {
  avatarUrl?: string;
  onAvatarPress?: () => void;
  onNotificationsPress?: () => void;
}

export function ExploreHeader({
  avatarUrl,
  onAvatarPress,
  onNotificationsPress,
}: ExploreHeaderProps) {
  const t = useT();
  const colors = useExploreColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <RotaLogo height={26} />

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.iconButton}
          activeOpacity={0.7}
          onPress={onNotificationsPress}
          disabled={!onNotificationsPress}
          accessibilityRole="button"
          accessibilityLabel={t("Notificações")}
        >
          <BellIcon size={16} color={colors.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.avatar}
          activeOpacity={0.8}
          onPress={onAvatarPress}
          disabled={!onAvatarPress}
          accessibilityRole="button"
          accessibilityLabel={t("Abrir perfil")}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} resizeMode="cover" />
          ) : (
            <PersonIcon size={20} color={colors.textStoryIcon} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: ExplorePalette) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 4,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    iconButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatar: {
      width: 34,
      height: 34,
      borderRadius: 17,
      overflow: 'hidden',
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
  });
