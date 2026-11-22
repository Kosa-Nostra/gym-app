import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  Clock,
  Flame,
  Weight,
  AlertTriangle,
  AlertCircle,
  Trash2,
  Dumbbell,
  Plus,
} from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';
import { useExercises } from '../../hooks/useQueries';
import type { CompleteSetData, SessionSet, Exercise } from '../../types';
import { ExerciseCard } from './ExerciseCard';
import { ExercisePickerModal } from './ExercisePickerModal';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export const WorkoutScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();

  const {
    activeSession,
    completeSet,
    finishSession,
    clearSession,
    discardSession,
    addExercise,
    addSetToExercise,
    swapExercise,
    deleteExercise,
    deleteSet,
    lastAutoregResult,
    isLoading,
  } = useSessionStore();

  const { data: exercises = [] } = useExercises();

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [readinessScore, setReadinessScore] = useState(8);
  const [notes, setNotes] = useState('');
  const [finishError, setFinishError] = useState<string | null>(null);

  // Модальные окна добавления и замены упражнения
  const [isAddExerciseModalOpen, setIsAddExerciseModalOpen] = useState(false);
  const [swappingExerciseId, setSwappingExerciseId] = useState<string | null>(null);

  // Секундомер общей длительности тренировки
  useEffect(() => {
    if (!activeSession || activeSession.is_completed) return;
    const startTime = new Date(activeSession.start_time).getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      setElapsedSeconds(Math.floor((now - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSession]);

  // Группировка подходов по упражнениям с сохранением порядка и exercise_id
  const exerciseGroups = useMemo(() => {
    if (!activeSession?.sets) return [];
    const groups: { exerciseId: string; exerciseName: string; sets: SessionSet[] }[] = [];
    const map = new Map<string, { exerciseId: string; exerciseName: string; sets: SessionSet[] }>();

    for (const set of activeSession.sets) {
      let group = map.get(set.exercise_id);
      if (!group) {
        group = {
          exerciseId: set.exercise_id,
          exerciseName: set.exercise_name || (isEn ? 'Exercise' : 'Упражнение'),
          sets: [],
        };
        map.set(set.exercise_id, group);
        groups.push(group);
      }
      group.sets.push(set);
    }
    return groups;
  }, [activeSession?.sets, isEn]);

  if (!activeSession || activeSession.is_completed) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-slate-400">{t('workout.noActiveSession')}</p>
        <Button onClick={() => navigate('/')}>{isEn ? 'Home' : 'На главную'}</Button>
      </div>
    );
  }

  const formatElapsed = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    }
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleCompleteSet = async (setId: string, data: CompleteSetData) => {
    await completeSet(setId, data);
  };

  const handleAddExercise = async (exercise: Exercise) => {
    try {
      await addExercise(exercise.id);
      setIsAddExerciseModalOpen(false);
    } catch (err: any) {
      console.error('Failed to add exercise', err);
    }
  };

  const handleAddSet = async (exerciseId: string) => {
    try {
      await addSetToExercise(exerciseId);
    } catch (err: any) {
      console.error('Failed to add set', err);
    }
  };

  const handleSwapExercise = (exerciseId: string) => {
    setSwappingExerciseId(exerciseId);
  };

  const handleConfirmSwap = async (newExercise: Exercise) => {
    if (!swappingExerciseId) return;
    try {
      await swapExercise(swappingExerciseId, newExercise.id);
      setSwappingExerciseId(null);
    } catch (err: any) {
      console.error('Failed to swap exercise', err);
    }
  };

  const handleDeleteExercise = async (exerciseId: string) => {
    try {
      await deleteExercise(exerciseId);
    } catch (err: any) {
      console.error('Failed to delete exercise', err);
    }
  };

  const handleDeleteSet = async (setId: string) => {
    try {
      await deleteSet(setId);
    } catch (err: any) {
      console.error('Failed to delete set', err);
    }
  };

  const handleFinish = async () => {
    setFinishError(null);
    try {
      await finishSession({
        readiness_score: readinessScore,
        notes: notes || undefined,
      });
      setIsFinishModalOpen(false);
      navigate('/', { replace: true });
    } catch (err: any) {
      const status = err?.response?.status || err?.status;
      const detail = err?.response?.data?.detail;

      // Если 404 или сессия не найдена / уже завершена — сбрасываем и уходим на главную
      const isStaleSession =
        status === 404 ||
        (typeof detail === 'string' &&
          (detail.includes('не найдена') ||
            detail.includes('не найдено') ||
            detail.includes('завершена')));

      if (isStaleSession) {
        clearSession();
        setIsFinishModalOpen(false);
        navigate('/', { replace: true });
        return;
      }

      const msg = detail
        ? typeof detail === 'string'
          ? detail
          : JSON.stringify(detail)
        : (isEn ? 'Failed to finish workout. Please try again.' : 'Не удалось завершить тренировку. Попробуйте снова.');
      setFinishError(msg);
    }
  };

  const handleDiscard = async () => {
    if (!activeSession) return;
    setIsDiscarding(true);
    try {
      await discardSession(activeSession.id);
      setIsDiscardModalOpen(false);
      navigate('/', { replace: true });
    } catch (err) {
      console.error('Failed to discard session', err);
      clearSession();
      setIsDiscardModalOpen(false);
      navigate('/', { replace: true });
    } finally {
      setIsDiscarding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Шапка тренировки */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div>
            <h2 className="text-lg font-black text-white">{isEn ? 'Workout Session' : 'Тренировочная сессия'}</h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>{isEn ? 'Duration: ' : 'Длительность: '}</span>
              <strong className="text-slate-200 tabular-nums">{formatElapsed(elapsedSeconds)}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsDiscardModalOpen(true)}
              className="rounded-xl border-rose-500/40 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 hover:border-rose-500"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              {isEn ? 'Discard' : 'Отменить'}
            </Button>
            <Button
              size="sm"
              variant="success"
              onClick={() => setIsFinishModalOpen(true)}
              className="rounded-xl"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              {isEn ? 'Finish' : 'Завершить'}
            </Button>
          </div>
        </div>

        {/* Индикаторы метрик сессии */}
        <div className="grid grid-cols-2 gap-3 pt-3">
          <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <Weight className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">{isEn ? 'Tonnage' : 'Тоннаж'}</div>
              <div className="text-sm font-black text-white">
                {activeSession.total_tonnage} <span className="text-xs text-slate-400 font-normal">{isEn ? 'kg' : 'кг'}</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Hard Sets</div>
              <div className="text-sm font-black text-white">
                {activeSession.hard_sets_count}{' '}
                <span className="text-xs text-slate-400 font-normal">{isEn ? 'sets' : 'подходов'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Уведомление авторегуляции / делода */}
        {lastAutoregResult && (
          <div className="mt-3 p-3 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 text-xs text-indigo-200">
            <div className="font-semibold text-white mb-0.5">{isEn ? 'Autoregulation Feedback:' : 'Отклик авторегуляции:'}</div>
            <div>{lastAutoregResult.feedback_message}</div>
          </div>
        )}

        {lastAutoregResult?.deload_warning && (
          <div className="mt-2 p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{isEn ? 'Warning: Fatigue accumulation detected. A Deload week is recommended!' : 'Внимание: Обнаружено накопление усталости. Рекомендуется запланировать разгрузку (Deload)!'}</span>
          </div>
        )}
      </div>

      {/* Список упражнений */}
      <div className="space-y-4">
        {exerciseGroups.length === 0 ? (
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto">
              <Dumbbell className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{isEn ? 'No exercises in this workout yet' : 'В тренировке пока нет упражнений'}</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                {isEn
                  ? 'Add an exercise from the catalog or finish the workout session.'
                  : 'Добавьте упражнение из каталога или завершите сессию.'}
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Button size="sm" onClick={() => setIsAddExerciseModalOpen(true)}>
                <Plus className="w-4 h-4 mr-1.5" />
                {t('workout.addExercise')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setIsFinishModalOpen(true)}>
                {isEn ? 'Finish Session' : 'Завершить сессию'}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {exerciseGroups.map((group) => (
              <ExerciseCard
                key={group.exerciseId}
                exerciseId={group.exerciseId}
                exerciseName={group.exerciseName}
                sets={group.sets}
                onCompleteSet={handleCompleteSet}
                onAddSet={handleAddSet}
                onSwapExercise={handleSwapExercise}
                onDeleteExercise={handleDeleteExercise}
                onDeleteSet={handleDeleteSet}
                isLoading={isLoading}
              />
            ))}

            {/* Кнопка добавления упражнения во время тренировки */}
            <div className="pt-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setIsAddExerciseModalOpen(true)}
                className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-slate-800 hover:border-indigo-500/60 bg-slate-900/40 hover:bg-indigo-500/5 text-slate-300 hover:text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4 text-indigo-400" />
                <span>{isEn ? '+ Add Exercise' : '+ Добавить упражнение'}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Каталог упражнений для добавления в активную тренировку */}
      <ExercisePickerModal
        isOpen={isAddExerciseModalOpen}
        onClose={() => setIsAddExerciseModalOpen(false)}
        exercises={exercises}
        onSelectExercise={handleAddExercise}
        title={t('workout.addExerciseTitle')}
      />

      {/* Каталог упражнений для замены упражнения (Swap) */}
      <ExercisePickerModal
        isOpen={!!swappingExerciseId}
        onClose={() => setSwappingExerciseId(null)}
        exercises={exercises}
        selectedExerciseId={swappingExerciseId || undefined}
        onSelectExercise={handleConfirmSwap}
        title={t('workout.swapExerciseTitle')}
      />

      {/* Модальное окно завершения тренировки */}
      <Modal
        isOpen={isFinishModalOpen}
        onClose={() => setIsFinishModalOpen(false)}
        title={isEn ? 'Finish Workout' : 'Завершение тренировки'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              {isEn ? 'Readiness / Well-being rating (1–10)' : 'Оценка готовности / самочувствия (1–10)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="1"
                max="10"
                value={readinessScore}
                onChange={(e) => setReadinessScore(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <span className="text-base font-black text-indigo-400 w-8 text-center">
                {readinessScore}
              </span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>{isEn ? '1 - Exhausted' : '1 - Полное истощение'}</span>
              <span>{isEn ? '10 - Excellent' : '10 - Отличное'}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              {isEn ? 'Workout Notes' : 'Заметки к тренировке'}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isEn ? 'How did the workout feel? Sleep, nutrition...' : 'Как прошла тренировка? Самочувствие, сон, питание...'}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {finishError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{finishError}</span>
              </div>
              <div className="pt-1 border-t border-rose-500/20 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    clearSession();
                    setIsFinishModalOpen(false);
                    navigate('/', { replace: true });
                  }}
                  className="text-[11px] font-semibold text-rose-300 hover:text-white underline cursor-pointer"
                >
                  {isEn ? 'Reset session and return home' : 'Сбросить сессию и вернуться на главную'}
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 flex gap-3">
            <Button
              variant="outline"
              fullWidth
              onClick={() => { setIsFinishModalOpen(false); setFinishError(null); }}
            >
              {isEn ? 'Cancel' : 'Отмена'}
            </Button>
            <Button
              variant="success"
              fullWidth
              isLoading={isLoading}
              onClick={handleFinish}
            >
              {isEn ? 'Confirm and Save' : 'Подтвердить и сохранить'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Модальное окно подтверждения Discard (полного удаления активной тренировки) */}
      <Modal
        isOpen={isDiscardModalOpen}
        onClose={() => {
          if (!isDiscarding) setIsDiscardModalOpen(false);
        }}
        title={isEn ? 'Discard Workout?' : 'Отменить тренировку?'}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300 leading-relaxed">
            {isEn
              ? 'Are you sure you want to discard this workout? It will be permanently deleted and will not appear in your workout history.'
              : 'Вы уверены, что хотите отменить эту тренировку? Она будет полностью удалена без сохранения в историю.'}
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsDiscardModalOpen(false)}
              disabled={isDiscarding}
            >
              {isEn ? 'Keep Training' : 'Продолжить'}
            </Button>
            <Button
              variant="danger"
              onClick={handleDiscard}
              isLoading={isDiscarding}
            >
              <Trash2 className="w-4 h-4 mr-1.5" />
              {isEn ? 'Discard Workout' : 'Удалить тренировку'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
