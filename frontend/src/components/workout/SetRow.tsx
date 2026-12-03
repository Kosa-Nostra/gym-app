import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Flame, ChevronDown, ChevronUp } from 'lucide-react';
import clsx from 'clsx';
import type { SessionSet, CompleteSetData } from '../../types';
import { RPESelector } from './RPESelector';
import { SwipeableRow } from '../ui/SwipeableRow';

interface SetRowProps {
  set: SessionSet;
  setNumberInExercise?: number;
  isActive: boolean;
  onComplete: (setId: string, data: CompleteSetData) => Promise<void>;
  onDeleteSet?: (setId: string) => Promise<void> | void;
  isLoading?: boolean;
}

export const SetRow: React.FC<SetRowProps> = ({
  set,
  setNumberInExercise,
  isActive,
  onComplete,
  onDeleteSet,
  isLoading = false,
}) => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  // Выполненный подход по умолчанию свернут, с возможностью развернуть обратно для редактирования
  const [isCollapsed, setIsCollapsed] = useState(set.is_completed);

  const [factWeight, setFactWeight] = useState<number>(set.fact_weight ?? set.plan_weight);
  const [factReps, setFactReps] = useState<number>(set.fact_reps ?? set.plan_reps);
  const [factRpe, setFactRpe] = useState<number>(set.fact_rpe ?? set.plan_rpe);
  const [isRpeOpen, setIsRpeOpen] = useState(false);

  const displayNum = setNumberInExercise ?? set.set_order;
  const paddedNum = String(displayNum).padStart(2, '0');

  useEffect(() => {
    setFactWeight(set.fact_weight ?? set.plan_weight);
    setFactReps(set.fact_reps ?? set.plan_reps);
    setFactRpe(set.fact_rpe ?? set.plan_rpe);
  }, [set.fact_weight, set.fact_reps, set.fact_rpe, set.plan_weight, set.plan_reps, set.plan_rpe]);

  const handleComplete = async () => {
    await onComplete(set.id, {
      fact_weight: Number(factWeight),
      fact_reps: Number(factReps),
      fact_rpe: Number(factRpe),
      set_type: set.set_type,
    });
    setIsRpeOpen(false);
    setIsCollapsed(true);
  };

  const content = (() => {
    if (set.is_completed) {
      // 1. Свернутое состояние завершенного подхода (в стиле Train set by set)
      if (isCollapsed) {
        return (
          <div
            onClick={() => setIsCollapsed(false)}
            className="relative overflow-hidden p-3 px-3.5 rounded-2xl bg-[#14161B] hover:bg-[#191C22] border border-white/[0.06] hover:border-white/[0.14] transition flex items-center justify-between text-xs cursor-pointer select-none group"
            title={isEn ? 'Click to edit set data' : 'Нажмите, чтобы отредактировать данные сета'}
          >
            {/* Крупный водяной номер подхода справа (как 01, 02, 03 на референсе) */}
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-4xl font-black text-white/[0.04] font-mono tracking-tighter select-none">
              {paddedNum}
            </span>

            <div className="relative z-10 flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-[#D4FF33] text-[#090A0C] flex items-center justify-center font-bold shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.8]" />
              </div>

              <div className="flex items-center gap-2 text-sm tabular-nums">
                <span>
                  <strong className="text-white font-bold">{set.fact_weight}</strong>{' '}
                  <span className="text-zinc-500 text-xs">{isEn ? 'kg' : 'кг'}</span>
                </span>
                <span className="text-zinc-600 text-xs">×</span>
                <span>
                  <strong className="text-white font-bold">{set.fact_reps}</strong>{' '}
                  <span className="text-zinc-500 text-xs">{isEn ? 'reps' : 'повт'}</span>
                </span>
              </div>
            </div>

            <div className="relative z-10 flex items-center gap-2">
              {set.set_type === 'work' && (
                <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-400 font-semibold bg-amber-400/10 px-1.5 py-0.5 rounded-full">
                  <Flame className="w-2.5 h-2.5" />
                </span>
              )}
              <span className="text-[11px] font-bold text-zinc-300 bg-white/[0.06] border border-white/[0.08] px-2 py-0.5 rounded-full tabular-nums">
                RPE {set.fact_rpe}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-200 transition-colors" />
            </div>
          </div>
        );
      }

      // 2. Развернутое состояние завершенного подхода (режим редактирования)
      return (
        <div className="relative overflow-hidden p-3.5 sm:p-4 rounded-2xl border border-[#D4FF33]/40 bg-[#171920] shadow-lg space-y-3">
          <span className="pointer-events-none absolute right-3 top-2 text-4xl font-black text-white/[0.04] font-mono tracking-tighter select-none">
            {paddedNum}
          </span>

          <div className="relative z-10 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-[#D4FF33] text-[#090A0C] flex items-center justify-center font-bold">
                <Check className="w-3.5 h-3.5 stroke-[2.8]" />
              </div>
              <span className="font-bold text-white">
                {isEn ? 'Set' : 'Подход'} #{displayNum}{' '}
                <span className="text-[10px] text-[#D4FF33] font-semibold ml-1">
                  ({isEn ? 'Editing' : 'Редактирование'})
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="text-[11px] text-zinc-400 tabular-nums">
                {set.plan_weight} {isEn ? 'kg' : 'кг'} × {set.plan_reps} @ {set.plan_rpe}
              </div>
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white flex items-center justify-center transition cursor-pointer"
                title={isEn ? 'Collapse' : 'Свернуть'}
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
                {isEn ? 'Weight (kg)' : 'Вес (кг)'}
              </label>
              <input
                type="number"
                step="0.5"
                value={factWeight}
                onChange={(e) => setFactWeight(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-[#0D0E12] border border-white/[0.09] rounded-xl text-center text-sm font-bold text-white tabular-nums focus:outline-none focus:border-[#D4FF33]"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
                {isEn ? 'Reps' : 'Повторы'}
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={factReps}
                onChange={(e) => setFactReps(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-[#0D0E12] border border-white/[0.09] rounded-xl text-center text-sm font-bold text-white tabular-nums focus:outline-none focus:border-[#D4FF33]"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
                {isEn ? 'Fact RPE' : 'RPE Факт'}
              </label>
              <button
                type="button"
                onClick={() => setIsRpeOpen(!isRpeOpen)}
                className="w-full px-2.5 py-2 bg-[#D4FF33]/12 border border-[#D4FF33]/35 rounded-xl text-center text-sm font-extrabold text-[#D4FF33] tabular-nums flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
              >
                <span>{factRpe.toFixed(1)}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>
          </div>

          {isRpeOpen && (
            <div className="relative z-10 p-3 bg-[#0D0E12] border border-white/[0.08] rounded-2xl animate-in slide-in-from-top-2 duration-150">
              <RPESelector
                value={factRpe}
                onChange={(val) => {
                  setFactRpe(val);
                  setIsRpeOpen(false);
                }}
              />
            </div>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={handleComplete}
            className="relative z-10 w-full py-2.5 px-4 rounded-2xl bg-[#D4FF33] hover:bg-[#E2FF66] text-[#090A0C] text-xs font-extrabold flex items-center justify-center gap-2 shadow-[0_6px_20px_-6px_rgba(212,255,51,0.4)] active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.6]" />
            <span>{isEn ? 'Save Changes' : 'Сохранить изменения'}</span>
          </button>
        </div>
      );
    }

    // 3. Незавершённый подход (активный выделяется яркой границей и лаймовой кнопкой)
    return (
      <div
        className={clsx(
          'relative overflow-hidden p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 space-y-3',
          isActive
            ? 'bg-[#171920] border-[#D4FF33]/55 shadow-[0_8px_28px_-14px_rgba(212,255,51,0.3)]'
            : 'bg-[#14161B] border-white/[0.07]'
        )}
      >
        {/* Водяной номер подхода на фоне */}
        <span className="pointer-events-none absolute right-3 top-2 text-4xl font-black text-white/[0.04] font-mono tracking-tighter select-none">
          {paddedNum}
        </span>

        {/* Верхняя плашка с планом */}
        <div className="relative z-10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <div
              className={clsx(
                'w-6 h-6 rounded-full border flex items-center justify-center font-bold text-[11px] tabular-nums',
                isActive
                  ? 'border-[#D4FF33] text-[#D4FF33] bg-[#D4FF33]/10'
                  : 'border-white/20 text-zinc-400 bg-transparent'
              )}
            >
              {displayNum}
            </div>
            <span className="font-bold text-white">
              {isEn ? 'Set' : 'Подход'} #{displayNum}
            </span>
          </div>

          <div className="text-[11px] text-zinc-400 tabular-nums">
            {isEn ? 'Plan:' : 'План:'}{' '}
            <span className="text-zinc-200 font-semibold">
              {set.plan_weight} {isEn ? 'kg' : 'кг'} × {set.plan_reps} @ {set.plan_rpe}
            </span>
          </div>
        </div>

        {/* Капсулы ввода веса, повторений и RPE */}
        <div className="relative z-10 grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
              {isEn ? 'Weight (kg)' : 'Вес (кг)'}
            </label>
            <input
              type="number"
              step="0.5"
              value={factWeight}
              onChange={(e) => setFactWeight(Number(e.target.value))}
              className="w-full px-2.5 py-2 bg-[#0D0E12] border border-white/[0.09] rounded-xl text-center text-sm font-bold text-white tabular-nums focus:outline-none focus:border-[#D4FF33]"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
              {isEn ? 'Reps' : 'Повторы'}
            </label>
            <input
              type="number"
              min="1"
              max="50"
              value={factReps}
              onChange={(e) => setFactReps(Number(e.target.value))}
              className="w-full px-2.5 py-2 bg-[#0D0E12] border border-white/[0.09] rounded-xl text-center text-sm font-bold text-white tabular-nums focus:outline-none focus:border-[#D4FF33]"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-zinc-400 mb-1">
              {isEn ? 'Fact RPE' : 'RPE Факт'}
            </label>
            <button
              type="button"
              onClick={() => setIsRpeOpen(!isRpeOpen)}
              className="w-full px-2.5 py-2 bg-[#D4FF33]/12 border border-[#D4FF33]/35 rounded-xl text-center text-sm font-extrabold text-[#D4FF33] tabular-nums flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
            >
              <span>{factRpe.toFixed(1)}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        </div>

        {isRpeOpen && (
          <div className="relative z-10 p-3 bg-[#0D0E12] border border-white/[0.08] rounded-2xl animate-in slide-in-from-top-2 duration-150">
            <RPESelector
              value={factRpe}
              onChange={(val) => {
                setFactRpe(val);
                setIsRpeOpen(false);
              }}
            />
          </div>
        )}

        <button
          type="button"
          disabled={isLoading}
          onClick={handleComplete}
          className={clsx(
            'relative z-10 w-full py-2.5 px-4 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-50 cursor-pointer',
            isActive
              ? 'bg-[#D4FF33] hover:bg-[#E2FF66] text-[#090A0C] shadow-[0_6px_20px_-6px_rgba(212,255,51,0.45)]'
              : 'bg-[#1C1F26] hover:bg-[#252932] text-zinc-100 border border-white/[0.08]'
          )}
        >
          <Check className="w-4 h-4 stroke-[2.5]" />
          <span>{isEn ? `Complete Set #${displayNum}` : `Завершить сет #${displayNum}`}</span>
        </button>
      </div>
    );
  })();

  if (onDeleteSet) {
    return (
      <SwipeableRow
        onDelete={() => onDeleteSet(set.id)}
        revealWidth={76}
        roundedClass="rounded-2xl"
        disabled={isLoading}
      >
        {content}
      </SwipeableRow>
    );
  }

  return content;
};
