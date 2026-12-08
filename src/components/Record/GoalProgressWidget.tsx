import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useRecordColors, type RecordPalette } from '@/constants/recordTheme';
import { T } from '@/i18n/T';

interface GoalProgressWidgetProps {
  progress: number;
  remaining: number;
}

const MIN_PROGRESS = 0;
const MAX_PROGRESS = 100;

/** Comprimento real do traçado original: 10 + 48 + semicircunferência de raio 16.5. */
const GOAL_PATH_LENGTH = 58 + Math.PI * 16.5;

const GOAL_PATH = 'M 32 12 L 22 12 A 16.5 16.5 0 0 0 22 45 L 70 45';

function clampPercentage(value: number): number {
  if (!Number.isFinite(value)) return MIN_PROGRESS;
  return Math.min(MAX_PROGRESS, Math.max(MIN_PROGRESS, value));
}

export function GoalProgressWidget({ progress, remaining }: GoalProgressWidgetProps) {
  const colors = useRecordColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const progressPercent = clampPercentage(progress);
  const roundedProgress = Math.round(progressPercent);
  const progressLength = (GOAL_PATH_LENGTH * progressPercent) / MAX_PROGRESS;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Progresso da meta: ${roundedProgress}%. ${remaining} treinos restantes.`}
      accessibilityValue={{ min: MIN_PROGRESS, max: MAX_PROGRESS, now: roundedProgress }}
    >
      <View style={styles.textGroup}>
        <Text style={styles.title}><T k="Progresso da Meta" /></Text>
        <Text style={styles.subtitle}>{remaining} <T k="treinos restantes" /></Text>
      </View>

      <View style={styles.chart}>
        <Svg width={90} height={60} viewBox="0 0 90 60" fill="none">
          {progressPercent > MIN_PROGRESS ? (
            <>
              <Rect x={31} y={10} width={3} height={4} rx={1} fill={colors.chartLine} />
              <Path
                testID="goal-progress-path"
                d={GOAL_PATH}
                stroke={colors.chartLine}
                strokeWidth={4}
                strokeLinecap="butt"
                strokeLinejoin="miter"
                strokeDasharray={[progressLength, GOAL_PATH_LENGTH]}
              />
            </>
          ) : null}
          <SvgText
            x={46}
            y={29}
            fill={colors.chartText}
            fontSize={10}
            fontWeight="600"
            textAnchor="middle"
            alignmentBaseline="middle"
          >
            {`${roundedProgress}%`}
          </SvgText>
          <Circle
            cx={70}
            cy={45}
            r={5}
            fill={colors.blue}
            stroke={colors.chartDotStroke}
            strokeWidth={1.5}
          />
        </Svg>
      </View>
    </View>
  );
}

const createStyles = (colors: RecordPalette) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 20,
      paddingVertical: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    textGroup: {
      flex: 1,
      gap: 4,
    },
    title: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '500',
    },
    chart: {
      width: 90,
      height: 60,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
