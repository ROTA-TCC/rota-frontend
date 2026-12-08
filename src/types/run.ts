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
};
