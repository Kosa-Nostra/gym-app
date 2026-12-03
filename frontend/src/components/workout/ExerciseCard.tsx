import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, ArrowLeftRight, Plus, Check, Trophy } from 'lucide-react';
import clsx from 'clsx';
import type { SessionSet, CompleteSetData } from '../../types';
import { SetRow } from './SetRow';
import { SwipeableRow } from '../ui/SwipeableRow';

interface ExerciseCardProps {
  indexNumber?: number;
  exerciseId: string;
  exerciseName: string;
  sets: SessionSet[];
  onCompleteSet: (setId: string, data: CompleteSetData) => Promise<void>;
  onAddSet: (exerciseId: string) => Promise<void> | void;
  onSwapExercise: (exerciseId: string) => void;
  onDeleteExercise?: (exerciseId: string) => Promise<void> | void;
  onDeleteSet?: (setId: string) => Promise<void> | void;
  isLoading?: boolean;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  indexNumber = 1,
  exerciseId,
  exerciseName,
  sets,
  onCompleteSet,
  onAddSet,
  onSwapExercise,
  onDeleteExercise,
  onDeleteSet,
  isLoading = false,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  const completedCount = sets.filter((s) => s.is_completed).length;
  const isAllCompleted = sets.length > 0 && completedCount === sets.length;
  const paddedIndex = String(indexNumber).padStart(2, '0');

  const [isCollapsed, setIsCollapsed] = useState(isAllCompleted);

  useEffect(() => {
    if (isAllCompleted) {
      setIsCollapsed(true);
    }
  }, [isAllCompleted]);

  // Показатели для 3-колоночной мини-сводки упражнения (как на референсе Train set by set)
  const bestE1RM = sets.reduce((max, s) => Math.max(max, s.computed_e1rm || 0), 0);
  const firstPlanSet = sets[0];
  const bestDoneSet = sets
    .filter((s) => s.is_completed && s.fact_weight)
    .sort((a, b) => (b.fact_weight || 0) - (a.fact_weight || 0))[0];

