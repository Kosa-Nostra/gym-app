import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';

interface AutoregBadgeProps {
  deltaRpe: number | null | undefined;
  recommendedWeight: number | null | undefined;
  currentWeight: number | null | undefined;
  e1rm?: number | null;
  deloadWarning?: boolean;
  className?: string;
}

export const AutoregBadge: React.FC<AutoregBadgeProps> = ({
  deltaRpe,
  recommendedWeight,
  currentWeight,
  e1rm,
  deloadWarning = false,
  className,
}) => {
  if (recommendedWeight === null || recommendedWeight === undefined || deltaRpe === null || deltaRpe === undefined) {
    return null;
  }

  const weightDiff = currentWeight !== null && currentWeight !== undefined ? roundToTwo(recommendedWeight - currentWeight) : 0;

  function roundToTwo(num: number) {
    return Math.round(num * 100) / 100;
  }

  const isUp = weightDiff > 0;
  const isDown = weightDiff < 0;
  const isSame = weightDiff === 0;

  return (
    <div
      className={clsx(
        'inline-flex flex-col p-2.5 rounded-xl border text-xs transition animate-in fade-in duration-200',
        isDown && 'bg-rose-500/10 border-rose-500/30 text-rose-300',
        isUp && 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
        isSame && 'bg-slate-800/80 border-slate-700 text-slate-300',
        className
      )}
    >
      <div className="flex items-center gap-1.5 font-bold">
        {isUp && <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0" />}
        {isDown && <ArrowDownRight className="w-4 h-4 text-rose-400 shrink-0" />}
        {isSame && <Minus className="w-4 h-4 text-slate-400 shrink-0" />}

        <span>
          {isUp && `+${weightDiff} кг`}
          {isDown && `${weightDiff} кг`}
          {isSame && 'Без изменений'}
          {' → '}
          <span className="text-white underline">{recommendedWeight} кг</span>
        </span>
      </div>

      <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-2">
        <span>ΔRPE: {deltaRpe > 0 ? `+${deltaRpe}` : deltaRpe}</span>
        {e1rm && <span>• e1RM: {e1rm} кг</span>}
      </div>

      {deloadWarning && (
        <div className="flex items-center gap-1 text-[10px] text-amber-400 font-semibold mt-1">
          <AlertTriangle className="w-3 h-3" />
          <span>Рекомендован Deload</span>
        </div>
      )}
    </div>
  );
};

