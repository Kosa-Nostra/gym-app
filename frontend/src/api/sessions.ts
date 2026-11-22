import client from './client';
import type {
  WorkoutSession,
  CompleteSetData,
  CompleteSetResponse,
  SessionFinishRequest,
  SessionUpdateRequest,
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

  addExercise: async (
    sessionId: string,
    exerciseId: string,
    targetSets = 3,
    planWeight?: number,
    planReps = 10,
    planRpe = 8.0
  ): Promise<WorkoutSession> => {
    const { data } = await client.post<WorkoutSession>(`/sessions/${sessionId}/exercises`, {
      exercise_id: exerciseId,
      target_sets: targetSets,
      plan_weight: planWeight,
      plan_reps: planReps,
      plan_rpe: planRpe,
    });
    return data;
  },

  addSet: async (
    sessionId: string,
    exerciseId: string,
    planWeight?: number,
    planReps?: number,
    planRpe?: number
  ): Promise<WorkoutSession> => {
    const { data } = await client.post<WorkoutSession>(
      `/sessions/${sessionId}/exercises/${exerciseId}/add-set`,
      {
        plan_weight: planWeight,
        plan_reps: planReps,
        plan_rpe: planRpe,
      }
    );
    return data;
  },

  swapExercise: async (
    sessionId: string,
    oldExerciseId: string,
    newExerciseId: string
  ): Promise<WorkoutSession> => {
    const { data } = await client.post<WorkoutSession>(
      `/sessions/${sessionId}/exercises/${oldExerciseId}/swap`,
      {
        new_exercise_id: newExerciseId,
      }
    );
    return data;
  },

  deleteSet: async (
    sessionId: string,
    setId: string
  ): Promise<WorkoutSession> => {
    const { data } = await client.delete<WorkoutSession>(
      `/sessions/${sessionId}/sets/${setId}`
    );
    return data;
  },

  deleteExercise: async (
    sessionId: string,
    exerciseId: string
  ): Promise<WorkoutSession> => {
    const { data } = await client.delete<WorkoutSession>(
      `/sessions/${sessionId}/exercises/${exerciseId}`
    );
    return data;
  },

  delete: async (sessionId: string): Promise<void> => {
    await client.delete(`/sessions/${sessionId}`);
  },

  update: async (
    sessionId: string,
    updateData: SessionUpdateRequest
  ): Promise<WorkoutSession> => {
    const { data } = await client.patch<WorkoutSession>(
      `/sessions/${sessionId}`,
      updateData
    );
    return data;
  },

  repeat: async (sessionId: string): Promise<WorkoutSession> => {
    const { data } = await client.post<WorkoutSession>(
      `/sessions/${sessionId}/repeat`
    );
    return data;
  },

  reopen: async (sessionId: string): Promise<WorkoutSession> => {
    const { data } = await client.post<WorkoutSession>(
      `/sessions/${sessionId}/reopen`
    );
    return data;
  },
};
