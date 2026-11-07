import client from './client';
import type {
  Exercise,
  ExerciseCategory,
  TargetMuscleGroup,
  ExerciseCreate,
  ExerciseStatsItem,
  ExerciseHistoryResponse,
} from '../types';

interface ExerciseListApiResponse {
  items: Exercise[];
  total: number;
}

export const exercisesApi = {
  getAll: async (params?: {
    muscle_group?: TargetMuscleGroup;
    category?: ExerciseCategory;
    skip?: number;
    limit?: number;
  }): Promise<Exercise[]> => {
    const { data } = await client.get<ExerciseListApiResponse | Exercise[]>('/exercises', {
      params: { limit: 250, ...params },
    });
    if ('items' in data) {
      return data.items;
    }
    return data;
  },

  getStats: async (): Promise<Record<string, ExerciseStatsItem>> => {
    const { data } = await client.get<Record<string, ExerciseStatsItem>>('/exercises/stats');
    return data;
  },

  getHistory: async (exerciseId: string): Promise<ExerciseHistoryResponse> => {
    const { data } = await client.get<ExerciseHistoryResponse>(`/exercises/${exerciseId}/history`);
    return data;
  },

  create: async (exercise: ExerciseCreate): Promise<Exercise> => {
    const { data } = await client.post<Exercise>('/exercises', exercise);
    return data;
  },
};
