import React, { useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/providers/ThemeProvider';

import { ActivityControlsContent } from './ActivityControlsContent';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';
import type { LiveSegment } from '@/utils/liveSegments';
import type { RunLap } from '@/types/run';

const EXPANDED_HEIGHT = 470;

type BottomPanelProps = {
  isPaused: boolean;
  stats: {
    time: string;
    pace: string;
    paceLabel: string;
    distanceLabel?: string;
    statusText: string;
    distance: string;
  };
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onExpand: () => void;
  isControlsVisible?: boolean;
  onOpenControls?: () => void;
  onCloseControls?: () => void;
  onCreateRoute?: () => void;
  onOpenSettings?: () => void;
  onOpenSmartwatch?: () => void;
  /** Live Segments (splits por km) da corrida em andamento. */
  liveSegments?: LiveSegment[];
  /** Localização atual [latitude, longitude]. */
  currentLocation?: [number, number] | null;
  /** Voltas registradas manualmente. */
  laps?: RunLap[];
  /** Registra uma volta. */
  onRecordLap?: () => void;
  /** Sincroniza o modo de navegação. */
  onNavigationEnabledChange?: (enabled: boolean) => void;
};

export default function BottomPanel({
  isPaused,
  stats,
  onPause,
  onResume,
  onFinish,
  onExpand,
  isControlsVisible = false,
  onOpenControls,
  onCloseControls,
  onCreateRoute,
  onOpenSettings,
  onOpenSmartwatch,
  liveSegments,
  currentLocation,
  laps,
  onRecordLap,
  onNavigationEnabledChange,
}: BottomPanelProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const dragY = useSharedValue(isControlsVisible ? -EXPANDED_HEIGHT : 0);

  const palette = useMemo(
    () =>
      isDark
        ? {
            card: '#1e1e1e',
            screen: '#121212',
            text: '#ffffff',
            textMuted: '#b0b0b0',
            handle: 'rgba(255, 255, 255, 0.4)',
            finishBackground: '#ffffff',
            finishText: '#000000',
          }
        : {
            card: '#FFFFFF',
            screen: '#F5F5F7',
            text: '#111113',
            textMuted: '#6B7280',
            handle: 'rgba(0, 0, 0, 0.2)',
            finishBackground: '#111113',
            finishText: '#FFFFFF',
          },
    [isDark]
  );

  const styles = useMemo(() => createStyles(palette), [palette]);

  const openControls = useCallback(() => {
    onOpenControls?.();
  }, [onOpenControls]);

  const closeControls = useCallback(() => {
    onCloseControls?.();
  }, [onCloseControls]);

  useEffect(() => {
    dragY.set(withSpring(isControlsVisible ? -EXPANDED_HEIGHT : 0, {
      damping: 24,
      stiffness: 240,
      mass: 0.9,
    }));
  }, [dragY, isControlsVisible]);

  // Não é Modal: a parte de baixo sobe e revela o conteúdo escondido.
  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-10, 10])
        .failOffsetX([-24, 24])
        .cancelsTouchesInView(true)
        .onUpdate((event) => {
          const base = isControlsVisible ? -EXPANDED_HEIGHT : 0;
          const next = base + event.translationY;
          dragY.set(Math.min(0, Math.max(-EXPANDED_HEIGHT, next)));
        })
        .onEnd((event) => {
          const shouldExpand = isControlsVisible
            ? !(event.translationY > 85 || event.velocityY > 650)
            : event.translationY < -45 || event.velocityY < -650;

          if (shouldExpand) {
            runOnJS(openControls)();
          } else {
            runOnJS(closeControls)();
          }

          dragY.set(withSpring(shouldExpand ? -EXPANDED_HEIGHT : 0, {
            damping: 24,
            stiffness: 240,
            mass: 0.9,
          }));
        }),
    [closeControls, dragY, isControlsVisible, openControls]
  );

  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.value }],
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[styles.container, dragStyle]}>
        <View style={styles.statsCardWrapper}>
          <View style={styles.statsCard}>
            <View style={[styles.statsHeader, isPaused && styles.statsHeaderPaused]}>
              <Text style={[styles.headerText, isPaused && styles.headerTextPaused]}>
                {stats.statusText}
              </Text>
              <TouchableOpacity
                style={styles.expandButton}
                activeOpacity={0.7}
                onPress={onExpand}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t("Expandir estatísticas da corrida")}
              >
                <Ionicons
                  name="expand-outline"
                  size={18}
                  color={isPaused ? '#000' : palette.text}
                />
              </TouchableOpacity>
            </View>
            <View style={styles.statsBody}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.time}</Text>
                <Text style={styles.statLabel}><T k="Tempo" /></Text>
              </View>
              <View style={styles.statItemCenter}>
                <Text style={styles.statValueGiant}>{stats.pace}</Text>
                <Text style={styles.statLabel}>{stats.paceLabel}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.distance}</Text>
                <Text style={styles.statLabel}>{stats.distanceLabel ?? 'Distância (km)'}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.controlsCard, { paddingBottom: isControlsVisible ? 0 : Math.max(insets.bottom, 12) + 12 }]}>
          <View style={styles.dragHandleButton}>
            <View style={styles.dragHandle} />
          </View>

          <View style={styles.actionButtonsWrapper}>
            {!isPaused ? (
              <TouchableOpacity
                style={[styles.btnAction, styles.btnPause]}
                onPress={onPause}
                accessibilityRole="button"
                accessibilityLabel={t("Pausar corrida")}
              >
                <Ionicons name="pause" size={20} color="#000" />
                <Text style={styles.btnTextWhite}><T k="Pausar" /></Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.pausedActionsContainer}>
                <TouchableOpacity
                  style={[styles.btnAction, styles.btnResume]}
                  onPress={onResume}
                  accessibilityRole="button"
                  accessibilityLabel={t("Retomar corrida")}
                >
                  <Ionicons name="play" size={20} color="#000" />
                  <Text style={styles.btnTextWhite}><T k="Retomar" /></Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.btnAction, styles.btnFinish]}
                  onPress={onFinish}
                  accessibilityRole="button"
                  accessibilityLabel={t("Concluir corrida")}
                >
                  <Ionicons name="stop" size={20} color={palette.finishText} />
                  <Text style={styles.btnTextBlack}><T k="Concluir" /></Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Conteúdo inicialmente escondido embaixo; o arraste revela, não abre outra tela. */}
        <Animated.View
          style={[styles.expandedCard, { paddingBottom: Math.max(insets.bottom, 12) + 12 }]}
          pointerEvents={isControlsVisible ? 'auto' : 'none'}
        >
          <ActivityControlsContent
            onClose={closeControls}
            onCreateRoute={onCreateRoute}
            onOpenSettings={onOpenSettings}
            onOpenSmartwatch={onOpenSmartwatch}
            liveSegments={liveSegments}
            currentLocation={currentLocation}
            laps={laps}
            onRecordLap={onRecordLap}
            onNavigationEnabledChange={onNavigationEnabledChange}
          />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const createStyles = (palette: {
  card: string;
  screen: string;
  text: string;
  textMuted: string;
  handle: string;
  finishBackground: string;
  finishText: string;
}) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      bottom: 0,
      width: '100%',
      zIndex: 20,
      elevation: 10,
      overflow: 'visible',
    },
    statsCardWrapper: {
      paddingHorizontal: 16,
      marginBottom: 16,
      zIndex: 2,
      elevation: 12,
    },
    statsCard: {
      backgroundColor: palette.card,
      borderRadius: 12,
      overflow: 'hidden',
    },
    statsHeader: {
      paddingVertical: 10,
      backgroundColor: palette.card,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
    },
    statsHeaderPaused: {
      backgroundColor: '#FE9900',
    },
    headerText: {
      color: palette.text,
      fontWeight: '700',
      fontSize: 13,
      textTransform: 'uppercase',
    },
    headerTextPaused: {
      color: '#000000',
    },
    expandButton: {
      position: 'absolute',
      right: 8,
      top: 0,
      bottom: 0,
      width: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statsBody: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 16,
    },
    statItem: {
      alignItems: 'center',
    },
    statItemCenter: {
      alignItems: 'center',
      marginBottom: -2,
    },
    statValue: {
      fontSize: 20,
      fontWeight: '700',
      color: palette.text,
      marginBottom: 2,
    },
    statValueGiant: {
      fontSize: 34,
      fontWeight: '700',
      color: palette.text,
      marginBottom: 2,
    },
    statLabel: {
      fontSize: 12,
      color: palette.textMuted,
    },
    controlsCard: {
      backgroundColor: palette.screen,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingTop: 18,
      paddingHorizontal: 16,
      alignItems: 'center',
      zIndex: 1,
    },
    expandedCard: {
      position: 'absolute',
      top: '100%',
      left: 0,
      right: 0,
      height: EXPANDED_HEIGHT,
      backgroundColor: palette.screen,
      paddingTop: 10,
      paddingHorizontal: 16,
      zIndex: 3,
      overflow: 'hidden',
    },
    dragHandleButton: {
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      paddingVertical: 6,
      marginBottom: 8,
    },
    dragHandle: {
      width: 38,
      height: 4,
      backgroundColor: palette.handle,
      borderRadius: 2,
    },
    actionButtonsWrapper: {
      width: '100%',
      height: 52,
    },
    btnAction: {
      height: 52,
      borderRadius: 26,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
    },
    btnPause: {
      backgroundColor: '#FE9900',
      width: '100%',
    },
    pausedActionsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
      height: '100%',
    },
    btnResume: {
      backgroundColor: '#FE9900',
      width: '48%',
    },
    btnFinish: {
      backgroundColor: palette.finishBackground,
      width: '48%',
    },
    btnTextWhite: {
      color: '#000000',
      fontSize: 15,
      fontWeight: '700',
    },
    btnTextBlack: {
      color: palette.finishText,
      fontSize: 15,
      fontWeight: '700',
    },
  });
