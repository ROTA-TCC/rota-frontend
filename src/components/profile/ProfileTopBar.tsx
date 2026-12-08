import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useProfileColors, type ProfilePalette } from '@/constants/profileTheme';
import { SettingsIcon } from './icons';
import { StreakFlameIcon } from './StreakFlameIcon';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';

interface ProfileTopBarProps {
  /** Dias consecutivos com atividade (ofensiva atual). */
  streakDays: number;
  /** Se já houve atividade hoje. */
  todayActive?: boolean;
  onSettingsPress?: () => void;
}

export function ProfileTopBar({ streakDays, todayActive = false, onSettingsPress }: ProfileTopBarProps) {
  const t = useT();
  const colors = useProfileColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const active = streakDays > 0;

  return (
    <View style={styles.container}>
      <Text style={styles.title}><T k="Meu perfil" /></Text>

      <View style={styles.actions}>
        <View
          style={styles.experienceBadge}
          accessible
          accessibilityLabel={`${streakDays} ${streakDays === 1 ? 'dia consecutivo' : 'dias consecutivos'}`}
        >
          <StreakFlameIcon active={active} todayActive={todayActive} size={16} />
          <Text style={styles.experienceText}>{streakDays}</Text>
        </View>

        <TouchableOpacity
          style={styles.settingsButton}
          activeOpacity={0.7}
          onPress={onSettingsPress}
          accessibilityRole="button"
          accessibilityLabel={t("Configurações")}
          testID="profile-settings"
        >
          <SettingsIcon size={18} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: ProfilePalette) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingTop: 6,
      paddingBottom: 20,
    },
    title: {
      color: colors.textPrimary,
      fontSize: 22,
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    experienceBadge: {
      height: 38,
      paddingHorizontal: 14,
      borderRadius: 19,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    experienceText: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '600',
    },
    settingsButton: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
