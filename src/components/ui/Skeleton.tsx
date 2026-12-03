import React, { useCallback, useEffect, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/providers/ThemeProvider';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type SkeletonVariant = 'text' | 'circle' | 'card';

export interface SkeletonProps {
  /** Largura do skeleton (ex: '100%', 200, 120). */
  width?: number | string;
  /** Altura do skeleton em pixels. */
  height?: number;
  /** Raio da borda (ignorado quando variant é 'circle' ou 'card'). */
  borderRadius?: number;
  /** Variante visual do skeleton. */
  variant?: SkeletonVariant;
  /** Estilos adicionais (sobrescrevem os padrões). */
  style?: ViewStyle;
  /** Controla se a animação está ativa. */
  isLoading?: boolean;
  /**
   * Rótulo de acessibilidade. Deixe vazio nos blocos individuais e use
   * `SkeletonGroup` no container para evitar anúncios repetidos.
   */
  accessibilityLabel?: string;
  /** Duração de um ciclo da animação em ms. */
  animationDuration?: number;
}

const DEFAULT_HEIGHT = 16;
const DEFAULT_BORDER_RADIUS = 8;
const DEFAULT_ANIMATION_DURATION = 1400;

/**
 * Skeleton profissional com efeito shimmer (gradiente deslizante).
 *
 * - Cores neutras, adaptadas ao tema claro/escuro (sem cores de marca).
 * - Animação performânt (useNativeDriver) a 60 fps.
 * - Respeita a preferência de "reduzir movimento" do sistema.
 * - Variantes: text (linha), circle (avatar), card (botão/card).
 * - Largura medida automaticamente via onLayout.
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = DEFAULT_HEIGHT,
  borderRadius = DEFAULT_BORDER_RADIUS,
  variant = 'text',
  style,
  isLoading = true,
  accessibilityLabel,
  animationDuration = DEFAULT_ANIMATION_DURATION,
}) => {
  const { isDark } = useTheme();
  const reduceMotion = useReducedMotion();
  const [measuredWidth, setMeasuredWidth] = useState<number>(0);
  const [translateX] = useState(() => new Animated.Value(0));

  // Tons neutros: contraste suficiente sobre cards e sobre o fundo da tela.
  const baseColor = isDark ? '#232329' : '#E6E8EB';
  const highlightColor = isDark ? '#2E2E36' : '#F5F6F8';
  const shineWidth = Math.max(measuredWidth * 0.6, 80);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setMeasuredWidth(event.nativeEvent.layout.width);
  }, []);

  useEffect(() => {
    if (!isLoading || reduceMotion || measuredWidth === 0) {
      translateX.setValue(0);
      return undefined;
    }

    const start = -shineWidth;
    const end = measuredWidth;

    translateX.setValue(start);

    const animation = Animated.loop(
      Animated.timing(translateX, {
        toValue: end,
        duration: animationDuration,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );

    animation.start();

    return () => {
      animation.stop();
      translateX.setValue(0);
    };
  }, [animationDuration, isLoading, measuredWidth, reduceMotion, shineWidth, translateX]);

  const radius =
    variant === 'circle'
      ? (typeof height === 'number' ? height : DEFAULT_HEIGHT) / 2
      : variant === 'card'
        ? 16
        : borderRadius;

  const isAccessible = Boolean(accessibilityLabel);

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        { width, height, borderRadius: radius, backgroundColor: baseColor },
        style,
      ] as ViewStyle[]}
      accessibilityLabel={accessibilityLabel}
      accessibilityLiveRegion={isAccessible ? 'polite' : 'none'}
      accessible={isAccessible && isLoading}
    >
      {isLoading && !reduceMotion && (
        <Animated.View
          style={[
            styles.shine,
            {
              transform: [{ translateX }],
              width: shineWidth,
              height: '100%',
              borderRadius: radius,
            },
          ] as ViewStyle[]}
        >
          <LinearGradient
            colors={[baseColor, highlightColor, baseColor]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
