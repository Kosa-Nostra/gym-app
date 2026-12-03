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
  Activity,
  Award,
  ArrowRight,
} from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';
import { useExercises } from '../../hooks/useQueries';
import type { CompleteSetData, SessionSet, Exercise, WorkoutSession } from '../../types';
import { ExerciseCard } from './ExerciseCard';
import { ExercisePickerModal } from './ExercisePickerModal';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface WorkoutScreenProps {
  onViewCompleted?: (session: WorkoutSession) => void;
}

export const WorkoutScreen: React.FC<WorkoutScreenProps> = ({ onViewCompleted }) => {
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
  const [finishedSummary, setFinishedSummary] = useState<WorkoutSession | null>(null);

  const [isAddExerciseModalOpen, setIsAddExerciseModalOpen] = useState(false);
  const [swappingExerciseId, setSwappingExerciseId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeSession || activeSession.is_completed) return;
    const startTime = new Date(activeSession.start_time).getTime();

    const updateElapsed = () => {
      const now = new Date().getTime();
      setElapsedSeconds(Math.max(0, Math.floor((now - startTime) / 1000)));
    };
    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);

    return () => clearInterval(interval);
  }, [activeSession]);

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

  const formatElapsed = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    }
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Экран поздравления после успешного завершения тренировки (в стиле референсов №3 и №4)
  if (finishedSummary) {
    const startMs = new Date(finishedSummary.start_time).getTime();
    const endMs = finishedSummary.end_time ? new Date(finishedSummary.end_time).getTime() : Date.now();
    const durationMin = Math.max(1, Math.round((endMs - startMs) / 60000));

    return (
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#090A0C] min-h-[540px] flex flex-col justify-between p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-300">
        {/* Размытое фото спринтера на фоне */}
        <img
          src="/images/celebration-sprint-bw.jpg"
          alt=""
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-40 blur-[2px] scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090A0C]/85 via-[#090A0C]/55 to-[#090A0C]" />

        <div className="relative z-10 flex justify-center pt-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4FF33]/15 backdrop-blur-md border border-[#D4FF33]/35 text-[11px] font-bold text-[#D4FF33] uppercase tracking-wider">
            <Award className="w-3.5 h-3.5" />
            <span>{isEn ? 'Session Logged' : 'Тренировка записана'}</span>
          </div>
        </div>

        <div className="relative z-10 text-center space-y-4 my-auto py-8">
          <div className="w-16 h-16 rounded-full bg-[#D4FF33] text-[#090A0C] flex items-center justify-center mx-auto shadow-[0_0_40px_rgba(212,255,51,0.5)]">
            <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              {isEn ? 'Great Work!' : 'Отличная работа!'}
            </h2>
            <p className="text-xs text-zinc-300 max-w-xs mx-auto leading-relaxed">
              {isEn
                ? 'All metrics and autoregulation recommendations have been saved.'
                : 'Все подходы, тоннаж и отклики авторегуляции сохранены в вашу историю.'}
            </p>
          </div>

          {/* 3 стеклянные капсулы итогов */}
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            <div className="rounded-2xl bg-[#14161B]/75 backdrop-blur-xl border border-white/[0.1] p-3 text-center">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                {isEn ? 'Time' : 'Время'}
              </div>
              <div className="text-lg font-extrabold text-white tabular-nums mt-0.5">
                {durationMin} <span className="text-[11px] text-zinc-400 font-medium">{isEn ? 'm' : 'м'}</span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#14161B]/75 backdrop-blur-xl border border-white/[0.1] p-3 text-center">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                {isEn ? 'Tonnage' : 'Тоннаж'}
              </div>
              <div className="text-lg font-extrabold text-[#D4FF33] tabular-nums mt-0.5">
                {Math.round(finishedSummary.total_tonnage)}{' '}
                <span className="text-[11px] text-zinc-400 font-medium">{isEn ? 'kg' : 'кг'}</span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#14161B]/75 backdrop-blur-xl border border-white/[0.1] p-3 text-center">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                Hard Sets
              </div>
              <div className="text-lg font-extrabold text-white tabular-nums mt-0.5">
                {finishedSummary.hard_sets_count}
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-2.5">
          <Button
            fullWidth
            size="lg"
            variant="primary"
            onClick={() => navigate('/', { replace: true })}
          >
            <span>{isEn ? 'Done' : 'Готово'}</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
          {onViewCompleted && (
            <Button
              fullWidth
              variant="outline"
              className="backdrop-blur-md"
              onClick={() => onViewCompleted(finishedSummary)}
            >
              {isEn ? 'View Workout Breakdown' : 'Подробный отчёт'}
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!activeSession || activeSession.is_completed) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-zinc-400 text-sm">{t('workout.noActiveSession')}</p>
        <Button onClick={() => navigate('/')}>{isEn ? 'Home' : 'На главную'}</Button>
      </div>
    );
  }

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
      const finished = await finishSession({
        readiness_score: readinessScore,
        notes: notes || undefined,
      });
      setIsFinishModalOpen(false);
      if (finished) {
        setFinishedSummary(finished);
      } else {
        navigate('/', { replace: true });
      }
    } catch (err: any) {
      const status = err?.response?.status || err?.status;
      const detail = err?.response?.data?.detail;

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
        : isEn
        ? 'Failed to finish workout. Please try again.'
        : 'Не удалось завершить тренировку. Попробуйте снова.';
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

  const completedExercisesCount = exerciseGroups.filter(
    (g) => g.sets.length > 0 && g.sets.every((s) => s.is_completed)
  ).length;

  return (
    <div className="space-y-4">
      {/* Шапка активной тренировки */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-3xl p-4 sm:p-5 shadow-xl space-y-3.5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
              {isEn ? 'Active Workout' : 'Тренировка'}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-0.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#D4FF33]" />
              <strong className="text-zinc-100 font-mono">{formatElapsed(elapsedSeconds)}</strong>
              <span className="text-zinc-600">·</span>
              <span>
                {isEn
                  ? `${completedExercisesCount} of ${exerciseGroups.length} done`
                  : `${completedExercisesCount} из ${exerciseGroups.length} выполнено`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsDiscardModalOpen(true)}
              className="rounded-full border-rose-500/35 text-rose-400 hover:bg-rose-500/15 hover:text-rose-300"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" />
              {isEn ? 'Discard' : 'Отменить'}
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsFinishModalOpen(true)}
              className="rounded-full"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              {isEn ? 'Finish' : 'Завершить'}
            </Button>
          </div>
        </div>

        {/* Компактные метрики сессии */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-2xl bg-[#0D0E12] border border-white/[0.06] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#D4FF33]/12 text-[#D4FF33] flex items-center justify-center shrink-0">
              <Weight className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-zinc-500">
                {isEn ? 'Tonnage' : 'Тоннаж'}
              </div>
              <div className="text-sm font-extrabold text-white tabular-nums">
                {activeSession.total_tonnage}{' '}
                <span className="text-xs text-zinc-500 font-medium">{isEn ? 'kg' : 'кг'}</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#0D0E12] border border-white/[0.06] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-400 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-zinc-500">Hard Sets</div>
              <div className="text-sm font-extrabold text-white tabular-nums">
                {activeSession.hard_sets_count}{' '}
                <span className="text-xs text-zinc-500 font-medium">
                  {isEn ? 'sets' : 'подходов'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Стеклянный отклик авторегуляции ("Сигнал тела") */}
        {lastAutoregResult && (
          <div className="p-3 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-[#D4FF33]/25 text-xs text-zinc-200 flex items-start gap-2.5">
            <Activity className="w-4 h-4 text-[#D4FF33] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-white mb-0.5">
                {isEn ? 'Autoregulation Signal' : 'Сигнал авторегуляции'}
              </div>
              <div className="text-zinc-300 leading-relaxed">{lastAutoregResult.feedback_message}</div>
            </div>
          </div>
        )}

        {lastAutoregResult?.deload_warning && (
          <div className="p-3 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {isEn
                ? 'Warning: Fatigue accumulation detected. A Deload week is recommended!'
                : 'Внимание: обнаружено накопление усталости. Рекомендуется разгрузка (Deload)!'}
            </span>
          </div>
        )}
      </div>

      {/* Список упражнений */}
      <div className="space-y-3">
        {exerciseGroups.length === 0 ? (
          <div className="p-8 rounded-3xl bg-[#14161B] border border-white/[0.07] text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#D4FF33]/12 border border-[#D4FF33]/25 text-[#D4FF33] flex items-center justify-center mx-auto">
              <Dumbbell className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {isEn ? 'No exercises in this workout yet' : 'В тренировке пока нет упражнений'}
              </h3>
              <p className="text-xs text-zinc-400 max-w-sm mx-auto mt-1">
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
            {exerciseGroups.map((group, idx) => (
              <ExerciseCard
                key={group.exerciseId}
                indexNumber={idx + 1}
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

            {/* Кнопка добавления упражнения */}
            <div className="pt-1">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setIsAddExerciseModalOpen(true)}
                className="w-full py-3.5 px-4 rounded-3xl border border-dashed border-white/[0.15] hover:border-[#D4FF33]/60 bg-[#14161B]/60 hover:bg-[#191C22] text-zinc-200 hover:text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4 text-[#D4FF33]" />
                <span>{isEn ? 'Add Exercise' : 'Добавить упражнение'}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Каталог упражнений */}
      <ExercisePickerModal
        isOpen={isAddExerciseModalOpen}
        onClose={() => setIsAddExerciseModalOpen(false)}
        exercises={exercises}
        onSelectExercise={handleAddExercise}
        title={t('workout.addExerciseTitle')}
      />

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
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
              {isEn ? 'Readiness / Well-being rating (1–10)' : 'Оценка готовности / самочувствия (1–10)'}
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="1"
                max="10"
                value={readinessScore}
                onChange={(e) => setReadinessScore(Number(e.target.value))}
                className="w-full accent-[#D4FF33] cursor-pointer"
              />
              <span className="text-lg font-extrabold text-[#D4FF33] w-8 text-center tabular-nums">
                {readinessScore}
              </span>
            </div>
            <div className="flex justify-between text-[10px] text-zinc-500 mt-1">
              <span>{isEn ? '1 - Exhausted' : '1 - Истощён'}</span>
              <span>{isEn ? '10 - Excellent' : '10 - Отличное'}</span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              {isEn ? 'Workout Notes' : 'Заметки к тренировке'}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isEn
                  ? 'How did the workout feel? Sleep, nutrition...'
                  : 'Как прошла тренировка? Самочувствие, сон, питание...'
              }
              className="w-full px-3.5 py-2.5 bg-[#0D0E12] border border-white/[0.09] rounded-2xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
            />
          </div>

          {finishError && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs space-y-2">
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
              onClick={() => {
                setIsFinishModalOpen(false);
                setFinishError(null);
              }}
            >
              {isEn ? 'Cancel' : 'Отмена'}
            </Button>
            <Button
              variant="primary"
              fullWidth
              isLoading={isLoading}
              onClick={handleFinish}
            >
              {isEn ? 'Confirm and Save' : 'Подтвердить и сохранить'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Модальное окно подтверждения Discard */}
      <Modal
        isOpen={isDiscardModalOpen}
        onClose={() => {
          if (!isDiscarding) setIsDiscardModalOpen(false);
        }}
        title={isEn ? 'Discard Workout?' : 'Отменить тренировку?'}
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-300 leading-relaxed">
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
