import React from 'react';
import { Dumbbell } from 'lucide-react';
import type { SessionSet, CompleteSetData } from '../../types';
import { Badge } from '../ui/Badge';
import { SetRow } from './SetRow';

interface ExerciseCardProps {
  exerciseName: string;
  sets: SessionSet[];
  onCompleteSet: (setId: string, data: CompleteSetData) => Promise<void>;
  isLoading?: boolean;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exerciseName,
  sets,
  onCompleteSet,
  isLoading = false,
}) => {
  const completedCount = sets.filter((s) => s.is_completed).length;
  const isAllCompleted = completedCount === sets.length;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-indigo-400">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white leading-tight">{exerciseName}</h3>
            <p className="text-[11px] text-slate-400">
              Выполнено {completedCount} из {sets.length} подходов
            </p>
          </div>
        </div>

        {isAllCompleted ? (
          <Badge variant="success" size="sm">
            Завершено
          </Badge>
        ) : (
          <Badge variant="primary" size="sm">
            В процессе
          </Badge>
        )}
      </div>

      <div className="space-y-2.5">
        {sets.map((set, index) => {
          // Активным считается первый незавершённый подход
          const firstIncomplete = sets.find((s) => !s.is_completed);
          const isActive = firstIncomplete?.id === set.id;

          return (
            <SetRow
              key={set.id}
              set={set}
              isActive={isActive}
              onComplete={onCompleteSet}
              isLoading={isLoading}
            />
          );
        })}
      </div>
    </div>
  );
};

