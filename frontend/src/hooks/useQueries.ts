import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { exercisesApi } from '../api/exercises';
import { programsApi } from '../api/programs';
import { sessionsApi } from '../api/sessions';
import { analyticsApi } from '../api/analytics';
import type { ProgramCreate, ProgramUpdate, TargetMuscleGroup, ExerciseCategory } from '../types';

export function useExercises(params?: { muscle_group?: TargetMuscleGroup; category?: ExerciseCategory }) {
  return useQuery({
    queryKey: ['exercises', params],
    queryFn: () => exercisesApi.getAll(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function usePrograms() {
  return useQuery({
    queryKey: ['programs'],
    queryFn: () => programsApi.getAll(),
    staleTime: 60 * 1000,
  });
}

export function useProgram(id: string | undefined) {
  return useQuery({
    queryKey: ['program', id],
    queryFn: () => programsApi.getById(id!),
    enabled: !!id,
  });
}

export function useCreateProgram() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ProgramCreate) => programsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
    },
  });
}

export function useUpdateProgram() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProgramUpdate }) => programsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['program', variables.id] });
    },
  });
}

export function useDeleteProgram() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => programsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
    },
  });
}

export function useSessionsHistory(skip = 0, limit = 100) {
  return useQuery({
    queryKey: ['sessions', skip, limit],
    queryFn: () => sessionsApi.getAll(skip, limit),
    staleTime: 30 * 1000,
  });
}

export function useE1RMTrend(exerciseId: string | undefined, period = '90d') {
  return useQuery({
    queryKey: ['analytics', 'e1rm', exerciseId, period],
    queryFn: () => analyticsApi.getE1RMTrend(exerciseId!, period),
    enabled: !!exerciseId,
    staleTime: 60 * 1000,
  });
}

export function useHardSetsWeekly() {
  return useQuery({
    queryKey: ['analytics', 'hard-sets-weekly'],
    queryFn: () => analyticsApi.getHardSetsWeekly(),
    staleTime: 60 * 1000,
  });
}

export function useFatigueStatus() {
  return useQuery({
    queryKey: ['analytics', 'fatigue-status'],
    queryFn: () => analyticsApi.getFatigueStatus(),
    staleTime: 60 * 1000,
  });
}

