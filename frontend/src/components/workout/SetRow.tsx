import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Flame, ChevronDown, ChevronUp } from 'lucide-react';
import clsx from 'clsx';
import type { SessionSet, CompleteSetData } from '../../types';
import { RPESelector } from './RPESelector';
import { SwipeableRow } from '../ui/SwipeableRow';

interface SetRowProps {
  set: SessionSet;
  isActive: boolean;
  onComplete: (setId: string, data: CompleteSetData) => Promise<void>;
  onDeleteSet?: (setId: string) => Promise<void> | void;
  isLoading?: boolean;
}

export const SetRow: React.FC<SetRowProps> = ({
  set,
  isActive,
  onComplete,
  onDeleteSet,
  isLoading = false,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  // Выполненный подход по умолчанию свернут, с возможностью развернуть обратно
  const [isCollapsed, setIsCollapsed] = useState(set.is_completed);

  const [factWeight, setFactWeight] = useState<number>(set.fact_weight ?? set.plan_weight);
  const [factReps, setFactReps] = useState<number>(set.fact_reps ?? set.plan_reps);
  const [factRpe, setFactRpe] = useState<number>(set.fact_rpe ?? set.plan_rpe);
  const [isRpeOpen, setIsRpeOpen] = useState(false);

  // Синхронизация при обновлении данных подхода извне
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
      // 1. Свернутое состояние завершенного подхода
      if (isCollapsed) {
        return (
          <div
            onClick={() => setIsCollapsed(false)}
            className="p-2.5 px-3 rounded-2xl bg-slate-900/60 hover:bg-slate-900/90 border border-slate-800/80 hover:border-slate-700/80 transition flex items-center justify-between text-xs cursor-pointer select-none group shadow-sm"
            title={isEn ? 'Click to edit set data' : 'Нажмите, чтобы отредактировать данные сета'}
          >
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                <Check className="w-3 h-3" />
              </div>
              <span className="font-semibold text-slate-300">
                {isEn ? 'Set' : 'Сет'} #{set.set_order}
              </span>
              {set.set_type === 'work' && (
                <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-400 font-medium bg-amber-400/10 px-1.5 py-0.5 rounded-md">
                  <Flame className="w-2.5 h-2.5" /> Hard
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 text-slate-200 font-medium">
                <span>
                  <strong className="text-white">{set.fact_weight}</strong> {isEn ? 'kg' : 'кг'} ×{' '}
                  <strong className="text-white">{set.fact_reps}</strong>
                </span>
                <span className="text-indigo-400 font-semibold bg-indigo-500/10 px-1.5 py-0.5 rounded text-[11px] border border-indigo-500/20">
                  RPE {set.fact_rpe}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 transition-colors" />
            </div>
          </div>
        );
      }

      // 2. Развернутое состояние завершенного подхода (режим редактирования вместо информации об авторегуляции)
      return (
        <div className="p-3 sm:p-4 rounded-2xl border border-indigo-500/30 bg-slate-900/90 shadow-lg space-y-3">
          {/* Шапка развернутого сета */}
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                <Check className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-200">
                {isEn ? 'Set' : 'Сет'} #{set.set_order}{' '}
                <span className="text-[10px] text-indigo-400 font-normal">
                  ({isEn ? 'Editing' : 'Редактирование'})
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="text-[11px] text-slate-400">
                {isEn ? 'Plan:' : 'План:'}{' '}
                <span className="text-slate-300 font-medium">
                  {set.plan_weight} {isEn ? 'kg' : 'кг'} × {set.plan_reps} @ RPE {set.plan_rpe}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer ml-1"
                title={isEn ? 'Collapse' : 'Свернуть'}
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Инпуты ввода фактических данных */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                {isEn ? 'Weight (kg)' : 'Вес (кг)'}
              </label>
              <input
                type="number"
                step="0.5"
                value={factWeight}
                onChange={(e) => setFactWeight(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-center text-sm font-bold text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                {isEn ? 'Reps' : 'Повторы'}
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={factReps}
                onChange={(e) => setFactReps(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-center text-sm font-bold text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                {isEn ? 'Fact RPE' : 'RPE Факт'}
              </label>
              <button
                type="button"
                onClick={() => setIsRpeOpen(!isRpeOpen)}
                className="w-full px-2.5 py-2 bg-indigo-600/20 border border-indigo-500/40 rounded-xl text-center text-sm font-black text-indigo-400 flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
              >
                <span>{factRpe.toFixed(1)}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Раскрывающийся выбор RPE */}
          {isRpeOpen && (
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl animate-in slide-in-from-top-2 duration-150">
              <RPESelector
                value={factRpe}
                onChange={(val) => {
                  setFactRpe(val);
                  setIsRpeOpen(false);
                }}
              />
            </div>
          )}

          {/* Кнопка сохранить изменения */}
          <button
            type="button"
            disabled={isLoading}
            onClick={handleComplete}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 active:scale-98 transition disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{isEn ? 'Save Changes' : 'Сохранить изменения'}</span>
          </button>
        </div>
      );
    }

    // 3. Незавершённый подход
    return (
      <div
        className={clsx(
          'p-3 sm:p-4 rounded-2xl border transition-all duration-200 space-y-3',
          isActive
            ? 'bg-slate-900 border-indigo-500/50 shadow-lg shadow-indigo-500/5'
            : 'bg-slate-900/60 border-slate-800/80 opacity-90'
        )}
      >
        {/* Верхняя плашка с планом */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div
              className={clsx(
                'w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs',
                isActive ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
              )}
            >
              {set.set_order}
            </div>
            <span className="font-semibold text-slate-200">
              {isEn ? 'Set' : 'Сет'} #{set.set_order}
            </span>
          </div>

          <div className="text-[11px] text-slate-400">
            {isEn ? 'Plan:' : 'План:'}{' '}
            <span className="text-slate-200 font-medium">
              {set.plan_weight} {isEn ? 'kg' : 'кг'} × {set.plan_reps} @ RPE {set.plan_rpe}
            </span>
          </div>
        </div>

        {/* Инпуты ввода фактических данных */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
              {isEn ? 'Weight (kg)' : 'Вес (кг)'}
            </label>
            <input
              type="number"
              step="0.5"
              value={factWeight}
              onChange={(e) => setFactWeight(Number(e.target.value))}
              className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-center text-sm font-bold text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
              {isEn ? 'Reps' : 'Повторы'}
            </label>
            <input
              type="number"
              min="1"
              max="50"
              value={factReps}
              onChange={(e) => setFactReps(Number(e.target.value))}
              className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-center text-sm font-bold text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
              {isEn ? 'Fact RPE' : 'RPE Факт'}
            </label>
            <button
              type="button"
              onClick={() => setIsRpeOpen(!isRpeOpen)}
              className="w-full px-2.5 py-2 bg-indigo-600/20 border border-indigo-500/40 rounded-xl text-center text-sm font-black text-indigo-400 flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
            >
              <span>{factRpe.toFixed(1)}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Раскрывающийся выбор RPE */}
        {isRpeOpen && (
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl animate-in slide-in-from-top-2 duration-150">
            <RPESelector
              value={factRpe}
              onChange={(val) => {
                setFactRpe(val);
                setIsRpeOpen(false);
              }}
            />
          </div>
        )}

        {/* Кнопка завершить сет */}
        <button
          type="button"
          disabled={isLoading}
          onClick={handleComplete}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 active:scale-98 transition disabled:opacity-50 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{isEn ? `Complete Set #${set.set_order}` : `Завершить сет #${set.set_order}`}</span>
        </button>
      </div>
    );
  })();

  // Оборачиваем подход в свайп влево для удаления с точкой остановки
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
