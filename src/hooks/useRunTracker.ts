import { useCallback, useState, useEffect, useRef, useMemo } from 'react';
import * as Location from 'expo-location';
import { calculateDistance, calculatePace, formatTime } from '../utils/runUtils';
import { optimizeRoute } from '../utils/routeOptimizer';
import { Trackpoint, RunPayload, type RunLap } from '../types/run';
import { useSmartwatch } from '@/providers/SmartwatchProvider';
import { calculateSmartwatchSummary } from '@/services/smartwatch/smartwatchMetrics';
import { getSetting } from '@/services/api/settingsService';
import {
  readGpsAccuracySettings,
  type GpsAccuracyValue,
} from '@/services/gpsAccuracySetting';
import { readAudioFrequency, type AudioFrequencyValue } from '@/services/audioFrequencySetting';
import { haptic, playAppSound, speak } from '@/services/feedback';
import { PRIVACY_SETTING_DEFAULTS, PRIVACY_SETTING_KEYS } from '@/services/privacySettings';
import { computeLiveSegments, type LiveSegment } from '@/utils/liveSegments';

/** Velocidade (m/s) abaixo da qual a pausa automática considera parada. */
const AUTO_PAUSE_SPEED_THRESHOLD_MPS = 0.5;
/** Tempo parado (ms) antes de acionar a pausa automática. */
const AUTO_PAUSE_DELAY_MS = 3000;
/** Tempo em movimento (ms) antes de retomar automaticamente. */
const AUTO_RESUME_DELAY_MS = 1000;

function mapGpsAccuracy(value: GpsAccuracyValue): Location.Accuracy {
  switch (value) {
    case 'saver':
      return Location.Accuracy.Low ?? Location.Accuracy.Balanced ?? Location.Accuracy.BestForNavigation;
    case 'balanced':
      return Location.Accuracy.Balanced ?? Location.Accuracy.High ?? Location.Accuracy.BestForNavigation;
    case 'high':
    default:
      return Location.Accuracy.BestForNavigation ?? Location.Accuracy.Highest ?? Location.Accuracy.High;
  }
}

function audioFrequencyMeters(value: AudioFrequencyValue): number {
  switch (value) {
    case '500m':
      return 500;
    case '2km':
      return 2000;
    case '5km':
      return 5000;
    case '1km':
    default:
      return 1000;
  }
}

async function readBoolSetting(key: string, fallback: boolean): Promise<boolean> {
  try {
    const remote = await getSetting(key);
    if (remote.found && typeof remote.value === 'boolean') return remote.value;
  } catch {
    // Offline → padrão.
  }
  return fallback;
}

