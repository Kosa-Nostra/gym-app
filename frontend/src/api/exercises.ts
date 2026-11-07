import client from './client';
import type { Exercise, ExerciseCategory, TargetMuscleGroup, ExerciseCreate } from '../types';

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

  create: async (exercise: ExerciseCreate): Promise<Exercise> => {
    const { data } = await client.post<Exercise>('/exercises', exercise);
    return data;
  },
};
