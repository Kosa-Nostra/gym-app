import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dumbbell, ChevronDown, ChevronUp, ArrowLeftRight, Plus } from 'lucide-react';
import clsx from 'clsx';
import type { SessionSet, CompleteSetData } from '../../types';
import { Badge } from '../ui/Badge';
import { SetRow } from './SetRow';
import { SwipeableRow } from '../ui/SwipeableRow';

interface ExerciseCardProps {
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

  // Упражнение сворачивается после выполнения всех подходов (с возможностью развернуть)
  const [isCollapsed, setIsCollapsed] = useState(isAllCompleted);

  // При переходе всех сетов в статус выполненных автоматически сворачиваем
  useEffect(() => {
    if (isAllCompleted) {
      setIsCollapsed(true);
    }
  }, [isAllCompleted]);

  const cardContent = isCollapsed ? (
    // Свернутое состояние карточки упражнения
    <div className="bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-3xl p-4 transition shadow-md">
      <div
        onClick={() => setIsCollapsed(false)}
        className="flex items-center justify-between cursor-pointer select-none group"
        title={isEn ? 'Click to expand exercise' : 'Нажмите, чтобы развернуть упражнение'}
      >
        <div className="flex items-center gap-3">
          <div
            className={clsx(
              'w-8 h-8 rounded-xl flex items-center justify-center font-bold',
              isAllCompleted ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-indigo-400'
            )}
          >
            <Dumbbell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white leading-tight group-hover:text-indigo-300 transition-colors">
              {exerciseName}
            </h3>
            <p className="text-[11px] text-emerald-400 font-medium">
              {isAllCompleted
                ? isEn
                  ? `All ${sets.length} sets completed`
                  : `Все ${sets.length} подходов выполнены`
                : isEn
                ? `Completed ${completedCount} of ${sets.length} sets`
                : `Выполнено ${completedCount} из ${sets.length} подходов`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAllCompleted ? (
            <Badge variant="success" size="sm">
              {isEn ? 'Completed' : 'Завершено'}
            </Badge>
          ) : (
            <Badge variant="primary" size="sm">
              {isEn ? 'In progress' : 'В процессе'}
            </Badge>
          )}
          <div className="w-7 h-7 rounded-lg bg-slate-800 text-slate-400 group-hover:text-white flex items-center justify-center transition">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  ) : (
    // Развернутое состояние карточки упражнения
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-md">
      <div
        onClick={() => setIsCollapsed(true)}
        className="flex items-center justify-between cursor-pointer select-none group"
        title={isEn ? 'Click to collapse exercise' : 'Нажмите, чтобы свернуть упражнение'}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={clsx(
              'w-8 h-8 rounded-xl flex items-center justify-center',
              isAllCompleted ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-indigo-400'
            )}
          >
            <Dumbbell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white leading-tight group-hover:text-indigo-300 transition-colors">
              {exerciseName}
            </h3>
            <p className="text-[11px] text-slate-400">
              {isEn
                ? `Completed ${completedCount} of ${sets.length} sets`
                : `Выполнено ${completedCount} из ${sets.length} подходов`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAllCompleted ? (
            <Badge variant="success" size="sm">
              {isEn ? 'Completed' : 'Завершено'}
            </Badge>
          ) : (
            <Badge variant="primary" size="sm">
              {isEn ? 'In progress' : 'В процессе'}
            </Badge>
          )}
          <div className="w-7 h-7 rounded-lg bg-slate-800 text-slate-400 group-hover:text-white flex items-center justify-center transition">
            <ChevronUp className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Список подходов упражнения */}
      <div className="space-y-2.5">
        {sets.map((set) => {
          // Активным считается первый незавершённый подход
          const firstIncomplete = sets.find((s) => !s.is_completed);
          const isActive = firstIncomplete?.id === set.id;

          return (
            <SetRow
              key={set.id}
              set={set}
              isActive={isActive}
              onComplete={onCompleteSet}
              onDeleteSet={onDeleteSet}
              isLoading={isLoading}
            />
          );
        })}
      </div>

      {/* Нижняя панель действий упражнения: Swap и Add Set */}
      <div className="pt-2 flex items-center gap-2 border-t border-slate-800/80">
        <button
          type="button"
          disabled={isLoading}
          onClick={(e) => {
            e.stopPropagation();
            onSwapExercise(exerciseId);
          }}
          className="flex-1 py-2 px-3 rounded-xl bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700/60 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-98 cursor-pointer disabled:opacity-50"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-400" />
          <span>{t('workout.swap')}</span>
        </button>

        <button
          type="button"
          disabled={isLoading}
          onClick={(e) => {
            e.stopPropagation();
            onAddSet(exerciseId);
          }}
          className="flex-1 py-2 px-3 rounded-xl bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700/60 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-98 cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-400" />
          <span>{t('workout.addSet')}</span>
        </button>
      </div>
    </div>
  );

  // Оборачиваем карточку упражнения в свайп влево для удаления с точкой остановки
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
