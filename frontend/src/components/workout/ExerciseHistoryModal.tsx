import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Calendar, Dumbbell, Award, Flame, TrendingUp, CheckCircle2, Clock } from 'lucide-react';
import type { Exercise, ExerciseHistoryResponse } from '../../types';
import { exercisesApi } from '../../api/exercises';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { getEquipmentLabel, getExerciseEquipment, getMuscleLabel } from '../../utils/exerciseEquipment';

interface ExerciseHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercise: Exercise | null;
  onSelectExercise?: (exercise: Exercise) => void;
}

export const ExerciseHistoryModal: React.FC<ExerciseHistoryModalProps> = ({
  isOpen,
  onClose,
  exercise,
  onSelectExercise,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const [history, setHistory] = useState<ExerciseHistoryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !exercise) {
      setHistory(null);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    exercisesApi
      .getHistory(exercise.id)
      .then((data) => {
        setHistory(data);
      })
      .catch(() => {
        setError(t('exercisePicker.errorHistory'));
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [isOpen, exercise, t]);

  if (!isOpen || !exercise) return null;

  const eqType = getExerciseEquipment(exercise.name, exercise.description);

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(isEn ? 'en-US' : 'ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-[#0D0E12] border border-white/[0.1] rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка модального окна */}
        <div className="p-4 sm:p-5 border-b border-white/[0.07] flex items-start justify-between bg-[#14161B]/95 sticky top-0 z-10">
          <div className="space-y-1.5 min-w-0 pr-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#D4FF33]/12 text-[#D4FF33] font-semibold border border-[#D4FF33]/25">
                {getEquipmentLabel(eqType, i18n.language)}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/[0.06] text-zinc-300 font-medium border border-white/[0.08]">
                {getMuscleLabel(exercise.primary_muscle, i18n.language)}
              </span>
              <Badge variant={exercise.is_compound ? 'primary' : 'slate'} size="sm">
                {exercise.is_compound ? t('exercisePicker.compound') : t('exercisePicker.isolation')}
              </Badge>
            </div>

            <h3 className="text-lg sm:text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-[#D4FF33] shrink-0" />
              <span className="truncate">{exercise.name}</span>
            </h3>

            {exercise.description && (
              <p className="text-xs text-zinc-400 line-clamp-2">{exercise.description}</p>
            )}
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.07] text-zinc-400 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
            title={t('exercisePicker.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Тело окна */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {isLoading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#D4FF33] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-zinc-400">{t('exercisePicker.loadingHistory')}</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs text-center">
              {error}
            </div>
          ) : history ? (
            <>
              {/* Статистика упражнения */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-2xl bg-[#14161B] border border-white/[0.07] text-center">
                  <div className="flex items-center justify-center gap-1 text-zinc-400 text-[10px] uppercase font-bold mb-1">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t('exercisePicker.workoutsCount')}</span>
                  </div>
                  <div className="text-lg font-extrabold text-white tabular-nums">
                    {history.total_sessions}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#14161B] border border-white/[0.07] text-center">
                  <div className="flex items-center justify-center gap-1 text-zinc-400 text-[10px] uppercase font-bold mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t('exercisePicker.setsCount')}</span>
                  </div>
                  <div className="text-lg font-extrabold text-white tabular-nums">
                    {history.total_sets}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#14161B] border border-white/[0.07] text-center">
                  <div className="flex items-center justify-center gap-1 text-zinc-400 text-[10px] uppercase font-bold mb-1">
                    <Award className="w-3.5 h-3.5 text-[#D4FF33]" />
                    <span>{t('exercisePicker.maxWeightRecord')}</span>
                  </div>
                  <div className="text-lg font-extrabold text-[#D4FF33] tabular-nums">
                    {history.max_weight !== null ? `${history.max_weight} ${isEn ? 'kg' : 'кг'}` : '—'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#14161B] border border-white/[0.07] text-center">
                  <div className="flex items-center justify-center gap-1 text-zinc-400 text-[10px] uppercase font-bold mb-1">
                    <TrendingUp className="w-3.5 h-3.5 text-[#D4FF33]" />
                    <span>{t('exercisePicker.bestE1RM')}</span>
                  </div>
                  <div className="text-lg font-extrabold text-white tabular-nums">
                    {history.best_e1rm ? `${Math.round(history.best_e1rm)} ${isEn ? 'kg' : 'кг'}` : '—'}
                  </div>
                </div>
              </div>

              {/* История тренировок */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#D4FF33]" />
                  <span>{t('exercisePicker.pastPerformances', { count: history.sessions.length })}</span>
                </h4>

                {history.sessions.length === 0 ? (
                  <div className="p-8 rounded-3xl bg-[#14161B] border border-dashed border-white/[0.08] text-center space-y-2">
                    <div className="w-10 h-10 rounded-2xl bg-[#1C1F26] text-zinc-400 flex items-center justify-center mx-auto">
                      <Dumbbell className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-zinc-200">
                      {t('exercisePicker.notPerformedYet')}
                    </p>
                    <p className="text-[11px] text-zinc-400 max-w-sm mx-auto">
                      {t('exercisePicker.notPerformedDesc')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {history.sessions.map((sess) => (
                      <div
                        key={sess.session_id}
                        className="p-4 rounded-2xl bg-[#14161B] border border-white/[0.07] space-y-3 shadow-md"
                      >
                        <div className="flex items-center justify-between pb-2 border-b border-white/[0.07] text-xs">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-[#D4FF33]" />
                            <span className="font-semibold text-zinc-200">
                              {formatDate(sess.start_time)}
                            </span>
                          </div>
                          {sess.workout_title && (
                            <span className="text-[11px] text-zinc-400 font-medium truncate max-w-[200px]">
                              {sess.workout_title}
                            </span>
                          )}
                        </div>

                        {/* Таблица подходов */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left">
                            <thead>
                              <tr className="text-[10px] text-zinc-500 uppercase border-b border-white/[0.07]">
                                <th className="pb-1.5 font-bold">{t('exercisePicker.set')}</th>
                                <th className="pb-1.5 font-bold">{t('exercisePicker.factWeightReps')}</th>
                                <th className="pb-1.5 font-bold text-center">RPE</th>
                                <th className="pb-1.5 font-bold text-right">e1RM</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.04] tabular-nums">
                              {sess.sets.map((s) => {
                                const weight = s.fact_weight ?? s.plan_weight;
                                const reps = s.fact_reps ?? s.plan_reps;
                                const rpe = s.fact_rpe ?? s.plan_rpe;

                                return (
                                  <tr key={s.id} className="text-zinc-300">
                                    <td className="py-1.5 font-bold text-zinc-400">
                                      #{s.set_order}
                                    </td>
                                    <td className="py-1.5 font-semibold text-white">
                                      {weight} {isEn ? 'kg' : 'кг'} × {reps}
                                    </td>
                                    <td className="py-1.5 text-center font-bold text-[#D4FF33]">
                                      {rpe}
                                    </td>
                                    <td className="py-1.5 text-right font-medium text-zinc-200">
                                      {s.computed_e1rm ? `${Math.round(s.computed_e1rm)} ${isEn ? 'kg' : 'кг'}` : '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Футер с кнопками */}
        <div className="p-4 border-t border-white/[0.07] bg-[#14161B] flex items-center justify-between gap-3 sticky bottom-0">
          <Button variant="outline" size="sm" onClick={onClose} className="rounded-full">
            {t('exercisePicker.close')}
          </Button>

          {onSelectExercise && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onSelectExercise(exercise);
                onClose();
              }}
              className="rounded-full"
            >
              {t('exercisePicker.selectThisExercise')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
