import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/I18nProvider';
import { useSettingsColors, type SettingsPalette } from '@/constants/settingsTheme';
import { getMe, resolveAvatarUrl } from '@/services/api/profileService';
import notificationService from '@/services/api/notificationService';
import { SettingsTopBar } from '@/components/settings/SettingsTopBar';
import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsProfileCard } from '@/components/settings/SettingsProfileCard';
import { SettingsItem } from '@/components/settings/SettingsItem';
import { SettingsToggle } from '@/components/settings/SettingsToggle';
import { LogoutButton } from '@/components/settings/LogoutButton';
import { LogoutConfirmationModal } from '@/components/settings/LogoutConfirmationModal';
import {
  BellIcon,
  BookmarkIcon,
  FileTextIcon,
  GlobeIcon,
  HelpCircleIcon,
  MoonIcon,
  ShieldIcon,
  SlidersIcon,
} from '@/components/settings/icons';
import { CrownIcon } from '@/components/plans/icons';

export default function SettingsScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const { isDark, toggleMode } = useTheme();
  const { t } = useI18n();
  const colors = useSettingsColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [notificationsPaused, setNotificationsPaused] = useState(false);
  const [logoutConfirmationVisible, setLogoutConfirmationVisible] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [profileName, setProfileName] = useState<string>('');
  const [profileUsername, setProfileUsername] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const prefs = await notificationService.getPreferences();
        if (active) setNotificationsPaused(prefs.settings?.pauseAll ?? false);
      } catch {
        // ignore
      }
      try {
        const me = await getMe();
        if (!active || !me) return;
        setProfileName(me.profile?.fullName || me.user?.alias || '');
        setProfileUsername(`@${me.user?.alias ?? ''}`);
        setAvatarUrl(resolveAvatarUrl(me.profile?.avatarUrl) || '');
      } catch {
        // keep mock fallback
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const showComingSoon = (title: string) => {
    Alert.alert(title, t('settings.comingSoon'));
  };

  const handleLogout = () => {
    setLogoutConfirmationVisible(true);
  };

  const handleCancelLogout = () => {
    if (isLoggingOut) return;
    setLogoutConfirmationVisible(false);
  };

  const handleConfirmLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      setLogoutConfirmationVisible(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <SettingsTopBar onBack={() => router.back()} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SettingsGroup>
          <SettingsProfileCard
            name={profileName}
            username={profileUsername}
            avatarUrl={avatarUrl}
            onPress={() => router.push('/edit-profile')}
          />
        </SettingsGroup>

        <SettingsGroup>
          <SettingsItem
            icon={CrownIcon}
            label={t('settings.plan')}
            onPress={() => router.push('/plans')}
          />
        </SettingsGroup>

        <SettingsGroup>
          <SettingsItem
            icon={BellIcon}
            label={t('settings.notificationsCenter')}
            onPress={() => router.push('/notifications')}
          />
          <SettingsItem
            icon={BellIcon}
            label={t('settings.pauseNotifications')}
            trailing={
              <SettingsToggle
                value={notificationsPaused}
                onValueChange={(v) => {
                  setNotificationsPaused(v);
                  notificationService.setPauseAll(v).catch(() => {});
                }}
              />
            }
          />
          <SettingsItem
            icon={SlidersIcon}
            label={t('settings.notificationPreferences')}
            onPress={() => router.push('/notifications-settings')}
          />
          <SettingsItem
            icon={SlidersIcon}
            label={t('settings.generalSettings')}
            onPress={() => router.push('/general-settings')}
          />
        </SettingsGroup>

        <SettingsGroup>
          <SettingsItem
            icon={MoonIcon}
            label={t('settings.darkMode')}
            trailing={<SettingsToggle value={isDark} onValueChange={toggleMode} />}
          />
          <SettingsItem
            icon={GlobeIcon}
            label={t('settings.language')}
            onPress={() => router.push('/idioma')}
          />
          <SettingsItem
            icon={BookmarkIcon}
            label={t('settings.saved')}
            onPress={() => router.push('/salvos')}
          />
        </SettingsGroup>

        <SettingsGroup>
          <SettingsItem
            icon={HelpCircleIcon}
            label={t('settings.faq')}
            onPress={() => router.push('/perguntas-frequentes')}
          />
          <SettingsItem
            icon={FileTextIcon}
            label={t('settings.terms')}
            onPress={() => showComingSoon(t('settings.terms'))}
          />
          <SettingsItem
            icon={ShieldIcon}
            label={t('settings.privacy')}
            onPress={() => showComingSoon(t('settings.privacy'))}
          />
        </SettingsGroup>
      </ScrollView>

      <View style={styles.footer}>
        <LogoutButton onPress={handleLogout} />
      </View>

      <LogoutConfirmationModal
        visible={logoutConfirmationVisible}
        isLoggingOut={isLoggingOut}
        onCancel={handleCancelLogout}
        onConfirm={handleConfirmLogout}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: SettingsPalette) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.screen,
      paddingHorizontal: 18,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      gap: 14,
      paddingBottom: 16,
    },
    footer: {
      paddingTop: 8,
      paddingBottom: 8,
    },
  });
