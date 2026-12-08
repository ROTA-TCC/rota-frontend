import React, { useMemo, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Pressable, Animated } from 'react-native';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useMapColors, type MapPalette } from '@/constants/mapTheme';
import { useMapSettings } from '@/providers/MapSettingsProvider';
import { useT } from '@/providers/I18nProvider';

interface MapFabProps {
  onOpenLayers?: () => void;
  onCreateRoute?: () => void;
  onLocate?: () => void;
}

export const MapFab = ({
  onOpenLayers,
  onCreateRoute,
  onLocate,
}: MapFabProps = {}) => {
  const t = useT();
  const colors = useMapColors();
  const { settings } = useMapSettings();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);
  const [animation] = useState(() => new Animated.Value(0));
  const activeLayerCount =
    settings.layers.length +
    (settings.heatmap ? 1 : 0) +
    (settings.terrain ? 1 : 0);

  const closeFab = () => {
    Animated.timing(animation, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setActive(false);
      setVisible(false);
    });
  };

  const toggleFab = () => {
    if (active) {
      closeFab();
    } else {
      setActive(true);
      setVisible(true);
      Animated.spring(animation, {
        toValue: 1,
        friction: 6,
        tension: 45,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleOpenLayers = () => {
    closeFab();
    onOpenLayers?.();
  };

  const handleCreateRoute = () => {
    closeFab();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => undefined
    );
    onCreateRoute?.();
  };

  const handleLocate = () => {
    closeFab();
    onLocate?.();
  };

  const translateY1 = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -60],
  });

  const translateY2 = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -120],
  });

  const translateY3 = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -180],
  });

  const scale = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });

  const rotateMain = animation.interpolate({
    inputRange: [0, 1],
    outputRange: ['-90deg', '0deg'],
  });

  return (
    <View style={styles.container}>
      {visible && (
        <>
          <Animated.View
            style={[
              styles.subFab,
              {
                opacity: animation,
                transform: [{ translateY: translateY3 }, { scale }],
              },
            ]}
          >
            <Pressable
              style={styles.subFabButton}
              onPress={handleOpenLayers}
              accessibilityRole="button"
              accessibilityLabel={t("Abrir configurações e camadas do mapa")}
            >
              <Ionicons name="layers" size={18} color={colors.textPrimary} />
              {activeLayerCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{activeLayerCount}</Text>
                </View>
              ) : null}
            </Pressable>
          </Animated.View>

          <Animated.View
            style={[
              styles.subFab,
              {
                opacity: animation,
                transform: [{ translateY: translateY2 }, { scale }],
              },
            ]}
          >
            <Pressable
              style={styles.subFabButton}
              onPress={handleLocate}
              accessibilityRole="button"
              accessibilityLabel={t("Centralizar o mapa na minha localização")}
            >
              <Ionicons name="locate" size={18} color={colors.textPrimary} />
            </Pressable>
          </Animated.View>

          <Animated.View
            style={[
              styles.subFab,
              {
                opacity: animation,
                transform: [{ translateY: translateY1 }, { scale }],
              },
            ]}
          >
            <Pressable
              style={styles.subFabButton}
              onPress={handleCreateRoute}
              accessibilityRole="button"
              accessibilityLabel={t("Criar rota")}
              accessibilityHint={t("Inicia o desenho de uma nova rota no mapa")}
            >
              <FontAwesome5 name="pencil-alt" size={18} color={colors.textPrimary} />
            </Pressable>
          </Animated.View>
        </>
      )}

      <TouchableOpacity style={styles.mainFab} onPress={toggleFab} activeOpacity={0.8}>
        <Animated.View style={{ transform: [{ rotate: rotateMain }] }}>
          <Ionicons name="ellipsis-horizontal" size={22} color={colors.textPrimary} />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
};

const createStyles = (colors: MapPalette) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      right: 16,
      bottom: 235,
      width: 48,
      height: 48,
    },
    mainFab: {
      width: 48,
      height: 48,
      backgroundColor: colors.surfaceStrong,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 24,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 5,
      shadowColor: colors.shadow,
      shadowOpacity: 0.4,
      shadowRadius: 12,
      elevation: 5,
    },
    subFab: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      width: 48,
      height: 48,
      backgroundColor: colors.surface,
      borderRadius: 24,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    subFabButton: {
      width: '100%',
      height: '100%',
      borderRadius: 24,
      justifyContent: 'center',
      alignItems: 'center',
    },
    badge: {
      position: 'absolute',
      top: -2,
      right: -2,
      backgroundColor: colors.badgeBackground,
      width: 18,
      height: 18,
      borderRadius: 9,
      justifyContent: 'center',
      alignItems: 'center',
    },
    badgeText: {
      color: colors.badgeText,
      fontSize: 10,
      fontWeight: '800',
      textAlign: 'center',
      lineHeight: 18,
      includeFontPadding: false,
    },
  });
