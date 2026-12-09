import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as KeepAwake from 'expo-keep-awake';
import { GoogleMap } from '@/components/map/GoogleMap';
import { MapLayersSheet } from '@/components/map/layers/MapLayersSheet';
import { RouteBuilderLayer } from '@/components/map/RouteBuilderLayer';
import FloatingButtons from '../../components/Record/FloatingButtons';
import BottomPanel from '../../components/Record/BottomPanel';
import { ExpandedRunView } from '../../components/Record/ExpandedRunView';
import { SmartwatchSheet } from '../../components/Record/SmartwatchSheet';
import { useSmartwatch } from '@/providers/SmartwatchProvider';
import { useRunTracker } from '@/hooks/useRunTracker';
import { useActivityDraft } from '@/providers/ActivityDraftProvider';
import { usePlannedRoute } from '@/providers/PlannedRouteProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { usePersistentSetting } from '@/hooks/usePersistentSetting';
import { useUnitSystem } from '@/hooks/useUnitSystem';
import { readPaceDisplaySettings, type PaceDisplaySettings, DEFAULT_PACE_DISPLAY_SETTINGS } from '@/services/paceDisplaySetting';
import { distanceUnitLabel, formatDistanceValue, formatPace, paceUnitLabel, secondsPerKm } from '@/services/unitFormatting';
import { readCountdownTimer } from '@/services/countdownTimerSetting';
import { haptic, playAppSound, speak } from '@/services/feedback';
import { T } from '@/i18n/T';
import { useT } from '@/providers/I18nProvider';
import { useFeedback } from '@/providers/FeedbackProvider';
import { getRunTypeFromTrackingType } from '@/constants/runTypes';

const DEFAULT_CENTER: [number, number] = [-23.55052, -46.633308];