export const useRunTracker = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [distance, setDistance] = useState(0);
  const [elevationGain, setElevationGain] = useState(0);
  const [trackpoints, setTrackpoints] = useState<Trackpoint[]>([]);
  const [laps, setLaps] = useState<RunLap[]>([]);
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [currentSpeedMps, setCurrentSpeedMps] = useState(0);

  const smartwatch = useSmartwatch();
  const smartwatchRef = useRef(smartwatch);

  useEffect(() => {
    smartwatchRef.current = smartwatch;
  }, [smartwatch]);

  const startTimeRef = useRef<string | null>(null);
  const locationSubRef = useRef<Location.LocationSubscription | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastLocationRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const totalDistanceRef = useRef<number>(0);
  const totalElevationRef = useRef<number>(0);
  const lastAltitudeRef = useRef<number | null>(null);
  const durationRef = useRef(0);
  const lapsRef = useRef<RunLap[]>([]);

  // Pausa
  const isRecordingRef = useRef(false);
  const manualPausedRef = useRef(false);
  const autoPausedRef = useRef(false);
  const stoppedSinceRef = useRef<number | null>(null);
  const movingSinceRef = useRef<number | null>(null);

  // Configurações aplicadas
  const autoPauseRef = useRef(true);
  const elevationCorrectionRef = useRef(true);
  const accuracyRef = useRef<Location.Accuracy>(Location.Accuracy.BestForNavigation);
  const timeIntervalRef = useRef(2000);
  const distanceIntervalRef = useRef(0);

  // Avisos de voz / sons
  const voiceAlertsRef = useRef(true);
  const appSoundsRef = useRef(true);
  const hapticRef = useRef(true);
  const audioFrequencyMetersRef = useRef(1000);
  const nextMilestoneRef = useRef(1000);
  const announcedMilestonesRef = useRef<Set<number>>(new Set());

  const applyPaused = useCallback(() => {
    const paused = manualPausedRef.current || autoPausedRef.current;
    setIsPaused(paused);
  }, []);

  const isPausedComputed = isPaused;

  const startRecording = useCallback(async () => {
    const locationAllowed = await readBoolSetting(
      PRIVACY_SETTING_KEYS.location,
      PRIVACY_SETTING_DEFAULTS[PRIVACY_SETTING_KEYS.location],
    );
    if (!locationAllowed) return;

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;

    // Carrega configurações persistidas (best-effort).
    try {
      const gps = await readGpsAccuracySettings();
      accuracyRef.current = mapGpsAccuracy(gps.accuracy);
      elevationCorrectionRef.current = gps.elevationCorrection;
      // Modo economia reduz a frequência de atualização.
      if (gps.accuracy === 'saver') {
        timeIntervalRef.current = 4000;
        distanceIntervalRef.current = 5;
      } else {
        timeIntervalRef.current = 2000;
        distanceIntervalRef.current = 0;
      }
    } catch {
      // mantém defaults
    }

    autoPauseRef.current = await readBoolSetting('run.autoPause', true);
    voiceAlertsRef.current = await readBoolSetting('audio.voiceAlerts', true);
    appSoundsRef.current = await readBoolSetting('audio.appSounds', true);
    hapticRef.current = await readBoolSetting('audio.hapticFeedback', true);
    try {
      audioFrequencyMetersRef.current = audioFrequencyMeters(await readAudioFrequency());
    } catch {
      audioFrequencyMetersRef.current = 1000;
    }
    nextMilestoneRef.current = audioFrequencyMetersRef.current;

    const initialLoc = await Location.getCurrentPositionAsync({ accuracy: accuracyRef.current });
    const lat = initialLoc.coords.latitude;
    const lng = initialLoc.coords.longitude;
    setCurrentLocation([lat, lng]);
    lastLocationRef.current = { latitude: lat, longitude: lng };

    // Novo registro: não mistura distância, tempo, trilha ou voltas anteriores.
    durationRef.current = 0;
    totalDistanceRef.current = 0;
    totalElevationRef.current = 0;
    lastAltitudeRef.current = initialLoc.coords.altitude ?? null;
    lapsRef.current = [];
    setDuration(0);
    setDistance(0);
    setElevationGain(0);
    setTrackpoints([]);
    setLaps([]);
    startTimeRef.current = new Date().toISOString();

    // reset pausa
    manualPausedRef.current = false;
    autoPausedRef.current = false;
    stoppedSinceRef.current = null;
    movingSinceRef.current = null;
    announcedMilestonesRef.current = new Set();
    nextMilestoneRef.current = audioFrequencyMetersRef.current;

    setIsRecording(true);
    isRecordingRef.current = true;
    applyPaused();
    void playAppSound('start');
    void haptic('success');

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (!manualPausedRef.current && !autoPausedRef.current && isRecordingRef.current) {
        durationRef.current += 1;
        setDuration(durationRef.current);
      }
    }, 1000);

    if (locationSubRef.current) locationSubRef.current.remove();

    locationSubRef.current = await Location.watchPositionAsync(
      {
        accuracy: accuracyRef.current,
        timeInterval: timeIntervalRef.current,
        distanceInterval: distanceIntervalRef.current,
      },
      (location) => {
        const { latitude, longitude, altitude, speed } = location.coords;

        setCurrentLocation([latitude, longitude]);
        if (typeof speed === 'number' && Number.isFinite(speed) && speed >= 0) setCurrentSpeedMps(speed);

        // Alguns dispositivos informam velocidade indisponível como -1 ou null.
        // Nesses casos, não consideramos a pessoa parada para evitar pausa falsa.
        const speedIsValid = typeof speed === 'number' && Number.isFinite(speed) && speed >= 0;
        const moving = speedIsValid ? speed >= AUTO_PAUSE_SPEED_THRESHOLD_MPS : true;
        const now = Date.now();

        // Pausa automática
        if (autoPauseRef.current && !manualPausedRef.current && isRecordingRef.current) {
          if (!moving) {
            movingSinceRef.current = null;
            if (stoppedSinceRef.current == null) stoppedSinceRef.current = now;
            if (!autoPausedRef.current && now - stoppedSinceRef.current >= AUTO_PAUSE_DELAY_MS) {
              autoPausedRef.current = true;
              applyPaused();
              void haptic('warning');
              void playAppSound('pause');
            }
          } else {
            stoppedSinceRef.current = null;
            if (autoPausedRef.current) {
              if (movingSinceRef.current == null) movingSinceRef.current = now;
              if (now - (movingSinceRef.current ?? now) >= AUTO_RESUME_DELAY_MS) {
                autoPausedRef.current = false;
                movingSinceRef.current = null;
                applyPaused();
                void haptic('success');
                void playAppSound('resume');
                // Evita contar o pulo na retomada.
                lastLocationRef.current = { latitude, longitude };
              }
            }
          }
        }

        const paused = manualPausedRef.current || autoPausedRef.current;

        // Ganho de elevação
        if (altitude != null && elevationCorrectionRef.current) {
          if (lastAltitudeRef.current != null) {
            const altitudeDiff = altitude - lastAltitudeRef.current;
            if (altitudeDiff > 0.5 && !paused) {
              totalElevationRef.current += altitudeDiff;
              setElevationGain(totalElevationRef.current);
            }
          }
          lastAltitudeRef.current = altitude;
        }

        if (paused || !isRecordingRef.current) return;

        if (lastLocationRef.current) {
          const dist = calculateDistance(
            lastLocationRef.current.latitude,
            lastLocationRef.current.longitude,
            latitude,
            longitude,
          );

          if (dist >= 1) {
            totalDistanceRef.current += dist;
            setDistance(totalDistanceRef.current);
            lastLocationRef.current = { latitude, longitude };

            const metrics = smartwatchRef.current.latestMetrics;
            const recordedAt = new Date().toISOString();
            const newPoint: Trackpoint = {
              latitude,
              longitude,
              altitude: altitude || 0,
              speedMps: speed || metrics.speedMps || 0,
              recordedAt,
            };

            if (typeof metrics.heartRateBpm === 'number') newPoint.heartRateBpm = metrics.heartRateBpm;
            if (typeof metrics.cadenceRpm === 'number') newPoint.cadenceRpm = metrics.cadenceRpm;
            if (metrics.source) newPoint.sensorSource = metrics.source;

            setTrackpoints((prev) => [...prev, newPoint]);

            // Marcos de distância: som + voz + vibração
            const kmMeters = totalDistanceRef.current;
            while (kmMeters >= nextMilestoneRef.current) {
              const mark = nextMilestoneRef.current;
              nextMilestoneRef.current += audioFrequencyMetersRef.current;
              if (announcedMilestonesRef.current.has(mark)) continue;
              announcedMilestonesRef.current.add(mark);
              void playAppSound('milestone');
              void haptic('impact');
              const km = mark / 1000;
              void speak(`${km.toLocaleString('pt-BR')} ${km === 1 ? 'quilômetro' : 'quilômetros'}`, { language: 'pt-BR' });
            }
          }
        }
      },
    );
  }, [applyPaused]);

  const pauseRecording = useCallback(() => {
    manualPausedRef.current = true;
    autoPausedRef.current = false;
    stoppedSinceRef.current = null;
    movingSinceRef.current = null;
    applyPaused();
    void haptic('warning');
    void playAppSound('pause');
  }, [applyPaused]);

  const resumeRecording = useCallback(() => {
    manualPausedRef.current = false;
    autoPausedRef.current = false;
    stoppedSinceRef.current = null;
    movingSinceRef.current = null;
    // Não conta deslocamento ocorrido durante a pausa. O próximo ponto
    // válido será usado como nova referência para calcular a distância.
    lastLocationRef.current = null;
    applyPaused();
    void haptic('success');
    void playAppSound('resume');
  }, [applyPaused]);

  /** Registra uma volta manual no tempo e na distância atuais. */
  const recordLap = () => {
    if (!isRecordingRef.current) return;

    const elapsedSeconds = durationRef.current;
    const totalDistanceMeters = totalDistanceRef.current;
    const currentLaps = lapsRef.current;
    const previous = currentLaps[currentLaps.length - 1];
    const previousElapsedSeconds = previous?.elapsedSeconds ?? 0;
    const previousDistanceMeters = previous?.totalDistanceMeters ?? 0;
    const durationSeconds = Math.max(0, elapsedSeconds - previousElapsedSeconds);
    const splitDistanceMeters = Math.max(0, totalDistanceMeters - previousDistanceMeters);
    const paceSecondsPerKm =
      splitDistanceMeters > 0 ? durationSeconds / (splitDistanceMeters / 1000) : null;

    const lap: RunLap = {
      index: currentLaps.length + 1,
      elapsedSeconds,
      durationSeconds,
      splitDistanceMeters,
      totalDistanceMeters,
      paceSecondsPerKm,
      recordedAt: new Date().toISOString(),
    };

    const nextLaps = [...currentLaps, lap];
    lapsRef.current = nextLaps;
    setLaps(nextLaps);
  };

  const finishRecording = (emitFeedback = true): RunPayload | null => {
    // Encerra sem disparar também o som/haptic de pausa. O evento próprio de
    // conclusão fornece o feedback final quando solicitado.
    setIsRecording(false);
    isRecordingRef.current = false;
    manualPausedRef.current = false;
    autoPausedRef.current = false;
    stoppedSinceRef.current = null;
    movingSinceRef.current = null;
    applyPaused();

    if (timerRef.current) clearInterval(timerRef.current);
    if (locationSubRef.current) {
      locationSubRef.current.remove();
      locationSubRef.current = null;
    }

    if (!startTimeRef.current) return null;

    const calories = Math.round((totalDistanceRef.current / 1000) * 60);
    const optimizedTrackpoints = optimizeRoute(trackpoints, 2.0).map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
      altitude: point.altitude,
      speedMps: point.speedMps,
      recordedAt: point.recordedAt,
    }));

    const smartwatchState = smartwatchRef.current;
    const summary = calculateSmartwatchSummary(
      smartwatchState.sensorReadings,
      startTimeRef.current,
      smartwatchState.connectedDevice,
    );

    const payload: RunPayload = {
      startTime: startTimeRef.current,
      endTime: new Date().toISOString(),
      durationSeconds: durationRef.current,
      distanceMeters: Math.round(totalDistanceRef.current),
      calories,
      trackpoints: optimizedTrackpoints,
      elevationGain: Math.round(totalElevationRef.current),
      laps: [...lapsRef.current],
    };

    if (summary.averageHeartRateBpm != null) payload.averageHeartRate = summary.averageHeartRateBpm;
    if (summary.averageCadenceRpm != null) payload.averageCadence = summary.averageCadenceRpm;

    if (emitFeedback) {
      void haptic('success');
      void playAppSound('finish');
    }

    return payload;
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (locationSubRef.current) locationSubRef.current.remove();
    };
  }, []);

  const route = useMemo(() => trackpoints.map((pt) => [pt.latitude, pt.longitude] as [number, number]), [trackpoints]);
  const liveSegments: LiveSegment[] = useMemo(() => computeLiveSegments(trackpoints), [trackpoints]);
  const calories = useMemo(() => Math.round((distance / 1000) * 60), [distance]);

  return {
    isRecording,
    isPaused: isPausedComputed,
    durationFormatted: formatTime(duration),
    distanceKm: (distance / 1000).toFixed(2).replace('.', ','),
    distanceMeters: distance,
    durationSeconds: duration,
    pace: calculatePace(duration, distance),
    calories,
    elevationGain: Math.round(elevationGain),
    currentLocation,
    currentSpeedMps,
    route,
    liveSegments,
    laps,
    startRecording,
    pauseRecording,
    resumeRecording,
    recordLap,
    finishRecording,
  };
};
