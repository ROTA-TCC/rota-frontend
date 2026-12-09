import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useRecordColors, type RecordPalette } from '@/constants/recordTheme';
import { T } from '@/i18n/T';

interface GoalProgressWidgetProps {
  progress: number;
  remaining: number;
  /** Distingue uma meta real de 0% de uma resposta ausente ou uma falha de carregamento. */
  available?: boolean;
}

const MIN_PROGRESS = 0;
const MAX_PROGRESS = 100;

const LINE_IN_LENGTH = 10;
const ARC_LENGTH = Math.PI * 16.5;
const LINE_OUT_LENGTH = 48;
const ARC_RADIUS = 16.5;
const ARC_CENTER_X = 22;
const ARC_CENTER_Y = 28.5;

/** Comprimento real do traçado original: 10 + 48 + semicircunferência de raio 16.5. */
const GOAL_PATH_LENGTH = LINE_IN_LENGTH + ARC_LENGTH + LINE_OUT_LENGTH;

const GOAL_PATH = 'M 32 12 L 22 12 A 16.5 16.5 0 0 0 22 45 L 70 45';

interface GoalPoint {
  x: number;
  y: number;
}

function clampPercentage(value: number): number {
  if (!Number.isFinite(value)) return MIN_PROGRESS;
  return Math.min(MAX_PROGRESS, Math.max(MIN_PROGRESS, value));
}

function normalizeRemaining(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

/** Ponto exato ao longo do SVG original, na mesma distância revelada pelo traçado. */
function pointAtLength(distance: number): GoalPoint {
  const clampedDistance = Math.min(GOAL_PATH_LENGTH, Math.max(MIN_PROGRESS, distance));

  if (clampedDistance <= LINE_IN_LENGTH) {
    return { x: 32 - clampedDistance, y: 12 };
  }

  const distanceAfterLineIn = clampedDistance - LINE_IN_LENGTH;

  if (distanceAfterLineIn <= ARC_LENGTH) {
    const angle = distanceAfterLineIn / ARC_RADIUS;
    return {
      x: ARC_CENTER_X - ARC_RADIUS * Math.sin(angle),
      y: ARC_CENTER_Y - ARC_RADIUS * Math.cos(angle),
    };
  }

  const distanceAfterArc = distanceAfterLineIn - ARC_LENGTH;
  return { x: 22 + distanceAfterArc, y: 45 };
}

export function GoalProgressWidget({ progress, remaining, available = true }: GoalProgressWidgetProps) {
  const colors = useRecordColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const progressPercent = available ? clampPercentage(progress) : MIN_PROGRESS;
  const roundedProgress = Math.round(progressPercent);
  const progressLength = (GOAL_PATH_LENGTH * progressPercent) / MAX_PROGRESS;
  const progressPoint = pointAtLength(progressLength);
  const remainingWorkouts = available ? normalizeRemaining(remaining) : 0;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={
        !available
          ? 'Progresso da Meta indisponível.'
          : `Progresso da meta: ${roundedProgress}%. ${
              remainingWorkouts > 0
                ? `${remainingWorkouts} treinos restantes`
                : progressPercent >= MAX_PROGRESS
                  ? 'Meta concluída'
                  : 'Meta indisponível'
            }.`
      }
      accessibilityValue={
        available ? { min: MIN_PROGRESS, max: MAX_PROGRESS, now: roundedProgress } : undefined
      }
    >
      <View style={styles.textGroup}>
        <Text style={styles.title}><T k="Progresso da Meta" /></Text>
        <Text style={styles.subtitle}>
          {!available ? (
            <T k="Meta indisponível" />
          ) : remainingWorkouts > 0 ? (
            <>
              {remainingWorkouts} <T k="treinos restantes" />
            </>
          ) : progressPercent >= MAX_PROGRESS ? (
            <T k="Meta concluída" />
          ) : (
            <T k="Meta indisponível" />
          )}
        </Text>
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
            {available ? `${roundedProgress}%` : '—'}
          </SvgText>
          <Circle
            testID="goal-progress-ball"
            cx={progressPoint.x}
            cy={progressPoint.y}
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