export default function ActiveRunScreen() {
  const t = useT();
  const { toast } = useFeedback();
  const { type } = useLocalSearchParams<{ type: string }>();
  const router = useRouter();
  const { isDark } = useTheme();
  const styles = useMemo(() => createStyles(isDark), [isDark]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLayersVisible, setIsLayersVisible] = useState(false);
  const [isControlsVisible, setIsControlsVisible] = useState(false);
  const [isSmartwatchVisible, setIsSmartwatchVisible] = useState(false);
  const [navigationEnabled, setNavigationEnabled] = useState(false);
  const [recenterKey, setRecenterKey] = useState(0);
  const smartwatch = useSmartwatch();
  const { setDraft } = useActivityDraft();
  const {
    mode,
    isBuilderActive,
    isDrawing,
    draftPoints,
    reviewRoute,
    activeRoute,
    beginCreate,
    addDraftPoint,
  } = usePlannedRoute();

  const {
    isRecording,
    isPaused,
    durationFormatted,
    calories,
    elevationGain,
    currentLocation,
    route,
    startRecording,
    pauseRecording,
    resumeRecording,
    finishRecording,
    durationSeconds,
    distanceMeters,
    currentSpeedMps,
    liveSegments,
    laps,
    recordLap,
  } = useRunTracker();

  // Configurações aplicadas ao vivo
  const [keepScreenOn] = usePersistentSetting('run.keepScreenOn', true);
  const [touchLock] = usePersistentSetting('run.touchLock', false);
  const [hideHeartRate] = usePersistentSetting('privacy.hideHeartRate', false);
  const [hideStartEndMap] = usePersistentSetting('privacy.hideStartEndMap', true);
  const unitSystem = useUnitSystem();
  const [paceDisplay, setPaceDisplay] = useState<PaceDisplaySettings>(DEFAULT_PACE_DISPLAY_SETTINGS);

  // Bloqueio contra toques
  const [touchLocked, setTouchLocked] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Contagem regressiva antes de iniciar
  const startWithCountdown = useCallback(async () => {
    let seconds = 0;
    try {
      seconds = await readCountdownTimer();
    } catch {
      seconds = 0;
    }

    if (seconds <= 0) {
      await startRecording();
      return;
    }

    setCountdown(seconds);
    void haptic('impact');
    void playAppSound('tick');

    const tick = (remaining: number) => {
      if (remaining <= 0) {
        setCountdown(null);
        void playAppSound('go');
        void haptic('success');
        void speak('Vai!', { language: 'pt-BR' });
        void startRecording();
        return;
      }
      setCountdown(remaining);
      void haptic('impact');
      void playAppSound('tick');
      countdownTimer.current = setTimeout(() => tick(remaining - 1), 1000);
    };

    countdownTimer.current = setTimeout(() => tick(seconds - 1), 1000);
  }, [startRecording]);

  useEffect(() => {
    void startWithCountdown();
    return () => {
      if (countdownTimer.current) clearTimeout(countdownTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Exibição de ritmo (`pace.display`)
  useEffect(() => {
    let active = true;
    readPaceDisplaySettings().then((value) => { if (active) setPaceDisplay(value); }).catch(() => {});
    return () => { active = false; };
  }, []);

  // Navegação: acompanha a localização, realça a rota e aproxima o mapa.
  useEffect(() => {
    if (navigationEnabled) setRecenterKey((key) => key + 1);
  }, [navigationEnabled]);

  // Ativa bloqueio contra toques quando configurado e gravando
  useEffect(() => {
    if (touchLock && isRecording) {
      setTouchLocked(true);
      void haptic('warning');
      void playAppSound('lock');
    }
  }, [touchLock, isRecording]);

  // Manter tela acesa
  useEffect(() => {
    let active = true;
    if (isRecording && keepScreenOn) {
      KeepAwake.activateKeepAwakeAsync('rota-run').catch(() => {});
    } else {
      KeepAwake.deactivateKeepAwake('rota-run').catch(() => {});
    }
    return () => {
      if (active) KeepAwake.deactivateKeepAwake('rota-run').catch(() => {});
    };
  }, [isRecording, keepScreenOn]);

  const plannedForMap =
    mode === 'review'
      ? reviewRoute?.points
      : mode === 'drawing' || mode === 'snapping'
        ? undefined
        : activeRoute?.points;
  const draftForMap = mode === 'drawing' || mode === 'snapping' ? draftPoints : undefined;

  const handlePause = useCallback(() => {
    if (isPaused) resumeRecording();
    else pauseRecording();
  }, [isPaused, pauseRecording, resumeRecording]);

  const handleFinish = () => {
    const payload = finishRecording(false);

    if (
      !payload ||
      !Number.isFinite(payload.durationSeconds) ||
      payload.durationSeconds < 1 ||
      payload.trackpoints.length < 2
    ) {
      toast.warning(
        'Registre pelo menos um segundo e pontos de GPS suficientes para salvar esta atividade.',
        'Corrida muito curta'
      );
      return;
    }

    void haptic('success');
    void playAppSound('finish');

    const runType = getRunTypeFromTrackingType(type);
    setDraft({
      run: { ...payload, type: runType },
      sourceType: type ?? 'RUN',
      createdAt: new Date().toISOString(),
    });
    router.replace('/run/activity-details');
  };

  const handleBack = () => {
    finishRecording(false);
    router.back();
  };

  const handleDiscard = () => {
    finishRecording(false);
    router.back();
  };

  const heartRate = hideHeartRate ? undefined : smartwatch.latestMetrics.heartRateBpm;

  const distanceValue = formatDistanceValue(distanceMeters, unitSystem);
  const speedKmh = durationSeconds > 0 ? (distanceMeters / 1000) / (durationSeconds / 3600) : 0;
  const paceSecondsPerKm = secondsPerKm(durationSeconds, distanceMeters);
  const instantPaceSecondsPerKm = currentSpeedMps > 0.1 ? 1000 / currentSpeedMps : null;
  const effectivePaceSecondsPerKm =
    paceDisplay.paceMode === 'instant' ? (instantPaceSecondsPerKm ?? paceSecondsPerKm) : paceSecondsPerKm;
  const paceValue = paceDisplay.speedMetric === 'speed'
    ? `${(unitSystem === 'imperial' ? speedKmh * 0.621371 : speedKmh).toFixed(1)} ${unitSystem === 'imperial' ? 'mph' : 'km/h'}`
    : formatPace(effectivePaceSecondsPerKm, unitSystem);
  const paceLabelText = paceDisplay.speedMetric === 'speed' ? 'Velocidade' : `Ritmo médio (${paceUnitLabel(unitSystem)})`;

  return (
    <View style={styles.container}>
      {isExpanded ? (
        <ExpandedRunView
          center={currentLocation ?? DEFAULT_CENTER}
          route={route}
          plannedRoute={activeRoute?.points}
          showMarker={!!currentLocation}
          isPaused={isPaused}
          stats={{
            time: durationFormatted,
            pace: paceValue,
            distance: distanceValue,
            calories,
            elevation: elevationGain,
            heartRate,
          }}
          onCollapse={() => setIsExpanded(false)}
          onPause={pauseRecording}
          onResume={resumeRecording}
          onFinish={handleFinish}
          onDiscard={handleDiscard}
          onOpenLayers={() => setIsLayersVisible(true)}
          onCreateRoute={() => {
            setIsExpanded(false);
            beginCreate();
          }}
          onOpenControls={() => setIsControlsVisible(true)}
        />
      ) : (
        <>
          <GoogleMap
            center={currentLocation ?? DEFAULT_CENTER}
            zoom={navigationEnabled ? 18 : 17}
            route={route}
            showMarker={!!currentLocation}
            style={styles.map}
            useGlobalMapSettings
            recenterKey={recenterKey}
            plannedRoute={plannedForMap}
            plannedRouteVariant={navigationEnabled ? 'active' : 'reference'}
            showPlannedEndpoints={false}
            showRouteEndpoints={!hideStartEndMap}
            drawingEnabled={isDrawing}
            onDrawPoint={addDraftPoint}
            freezeCamera={mode === 'snapping'}
            draftRoute={draftForMap}
            fitToPlannedRoute={mode === 'review' && !!reviewRoute && reviewRoute.points.length > 1}
            fitKey={mode === 'review' ? 'review' : undefined}
            fitTop={120}
            fitBottom={280}
          />
          {!isBuilderActive ? <View style={styles.mapOverlay} pointerEvents="none" /> : null}

          {!isBuilderActive ? (
            <FloatingButtons
              onBack={handleBack}
              onOpenLayers={() => setIsLayersVisible(true)}
              onCreateRoute={beginCreate}
              onOpenControls={() => setIsControlsVisible(true)}
              onLocate={() => setRecenterKey((key) => key + 1)}
            />
          ) : null}

          {!isBuilderActive ? (
            <BottomPanel
              isPaused={isPaused}
              stats={{
                statusText: isPaused ? 'Pausado' : isRecording ? 'Gravando' : 'Pronto para Iniciar',
                time: durationFormatted,
                pace: paceValue,
                paceLabel: paceLabelText,
                distance: distanceValue,
                distanceLabel: `Distância (${distanceUnitLabel(unitSystem)})`,
              }}
              onPause={handlePause}
              onResume={resumeRecording}
              onFinish={handleFinish}
              onExpand={() => setIsExpanded(true)}
              isControlsVisible={isControlsVisible}
              onOpenControls={() => setIsControlsVisible(true)}
              onCloseControls={() => setIsControlsVisible(false)}
              onCreateRoute={() => {
                setIsControlsVisible(false);
                beginCreate();
              }}
              onOpenSettings={() => {
                setIsControlsVisible(false);
                router.push('/general-settings');
              }}
              onOpenSmartwatch={() => {
                setIsControlsVisible(false);
                setIsSmartwatchVisible(true);
              }}
              liveSegments={liveSegments}
              currentLocation={currentLocation}
              laps={laps}
              onRecordLap={recordLap}
              onNavigationEnabledChange={setNavigationEnabled}
            />
          ) : null}
        </>
      )}

      <RouteBuilderLayer allowStartRun={false} />

      <MapLayersSheet visible={isLayersVisible} onClose={() => setIsLayersVisible(false)} />

      <SmartwatchSheet visible={isSmartwatchVisible} onClose={() => setIsSmartwatchVisible(false)} />

      {/* Contagem regressiva */}
      {countdown != null ? (
        <View style={styles.countdownOverlay} pointerEvents="none">
          <Text style={styles.countdownNumber}>{countdown}</Text>
          <Text style={styles.countdownLabel}><T k="Preparar..." /></Text>
        </View>
      ) : null}

      {/* Bloqueio contra toques */}
      {touchLocked ? (
        <View style={styles.lockOverlay}>
          <Pressable
            style={styles.lockButton}
            onPress={() => {
              setTouchLocked(false);
              void haptic('success');
              void playAppSound('unlock');
            }}
            accessibilityRole="button"
            accessibilityLabel={t("Desbloquear toques")}
          >
            <Text style={styles.lockButtonText}><T k="🔒 Toque para desbloquear" /></Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: isDark ? '#121212' : '#F5F5F7' },
    map: { flex: 1 },
    mapOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: isDark ? 'rgba(43, 58, 66, 0.5)' : 'rgba(255, 255, 255, 0.15)',
    },
    countdownOverlay: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.55)',
      zIndex: 50,
    },
    countdownNumber: { color: '#ffffff', fontSize: 120, fontWeight: '800' },
    countdownLabel: { color: '#ffffff', fontSize: 18, fontWeight: '600', marginTop: 8, letterSpacing: 1 },
    lockOverlay: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingBottom: 60,
      backgroundColor: 'rgba(0,0,0,0.25)',
      zIndex: 100,
    },
    lockButton: {
      backgroundColor: '#111111',
      paddingVertical: 16,
      paddingHorizontal: 28,
      borderRadius: 32,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.2)',
    },
    lockButtonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  });
