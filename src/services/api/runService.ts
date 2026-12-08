import api from './client';
import { CreateRunDto } from '@ROTA-TCC/types/runs';
import type { RunPayload } from '@/types/run';

const unwrap = (body: any) => body?.data ?? body ?? {};

export const createRun = async (data: CreateRunDto & Partial<RunPayload>): Promise<{ id: string } | null> => {
  const payload: Record<string, unknown> = {
    type: data.type ?? 'RUN',
    start_time: data.startTime,
    end_time: data.endTime,
    duration_seconds: data.durationSeconds,
    distance_meters: data.distanceMeters,
    calories: data.calories,
    trackpoints: data.trackpoints.map((tp) => ({
      latitude: tp.latitude,
      longitude: tp.longitude,
      altitude: tp.altitude,
      speed_mps: tp.speedMps,
      recorded_at: tp.recordedAt,
    })),
  };

  // Frequência cardíaca real medida por sensor (quando disponível).
  if (data.averageHeartRate != null && Number.isFinite(data.averageHeartRate)) {
    payload.average_heart_rate = Math.round(data.averageHeartRate);
  }
  if (data.averageCadence != null && Number.isFinite(data.averageCadence)) {
    payload.average_cadence = Math.round(data.averageCadence);
  }
  if (data.elevationGain != null && Number.isFinite(data.elevationGain)) {
    payload.elevation_gain = Math.round(data.elevationGain);
  }
  const response = await api.post('/runs', payload);
  const result = unwrap(response.data);
  return result?.id ? { id: result.id } : (result?.data?.id ? { id: result.data.id } : null);
};

export const getRun = async (id: string): Promise<any> => {
  const response = await api.get(`/runs/${id}`);
  return unwrap(response.data);
};