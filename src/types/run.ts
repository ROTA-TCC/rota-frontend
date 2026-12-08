import { CreateRunDto, TrackpointDto } from '@ROTA-TCC/types';

export type Trackpoint = TrackpointDto & {
  heartRateBpm?: number;
  cadenceRpm?: number;
  sensorSource?: string;
};

export type RunPayload = CreateRunDto & {
  elevationGain?: number;
  averageHeartRate?: number;
  averageCadence?: number;
};
