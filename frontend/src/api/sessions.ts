import client from './client';
import type {
  WorkoutSession,
  CompleteSetData,
  CompleteSetResponse,
  SessionFinishRequest,
} from '../types';

interface SessionListApiResponse {
  items: WorkoutSession[];
  total: number;
}

export const sessionsApi = {
  start: async (workoutId?: string): Promise<WorkoutSession> => {
    const { data } = await client.post<WorkoutSession>('/sessions/start', {
      workout_id: workoutId,
    });
    return data;
  },

  getById: async (id: string): Promise<WorkoutSession> => {
    const { data } = await client.get<WorkoutSession>(`/sessions/${id}`);
    return data;
  },

  getAll: async (skip = 0, limit = 20): Promise<WorkoutSession[]> => {
    const { data } = await client.get<SessionListApiResponse | WorkoutSession[]>('/sessions', {
      params: { skip, limit },
    });
    if ('items' in data) {
      return data.items;
    }
    return data;
  },

  completeSet: async (
    sessionId: string,
    setId: string,
    setData: CompleteSetData
  ): Promise<CompleteSetResponse> => {
    const { data } = await client.post<CompleteSetResponse>(
      `/sessions/${sessionId}/sets/${setId}/complete`,
      setData
    );
    return data;
  },

  finish: async (
    sessionId: string,
    finishData?: SessionFinishRequest
  ): Promise<WorkoutSession> => {
    const { data } = await client.post<WorkoutSession>(
      `/sessions/${sessionId}/finish`,
      finishData || {}
    );
    return data;
  },
};