  const cardContent = isCollapsed ? (
    // Свёрнутая карточка упражнения (приглушённый вид + водяной номер 01, 02 справа)
    <div
      onClick={() => setIsCollapsed(false)}
      className={clsx(
        'relative overflow-hidden rounded-3xl p-4 sm:p-5 border transition cursor-pointer select-none group',
        isAllCompleted
          ? 'bg-[#111317] border-white/[0.05] hover:border-white/[0.12]'
          : 'bg-[#14161B] border-white/[0.08] hover:border-white/[0.16]'
      )}
      title={isEn ? 'Click to expand exercise' : 'Нажмите, чтобы развернуть упражнение'}
    >
      {/* Большой полупрозрачный номер на фоне (стиль 1 · PLAN TODAY) */}
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-6xl font-black text-white/[0.04] font-mono tracking-tighter select-none">
        {paddedIndex}
      </span>

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={clsx(
              'w-8 h-8 rounded-full flex items-center justify-center shrink-0 border transition',
              isAllCompleted
                ? 'bg-[#D4FF33]/15 border-[#D4FF33]/40 text-[#D4FF33]'
                : 'bg-[#1C1F26] border-white/[0.08] text-zinc-400'
            )}
          >
            {isAllCompleted ? (
              <Check className="w-4 h-4 stroke-[2.5]" />
            ) : (
              <span className="text-xs font-extrabold tabular-nums">{paddedIndex}</span>
            )}
          </div>

          <div className="min-w-0">
            <h3
              className={clsx(
                'text-base font-bold leading-tight truncate transition-colors',
                isAllCompleted ? 'text-zinc-400 group-hover:text-white' : 'text-white group-hover:text-[#D4FF33]'
              )}
            >
              {exerciseName}
            </h3>
            <p
              className={clsx(
                'text-xs mt-0.5 font-medium tabular-nums',
                isAllCompleted ? 'text-zinc-500' : 'text-zinc-400'
              )}
            >
              {isEn
                ? `${completedCount} of ${sets.length} sets`
                : `${completedCount} из ${sets.length} подходов`}
            </p>
          </div>
        </div>

        <div className="w-8 h-8 rounded-full bg-white/[0.05] group-hover:bg-white/[0.1] text-zinc-400 group-hover:text-white flex items-center justify-center transition shrink-0">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>
    </div>
  ) : (
    // Развёрнутая карточка упражнения (стиль Plan Today + Train Set By Set)
    <div className="relative overflow-hidden bg-[#14161B] border border-white/[0.09] rounded-3xl p-4 sm:p-5 space-y-4 shadow-xl">
      {/* Шапка упражнения */}
      <div
        onClick={() => setIsCollapsed(true)}
        className="flex items-start justify-between gap-3 cursor-pointer select-none group"
        title={isEn ? 'Click to collapse exercise' : 'Нажмите, чтобы свернуть упражнение'}
      >
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono mb-0.5">
            {isEn ? `EXERCISE ${paddedIndex}` : `УПРАЖНЕНИЕ ${paddedIndex}`}
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-white tracking-tight leading-tight group-hover:text-[#D4FF33] transition-colors">
            {exerciseName}
          </h3>
        </div>

        <div className="w-8 h-8 rounded-full bg-white/[0.06] group-hover:bg-white/[0.12] text-zinc-300 group-hover:text-white flex items-center justify-center transition shrink-0">
          <ChevronUp className="w-4 h-4" />
        </div>
      </div>

      {/* Компактная 3-колоночная полоска показателей (как SETS | PLAN | BEST на референсе) */}
      <div className="grid grid-cols-3 divide-x divide-white/[0.07] bg-[#0D0E12] border border-white/[0.07] rounded-2xl p-3">
        <div className="pr-2.5 flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            {isEn ? 'SETS' : 'ПОДХОДЫ'}
          </span>
          <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
            {completedCount}
            <span className="text-zinc-500 font-semibold text-xs">/{sets.length}</span>
          </div>
          {/* Сегментированная шкала как на референсе */}
          <div className="flex items-center gap-1 mt-1.5">
            {sets.slice(0, 8).map((s) => (
              <span
                key={s.id}
                className={clsx(
                  'h-1 flex-1 rounded-full transition-colors',
                  s.is_completed ? 'bg-[#D4FF33]' : 'bg-white/[0.12]'
                )}
              />
            ))}
          </div>
        </div>

        <div className="px-2.5 flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            {isEn ? 'PLAN' : 'ПЛАН'}
          </span>
          <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
            {firstPlanSet ? `${firstPlanSet.plan_weight}` : '—'}{' '}
            <span className="text-[11px] font-semibold text-zinc-500">{isEn ? 'kg' : 'кг'}</span>
          </div>
          <div className="text-[10px] text-zinc-500 font-medium tabular-nums mt-0.5">
            {firstPlanSet ? `${firstPlanSet.plan_reps} × @${firstPlanSet.plan_rpe}` : '—'}
          </div>
        </div>

        <div className="pl-2.5 flex flex-col justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
            {bestE1RM > 0 && <Trophy className="w-2.5 h-2.5 text-[#D4FF33]" />}
            <span>{bestE1RM > 0 ? 'e1RM' : isEn ? 'BEST' : 'МАКС'}</span>
          </span>
          <div className="text-base font-extrabold text-[#D4FF33] tabular-nums mt-0.5">
            {bestE1RM > 0 ? bestE1RM : bestDoneSet?.fact_weight ?? '—'}{' '}
            {(bestE1RM > 0 || bestDoneSet?.fact_weight) && (
              <span className="text-[11px] font-semibold text-zinc-500">{isEn ? 'kg' : 'кг'}</span>
            )}
          </div>
          <div className="text-[10px] text-zinc-500 font-medium tabular-nums mt-0.5">
            {bestDoneSet
              ? `${bestDoneSet.fact_weight} × ${bestDoneSet.fact_reps}`
              : isEn
              ? 'no sets yet'
              : 'нет факта'}
          </div>
        </div>
      </div>

      {/* Список подходов упражнения */}
      <div className="space-y-2">
        {sets.map((set, idx) => {
          const firstIncomplete = sets.find((s) => !s.is_completed);
          const isActive = firstIncomplete?.id === set.id;

          return (
            <SetRow
              key={set.id}
              set={set}
              setNumberInExercise={idx + 1}
              isActive={isActive}
              onComplete={onCompleteSet}
              onDeleteSet={onDeleteSet}
              isLoading={isLoading}
            />
          );
        })}
      </div>

      {/* Нижняя панель действий упражнения: + Add Set (крупнее, как на референсе) и Swap */}
      <div className="pt-1 flex items-center gap-2">
        <button
          type="button"
          disabled={isLoading}
          onClick={(e) => {
            e.stopPropagation();
            onAddSet(exerciseId);
          }}
          className="flex-[2] py-2.5 px-3 rounded-2xl bg-[#1C1F26] hover:bg-[#252932] border border-white/[0.08] hover:border-[#D4FF33]/40 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5 text-[#D4FF33]" />
          <span>{t('workout.addSet')}</span>
        </button>

        <button
          type="button"
          disabled={isLoading}
          onClick={(e) => {
            e.stopPropagation();
            onSwapExercise(exerciseId);
          }}
          className="flex-1 py-2.5 px-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] text-zinc-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-zinc-400" />
          <span>{t('workout.swap')}</span>
        </button>
      </div>
    </div>
  );

  if (onDeleteExercise) {
    return (
      <SwipeableRow
        onDelete={() => onDeleteExercise(exerciseId)}
        revealWidth={88}
        roundedClass="rounded-3xl"
        disabled={isLoading}
      >
        {cardContent}
      </SwipeableRow>
    );
  }

  return cardContent;
};
