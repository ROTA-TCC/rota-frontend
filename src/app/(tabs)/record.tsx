import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { GoalProgressWidget } from '@/components/Record/GoalProgressWidget';
import { SportCard } from '@/components/Record/SportCard';
import { sportIcons } from '@/components/Record/icons';
import { useRecordColors, type RecordPalette } from '@/constants/recordTheme';
import {
  RUN_TYPE_LABELS,
  getRunTypeFromTrackingType,
  isRunType,
  type RunType,
} from '@/constants/runTypes';
import { useTheme } from '@/providers/ThemeProvider';
import { getActivitiesSummary } from '@/services/api/activityService';
import { RecordSkeleton } from '@/components/skeleton/RecordSkeleton';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';

interface RecordSport {
  id: string;
  title: string;
  subtitle: string;
  trackingType: string;
}

interface SportCardData {
  id: string;
  title: string;
  subtitle: string;
  trackingType: RunType;
}

/** Tipos de corrida e atividades a pé exibidos na tela inicial de gravação. */
const SPORT_TYPE_ORDER: readonly RunType[] = [
  'RUN',
  'TRAIL_RUN',
  'HALF_MARATHON',
  'MARATHON',
  'CROSS_COUNTRY',
  'RACE_WALK',
  'WALK',
  'HIKING',
];

const FEATURED_SPORT_COUNT = 4;
const EMPTY_SPORT_SUBTITLE = 'Sem atividades recentes';

export default function RecordScreen() {
  const t = useT();
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = useRecordColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [loading, setLoading] = useState(true);
  const [goalProgress, setGoalProgress] = useState(0);
  const [goalRemaining, setGoalRemaining] = useState(0);
  const [goalAvailable, setGoalAvailable] = useState(false);
  const [sports, setSports] = useState<RecordSport[]>([]);
  const [showAllSports, setShowAllSports] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const summary = await getActivitiesSummary();
        if (!active) return;
        if (!summary) {
          setGoalAvailable(false);
          return;
        }
        if (summary.goal) {
          setGoalProgress(summary.goal.progressPercent ?? 0);
          setGoalRemaining(summary.goal.remainingWorkouts ?? 0);
          setGoalAvailable(true);
        } else {
          setGoalAvailable(false);
        }
        if (Array.isArray(summary.sports)) {
          const mapped = summary.sports.map((sport: any) => {
            const last = sport.last;
            const subtitle = last
              ? `Última: ${last.day ?? ''} • ${last.distanceLabel ?? ''}`.trim()
              : EMPTY_SPORT_SUBTITLE;
            return {
              id: String(sport.id ?? sport.type ?? sport.trackingType ?? 'sport'),
              title: String(sport.name ?? sport.title ?? 'Corrida'),
              subtitle,
              trackingType: String(sport.trackingType ?? sport.type ?? 'RUN'),
            };
          });
          setSports(mapped);
        }
      } catch {
        if (active) setGoalAvailable(false);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const sportCards = useMemo(() => {
    const remoteSportsByType = new Map<RunType, RecordSport>();

    for (const sport of sports) {
      if (isRunType(sport.trackingType)) {
        remoteSportsByType.set(sport.trackingType, sport);
      } else if (sport.id === 'running') {
        remoteSportsByType.set('RUN', sport);
      }
    }

    return SPORT_TYPE_ORDER.map((trackingType): SportCardData => {
      const remoteSport = remoteSportsByType.get(trackingType);
      return {
        id: remoteSport?.id ?? trackingType,
        title: remoteSport?.title || RUN_TYPE_LABELS[trackingType],
        subtitle: remoteSport?.subtitle || EMPTY_SPORT_SUBTITLE,
        trackingType,
      };
    });
  }, [sports]);

  const visibleSports = showAllSports
    ? sportCards
    : sportCards.slice(0, FEATURED_SPORT_COUNT);
  const hasMoreSports = sportCards.length > visibleSports.length;

  const handleStart = (trackingType: string) => {
    const type = getRunTypeFromTrackingType(trackingType);
    router.push(`/run/active-run?type=${encodeURIComponent(type)}`);
  };

  const handleMoreSports = () => {
    setShowAllSports(true);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}><T k="Gravar" /></Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {loading ? <RecordSkeleton /> : (
          <>
            <GoalProgressWidget
              progress={goalProgress}
              remaining={goalRemaining}
              available={goalAvailable}
            />

            <Text style={styles.sectionLabel}><T k="Atividades" /></Text>

            {visibleSports.map((sport) => (
              <SportCard
                key={sport.trackingType}
                title={sport.title}
                subtitle={sport.subtitle}
                icon={sportIcons.running}
                onStart={() => handleStart(sport.trackingType)}
              />
            ))}

            {hasMoreSports ? (
              <Pressable
                style={({ pressed }) => [styles.moreButton, pressed && styles.moreButtonPressed]}
                onPress={handleMoreSports}
                accessibilityRole="button"
                accessibilityLabel={t("Ver mais esportes")}
              >
                <Text style={styles.moreButtonText}><T k="Mais esportes" /></Text>
              </Pressable>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: RecordPalette) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 16,
    },
    headerTitle: {
      color: colors.textPrimary,
      fontSize: 30,
      fontWeight: '800',
      letterSpacing: -0.6,
    },
    scroll: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 32,
      gap: 16,
    },
    sectionLabel: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      marginTop: 4,
    },
    moreButton: {
      height: 48,
      borderRadius: 24,
      borderWidth: 1.5,
      borderColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    moreButtonPressed: {
      backgroundColor: colors.accentSoft,
    },
    moreButtonText: {
      color: colors.accent,
      fontSize: 14,
      fontWeight: '700',
    },
  });
