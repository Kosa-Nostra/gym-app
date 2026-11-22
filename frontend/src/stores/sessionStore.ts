import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WorkoutSession, CompleteSetData, CompleteSetResultData, SessionFinishRequest, SessionUpdateRequest } from '../types';
import { sessionsApi } from '../api/sessions';

interface RestTimerState {
  seconds: number;
  totalSeconds: number;
  isRunning: boolean;
}

interface SessionState {
  activeSession: WorkoutSession | null;
  isLoading: boolean;
  restTimer: RestTimerState;
  lastAutoregResult: CompleteSetResultData | null;

  startSession: (workoutId?: string) => Promise<WorkoutSession>;
  loadSession: (sessionId: string) => Promise<WorkoutSession>;
  completeSet: (setId: string, data: CompleteSetData) => Promise<CompleteSetResultData>;
  finishSession: (finishData?: SessionFinishRequest) => Promise<WorkoutSession>;
  addExercise: (exerciseId: string, targetSets?: number) => Promise<WorkoutSession>;
  addSetToExercise: (exerciseId: string, planWeight?: number, planReps?: number, planRpe?: number) => Promise<WorkoutSession>;
  swapExercise: (oldExerciseId: string, newExerciseId: string) => Promise<WorkoutSession>;
  deleteSet: (setId: string) => Promise<WorkoutSession>;
  deleteExercise: (exerciseId: string) => Promise<WorkoutSession>;
  discardSession: (sessionId: string) => Promise<void>;
  repeatSession: (sessionId: string) => Promise<WorkoutSession>;
  reopenSession: (sessionId: string) => Promise<WorkoutSession>;
  updateSession: (sessionId: string, data: SessionUpdateRequest) => Promise<WorkoutSession>;
  startRestTimer: (seconds: number) => void;
  tickRestTimer: () => void;
  stopRestTimer: () => void;
  clearSession: () => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      activeSession: null,
      isLoading: false,
      restTimer: {
        seconds: 0,
        totalSeconds: 0,
        isRunning: false,
      },
      lastAutoregResult: null,

