import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { GoalProgressWidget } from '@/components/Record/GoalProgressWidget';
import { SportCard } from '@/components/Record/SportCard';
import { sportIcons } from '@/components/Record/icons';
import { useRecordColors, type RecordPalette } from '@/constants/recordTheme';
import { useTheme } from '@/providers/ThemeProvider';
import { getActivitiesSummary } from '@/services/api/activityService';
import { Skeleton } from '@/components/ui/Skeleton';

export default function RecordScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = useRecordColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [loading, setLoading] = useState(true);
  const [goalProgress, setGoalProgress] = useState(0);
  const [goalRemaining, setGoalRemaining] = useState(0);
  const [sports, setSports] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const summary = await getActivitiesSummary();
        if (!active || !summary) return;
        if (summary.goal) {
          setGoalProgress(summary.goal.progressPercent ?? 0);
          setGoalRemaining(summary.goal.remainingWorkouts ?? 0);
        }
        if (Array.isArray(summary.sports)) {
          const mapped = summary.sports.map((sport: any) => {
            const last = sport.last;
            const subtitle = last
              ? `Última: ${last.day ?? ''} • ${last.distanceLabel ?? ''}`.trim()
              : 'Sem atividades recentes';
            return { id: sport.id, title: sport.name, subtitle, icon: null };
          });
          if (mapped.length) setSports(mapped);
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleStart = (trackingType: string) => {
    router.push(`/run/active-run?type=${trackingType}`);
  };

  const handleMoreSports = () => {
    Alert.alert('Mais esportes', 'Novos esportes estarão disponíveis em breve.');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Gravar</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <>
            <Skeleton height={80} borderRadius={16} />
            <Skeleton height={20} width={120} />
            <Skeleton height={60} borderRadius={12} />
            <Skeleton height={60} borderRadius={12} />
          </>
        ) : (
          <>
            <GoalProgressWidget progress={goalProgress} remaining={goalRemaining} />

            <Text style={styles.sectionLabel}>Atividades</Text>

            {sports.map((sport: any) => (
          <SportCard
            key={sport.id}
            title={sport.title}
            subtitle={sport.subtitle}
            icon={sportIcons.running}
            onStart={() => handleStart(sport.trackingType ?? 'normal')}
          />
        ))}

        <Pressable
          style={({ pressed }) => [styles.moreButton, pressed && styles.moreButtonPressed]}
          onPress={handleMoreSports}
          accessibilityRole="button"
          accessibilityLabel="Ver mais esportes"
        >
          <Text style={styles.moreButtonText}>Mais esportes</Text>
        </Pressable>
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
