import { CreateRunDto, TrackpointDto } from '@ROTA-TCC/types';
import type { RunType } from '@/constants/runTypes';

export type Trackpoint = TrackpointDto & {
  heartRateBpm?: number;
  cadenceRpm?: number;
  sensorSource?: string;
};

export type RunPayload = CreateRunDto & {
  /** Tipo da atividade a pé; `RUN` mantém compatibilidade com registros antigos. */
  type?: RunType;
  elevationGain?: number;
  averageHeartRate?: number;
  averageCadence?: number;
  /** Voltas registradas manualmente durante a corrida. */
  laps?: RunLap[];
};

export interface RunLap {
  /** Número da volta (1, 2, 3...). */
  index: number;
  /** Tempo total desde o início até o registro da volta. */
  elapsedSeconds: number;
  /** Tempo desta volta. */
  durationSeconds: number;
  /** Distância desta volta, em metros. */
  splitDistanceMeters: number;
  /** Distância total até o registro da volta, em metros. */
  totalDistanceMeters: number;
  /** Ritmo da volta em segundos por km; `null` quando não calculável. */
  paceSecondsPerKm: number | null;
  /** Horário ISO-8601 do registro. */
  recordedAt: string;
}
