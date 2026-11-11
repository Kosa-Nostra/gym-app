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

  getAll: async (skip = 0, limit = 100): Promise<WorkoutSession[] & { total?: number }> => {
    const { data } = await client.get<SessionListApiResponse | WorkoutSession[]>('/sessions', {
      params: { skip, limit },
    });
    if ('items' in data) {
      const arr = [...data.items] as WorkoutSession[] & { total?: number };
      arr.total = data.total;
      return arr;
    }
    return data as any;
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
