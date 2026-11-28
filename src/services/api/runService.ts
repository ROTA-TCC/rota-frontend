import api from './client';
import { CreateRunDto } from '@ROTA-TCC/types/runs';

const unwrap = (body: any) => body?.data ?? body ?? {};

export const createRun = async (data: CreateRunDto): Promise<{ id: string } | null> => {
  const payload = {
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
  const response = await api.post('/runs', payload);
  const result = unwrap(response.data);
  return result?.id ? { id: result.id } : (result?.data?.id ? { id: result.data.id } : null);
};

export const getRun = async (id: string): Promise<any> => {
  const response = await api.get(`/runs/${id}`);
  return unwrap(response.data);
};