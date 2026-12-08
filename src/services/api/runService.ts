import api from './client';
import { CreateRunDto } from '@ROTA-TCC/types/runs';
import type { RunPayload } from '@/types/run';

const unwrap = (body: any) => body?.data ?? body ?? {};

export type RunVisibility = 'public' | 'friends' | 'private';

export type CreateRunInput = CreateRunDto &
  Partial<RunPayload> & {
    title?: string;
    description?: string;
    notes?: string;
    muteActivity?: boolean;
    visibility?: RunVisibility;
    imageUrls?: string[];
    videoUrls?: string[];
  };

const finiteNumber = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const optionalNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

export const createRun = async (data: CreateRunInput): Promise<{ id: string } | null> => {
  const payload: Record<string, unknown> = {
    type: data.type ?? 'RUN',
    start_time: data.startTime,
    end_time: data.endTime,
    duration_seconds: Math.round(finiteNumber(data.durationSeconds, 1)),
    distance_meters: Math.max(0, finiteNumber(data.distanceMeters)),
    trackpoints: (data.trackpoints ?? []).map((tp) => ({
      latitude: tp.latitude,
      longitude: tp.longitude,
      altitude: optionalNumber(tp.altitude),
      speed_mps: optionalNumber(tp.speedMps),
      recorded_at: tp.recordedAt,
    })),
  };

  const calories = optionalNumber(data.calories);
  if (calories != null) payload.calories = Math.max(0, Math.round(calories));

  const title = data.title?.trim();
  const description = data.description?.trim();
  const notes = data.notes?.trim();
  if (title) payload.title = title;
  if (description) payload.description = description;
  if (notes) payload.notes = notes;
  if (data.muteActivity != null) payload.muteActivity = data.muteActivity;
  if (data.visibility) payload.visibility = data.visibility;
  if (data.imageUrls?.length) payload.imageUrls = data.imageUrls;
  if (data.videoUrls?.length) payload.videoUrls = data.videoUrls;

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