      startSession: async (workoutId?: string) => {
        set({ isLoading: true });
        try {
          const session = await sessionsApi.start(workoutId);
          set({ activeSession: session, isLoading: false, lastAutoregResult: null });
          return session;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      loadSession: async (sessionId: string) => {
        set({ isLoading: true });
        try {
          const session = await sessionsApi.getById(sessionId);
          // Если сессия уже завершена — она НЕ является активной
          if (session.is_completed) {
            const current = get().activeSession;
            if (current?.id === sessionId) {
              set({
                activeSession: null,
                isLoading: false,
                restTimer: { seconds: 0, totalSeconds: 0, isRunning: false },
                lastAutoregResult: null,
              });
            } else {
              set({ isLoading: false });
            }
            return session;
          }
          set({ activeSession: session, isLoading: false });
          return session;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      completeSet: async (setId: string, data: CompleteSetData) => {
        const { activeSession } = get();
        if (!activeSession) throw new Error('No active session');

        set({ isLoading: true });
        try {
          const res = await sessionsApi.completeSet(activeSession.id, setId, data);
          const result = res.data;

          // Обновляем локальное состояние активной сессии
          const updatedSets = activeSession.sets.map((s) => {
            if (s.id === setId) {
              return {
                ...s,
                fact_weight: data.fact_weight,
                fact_reps: data.fact_reps,
                fact_rpe: data.fact_rpe,
                fact_rir: 10 - data.fact_rpe,
                delta_rpe: result.delta_rpe,
                computed_e1rm: result.computed_e1rm,
                recommended_next_weight: result.recommended_next_weight,
                is_completed: true,
                completed_at: new Date().toISOString(),
              };
            }
            // Если это следующий подход того же упражнения, подставляем рекомендуемый вес
            if (!s.is_completed && s.exercise_id === activeSession.sets.find((x) => x.id === setId)?.exercise_id && s.set_order > (activeSession.sets.find((x) => x.id === setId)?.set_order || 0)) {
              return {
                ...s,
                plan_weight: result.recommended_next_weight,
              };
            }
            return s;
          });

          set({
            activeSession: {
              ...activeSession,
              sets: updatedSets,
              hard_sets_count: activeSession.hard_sets_count + (result.is_hard_set ? 1 : 0),
              total_tonnage: activeSession.total_tonnage + data.fact_weight * data.fact_reps,
            },
            lastAutoregResult: result,
            isLoading: false,
          });

          // Автозапуск таймера отдыха
          get().startRestTimer(result.rest_timer_seconds || 180);

          return result;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      finishSession: async (finishData?: SessionFinishRequest) => {
        const { activeSession } = get();
        if (!activeSession) {
          set({
            activeSession: null,
            isLoading: false,
            restTimer: { seconds: 0, totalSeconds: 0, isRunning: false },
            lastAutoregResult: null,
          });
          return null as any;
        }

        const sessionId = activeSession.id;
        set({ isLoading: true });
        try {
          const finished = await sessionsApi.finish(sessionId, finishData);
          set({
            activeSession: null,
            isLoading: false,
            restTimer: { seconds: 0, totalSeconds: 0, isRunning: false },
            lastAutoregResult: null,
          });
          return finished;
        } catch (error) {
          // Даже если запрос упал (например, 404 или сессия уже завершена), очищаем сессию
          set({
            activeSession: null,
            isLoading: false,
            restTimer: { seconds: 0, totalSeconds: 0, isRunning: false },
            lastAutoregResult: null,
          });
          throw error;
        }
      },

      addExercise: async (exerciseId: string, targetSets = 3) => {
        const { activeSession } = get();
        if (!activeSession) throw new Error('No active session');

        set({ isLoading: true });
        try {
          const updated = await sessionsApi.addExercise(activeSession.id, exerciseId, targetSets);
          set({ activeSession: updated, isLoading: false });
          return updated;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      addSetToExercise: async (exerciseId: string, planWeight?: number, planReps?: number, planRpe?: number) => {
        const { activeSession } = get();
        if (!activeSession) throw new Error('No active session');

        set({ isLoading: true });
        try {
          const updated = await sessionsApi.addSet(activeSession.id, exerciseId, planWeight, planReps, planRpe);
          set({ activeSession: updated, isLoading: false });
          return updated;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      swapExercise: async (oldExerciseId: string, newExerciseId: string) => {
        const { activeSession } = get();
        if (!activeSession) throw new Error('No active session');

        set({ isLoading: true });
        try {
          const updated = await sessionsApi.swapExercise(activeSession.id, oldExerciseId, newExerciseId);
          set({ activeSession: updated, isLoading: false });
          return updated;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      deleteSet: async (setId: string) => {
        const { activeSession } = get();
        if (!activeSession) throw new Error('No active session');

        const prevSession = activeSession;
        // Оптимистичное мгновенное удаление подхода из UI
        const nextSets = activeSession.sets
          .filter((s) => s.id !== setId)
          .map((s, idx) => ({ ...s, set_order: idx + 1 }));

        set({
          activeSession: {
            ...activeSession,
            sets: nextSets,
          },
        });

        try {
          const updated = await sessionsApi.deleteSet(activeSession.id, setId);
          set({ activeSession: updated });
          return updated;
        } catch (error: any) {
          const status = error?.response?.status || error?.status;
          if (status === 404) {
            // Если на сервере элемента уже нет, оставляем удалённым
            return get().activeSession!;
          }
          set({ activeSession: prevSession });
          throw error;
        }
      },

      deleteExercise: async (exerciseId: string) => {
        const { activeSession } = get();
        if (!activeSession) throw new Error('No active session');

        const prevSession = activeSession;
        // Оптимистичное мгновенное удаление упражнения из UI
        const nextSets = activeSession.sets
          .filter((s) => s.exercise_id !== exerciseId)
          .map((s, idx) => ({ ...s, set_order: idx + 1 }));

        set({
          activeSession: {
            ...activeSession,
            sets: nextSets,
          },
        });

        try {
          const updated = await sessionsApi.deleteExercise(activeSession.id, exerciseId);
          set({ activeSession: updated });
          return updated;
        } catch (error: any) {
          const status = error?.response?.status || error?.status;
          if (status === 404) {
            // Если на сервере упражнения уже нет, оставляем удалённым
            return get().activeSession!;
          }
          set({ activeSession: prevSession });
          throw error;
        }
      },

      discardSession: async (sessionId: string) => {
        try {
          await sessionsApi.delete(sessionId);
        } catch (error: any) {
          console.warn('Backend discard failed or session already deleted', error);
        } finally {
          const current = get().activeSession;
          if (current?.id === sessionId || !current) {
            set({
              activeSession: null,
              lastAutoregResult: null,
              restTimer: { seconds: 0, totalSeconds: 0, isRunning: false },
            });
          }
        }
      },

      repeatSession: async (sessionId: string) => {
        set({ isLoading: true });
        try {
          const newSession = await sessionsApi.repeat(sessionId);
          set({
            activeSession: newSession,
            isLoading: false,
            lastAutoregResult: null,
            restTimer: { seconds: 0, totalSeconds: 0, isRunning: false },
          });
          return newSession;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      reopenSession: async (sessionId: string) => {
        set({ isLoading: true });
        try {
          const session = await sessionsApi.reopen(sessionId);
          set({
            activeSession: session,
            isLoading: false,
            lastAutoregResult: null,
            restTimer: { seconds: 0, totalSeconds: 0, isRunning: false },
          });
          return session;
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      updateSession: async (sessionId: string, data: SessionUpdateRequest) => {
        try {
          const updated = await sessionsApi.update(sessionId, data);
          const current = get().activeSession;
          if (current?.id === sessionId) {
            set({ activeSession: updated });
          }
          return updated;
        } catch (error) {
          throw error;
        }
      },

      startRestTimer: (seconds: number) => {
        set({
          restTimer: {
            seconds,
            totalSeconds: seconds,
            isRunning: true,
          },
        });
      },

      tickRestTimer: () => {
        const { restTimer } = get();
        if (!restTimer.isRunning) return;

        if (restTimer.seconds <= 1) {
          set({
            restTimer: {
              seconds: 0,
              totalSeconds: restTimer.totalSeconds,
              isRunning: false,
            },
          });
        } else {
          set({
            restTimer: {
              ...restTimer,
              seconds: restTimer.seconds - 1,
            },
          });
        }
      },

      stopRestTimer: () => {
        set({
          restTimer: {
            seconds: 0,
            totalSeconds: 0,
            isRunning: false,
          },
        });
      },

      clearSession: () => {
        set({
          activeSession: null,
          lastAutoregResult: null,
          restTimer: { seconds: 0, totalSeconds: 0, isRunning: false },
        });
      },
    }),
    {
      name: 'gym-active-session',
      partialize: (state) => ({
        activeSession: state.activeSession,
        restTimer: state.restTimer,
      }),
    }
  )
);

