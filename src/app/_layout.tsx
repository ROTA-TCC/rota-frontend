import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { ActivityDraftProvider } from '@/providers/ActivityDraftProvider';
import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { FeedbackProvider } from '@/providers/FeedbackProvider';
import { NotificationProvider } from '@/providers/NotificationProvider';
import { MapSettingsProvider } from '@/providers/MapSettingsProvider';
import { PlannedRouteProvider } from '@/providers/PlannedRouteProvider';
import { ProfileSetupProvider } from '@/providers/ProfileSetupProvider';
import { SmartwatchProvider } from '@/providers/SmartwatchProvider';
import { ThemeProvider, useTheme } from '@/providers/ThemeProvider';
import { I18nProvider } from '@/providers/I18nProvider';
import { applyScreenOrientation } from '@/services/applyScreenOrientation';
import { readScreenOrientationMode } from '@/services/screenOrientationSetting';
import { getSetting } from '@/services/api/settingsService';
import { applyCookiesAndTrackingPreference, PRIVACY_SETTING_KEYS } from '@/services/privacySettings';

SplashScreen.preventAutoHideAsync();

const PROTECTED_ROOTS = new Set([
  '(tabs)',
  'settings',
  'salvos',
  'edit-profile',
  'best-runners',
  'clubs',
  'activity',
  'run',
  'plans',
  'profile',
  'post',
  'notifications',
  'notifications-settings',
  'general-settings',
  'contagem-regressiva',
  'precisao-do-gps',
  'exibicao-ritmo',
  'unidades-de-medida',
  'orientacao-da-tela',
  'visibilidade-das-atividades',
  'conexoes-de-terceiros',
  'offline-maps',
  'frequencia-dos-audios',
  'limpar-cache-local',
  'sensores-cardiacos',
  'add-shoe',
  'athlete-profile',
  'idioma',
  'perguntas-frequentes',
  'politica-de-privacidade',
  'politica-de-privacidade-completa',
  'relatorio-de-privacidade-da-conta',
  'solicitar-exclusao-de-dados',
]);

function ScreenOrientationApplier() {
  useEffect(() => {
    let active = true;
    readScreenOrientationMode()
      .then((mode) => { if (active) return applyScreenOrientation(mode); })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return null;
}

function PrivacyPreferenceApplier() {
  useEffect(() => {
    let active = true;

    getSetting(PRIVACY_SETTING_KEYS.cookies)
      .then((remote) => {
        if (active && remote.found && typeof remote.value === 'boolean') {
          applyCookiesAndTrackingPreference(remote.value);
        }
      })
      .catch(() => {});

    return () => { active = false; };
  }, []);
  return null;
}

function AuthGate() {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const segmentKey = segments.join('/');

  useEffect(() => {
    if (status !== 'unauthenticated') return;

    const root = segmentKey.split('/')[0];
    if (root && PROTECTED_ROOTS.has(root)) {
      router.replace('/(auth)/login');
    }
  }, [status, segmentKey, router]);

  return null;
}

function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { isDark } = useTheme();
  const { status } = useAuth();

  useEffect(() => {
    if (fontsLoaded && status !== 'bootstrapping') {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, status]);

  if (!fontsLoaded || status === 'bootstrapping') {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthGate />
      <ScreenOrientationApplier />
      <PrivacyPreferenceApplier />
      <Stack
        screenOptions={{
          animation: 'slide_from_right',
          animationDuration: 260,
          gestureEnabled: true,
          contentStyle: {
            backgroundColor: isDark ? '#121212' : '#ffffff',
          },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false }} />
        <Stack.Screen name="notifications-settings" options={{ headerShown: false }} />
        <Stack.Screen name="general-settings" options={{ headerShown: false }} />
        <Stack.Screen name="contagem-regressiva" options={{ headerShown: false }} />
        <Stack.Screen name="precisao-do-gps" options={{ headerShown: false }} />
        <Stack.Screen name="exibicao-ritmo" options={{ headerShown: false }} />
        <Stack.Screen name="unidades-de-medida" options={{ headerShown: false }} />
        <Stack.Screen name="orientacao-da-tela" options={{ headerShown: false }} />
        <Stack.Screen name="visibilidade-das-atividades" options={{ headerShown: false }} />
        <Stack.Screen name="conexoes-de-terceiros" options={{ headerShown: false }} />
        <Stack.Screen name="offline-maps" options={{ headerShown: false }} />
        <Stack.Screen name="frequencia-dos-audios" options={{ headerShown: false }} />
        <Stack.Screen name="limpar-cache-local" options={{ headerShown: false }} />
        <Stack.Screen name="sensores-cardiacos" options={{ headerShown: false }} />
        <Stack.Screen name="idioma" options={{ headerShown: false }} />
        <Stack.Screen name="salvos" options={{ headerShown: false }} />
        <Stack.Screen name="politica-de-privacidade" options={{ headerShown: false }} />
        <Stack.Screen name="politica-de-privacidade-completa" options={{ headerShown: false }} />
        <Stack.Screen name="relatorio-de-privacidade-da-conta" options={{ headerShown: false }} />
        <Stack.Screen name="solicitar-exclusao-de-dados" options={{ headerShown: false }} />
        <Stack.Screen name="termos" options={{ headerShown: false }} />
        <Stack.Screen name="perguntas-frequentes" options={{ headerShown: false }} />
        <Stack.Screen name="add-shoe" options={{ headerShown: false }} />
        <Stack.Screen name="athlete-profile" options={{ headerShown: false }} />
        <Stack.Screen name="edit-profile" options={{ headerShown: false }} />
        <Stack.Screen name="best-runners" options={{ headerShown: false }} />
        <Stack.Screen name="clubs" options={{ headerShown: false }} />
        <Stack.Screen name="plans" options={{ headerShown: false }} />
        <Stack.Screen name="profile/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="post/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="activity/daily" options={{ headerShown: false }} />
        <Stack.Screen name="activity/heart-rate" options={{ headerShown: false }} />
        <Stack.Screen name="activity/calories" options={{ headerShown: false }} />
        <Stack.Screen
          name="activity/[id]"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="run/active-run"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="run/activity-details"
          options={{ headerShown: false, gestureEnabled: false }}
        />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    'Eina03-SemiBold': require('../../assets/fonts/Eina03-SemiBold.ttf'),
  });

  return (
    <ThemeProvider>
      <I18nProvider>
        <FeedbackProvider>
          <MapSettingsProvider>
            <AuthProvider>
              <NotificationProvider>
                <ProfileSetupProvider>
                  <ActivityDraftProvider>
                    <PlannedRouteProvider>
                      <SmartwatchProvider>
                        <RootNavigator fontsLoaded={loaded} />
                      </SmartwatchProvider>
                    </PlannedRouteProvider>
                  </ActivityDraftProvider>
                </ProfileSetupProvider>
              </NotificationProvider>
            </AuthProvider>
          </MapSettingsProvider>
        </FeedbackProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
