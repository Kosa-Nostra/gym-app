import React from 'react';
import { useTranslation } from 'react-i18next';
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
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  if (recommendedWeight === null || recommendedWeight === undefined || deltaRpe === null || deltaRpe === undefined) {
    return null;
  }

  function roundToTwo(num: number) {
    return Math.round(num * 100) / 100;
  }

  const weightDiff =
    currentWeight !== null && currentWeight !== undefined
      ? roundToTwo(recommendedWeight - currentWeight)
      : 0;

  const isUp = weightDiff > 0;
  const isDown = weightDiff < 0;
  const isSame = weightDiff === 0;

  return (
    <div
      className={clsx(
        'inline-flex flex-col p-2.5 rounded-2xl border text-xs transition animate-in fade-in duration-200',
        isDown && 'bg-rose-500/10 border-rose-500/30 text-rose-300',
        isUp && 'bg-[#D4FF33]/10 border-[#D4FF33]/30 text-[#D4FF33]',
        isSame && 'bg-[#1C1F26] border-white/[0.08] text-zinc-300',
        className
      )}
    >
      <div className="flex items-center gap-1.5 font-bold">
        {isUp && <ArrowUpRight className="w-4 h-4 text-[#D4FF33] shrink-0" />}
        {isDown && <ArrowDownRight className="w-4 h-4 text-rose-400 shrink-0" />}
        {isSame && <Minus className="w-4 h-4 text-zinc-400 shrink-0" />}

        <span className="tabular-nums">
          {isUp && `+${weightDiff} ${isEn ? 'kg' : 'кг'}`}
          {isDown && `${weightDiff} ${isEn ? 'kg' : 'кг'}`}
          {isSame && (isEn ? 'No change' : 'Без изменений')}
          {' → '}
          <span className="text-white underline">{recommendedWeight} {isEn ? 'kg' : 'кг'}</span>
        </span>
      </div>

      <div className="text-[10px] text-zinc-400 mt-1 flex items-center gap-2 tabular-nums">
        <span>ΔRPE: {deltaRpe > 0 ? `+${deltaRpe}` : deltaRpe}</span>
        {e1rm && <span>· e1RM: {e1rm} {isEn ? 'kg' : 'кг'}</span>}
      </div>

      {deloadWarning && (
        <div className="flex items-center gap-1 text-[10px] text-amber-400 font-semibold mt-1">
          <AlertTriangle className="w-3 h-3" />
          <span>{isEn ? 'Deload Recommended' : 'Рекомендован Deload'}</span>
        </div>
      )}
    </div>
  );
};
