import React from 'react';
import clsx from 'clsx';

interface RPESelectorProps {
  value: number;
  onChange: (val: number) => void;
  disabled?: boolean;
}

const RPE_OPTIONS = [
  { rpe: 6.5, rir: '3-4 в запасе', desc: 'Умеренно легко' },
  { rpe: 7.0, rir: '3 в запасе', desc: 'Уверенная скорость' },
  { rpe: 7.5, rir: '2-3 в запасе', desc: 'Хороший запас' },
  { rpe: 8.0, rir: '2 в запасе', desc: 'Стандартный рабочий' },
  { rpe: 8.5, rir: '1-2 в запасе', desc: 'Ощутимое усилие' },
  { rpe: 9.0, rir: '1 в запасе', desc: 'Тяжёлый подход' },
  { rpe: 9.5, rir: '0-1 в запасе', desc: 'Почти отказ' },
  { rpe: 10.0, rir: '0 в запасе (отказ)', desc: 'Полный мышечный отказ' },
];

export const RPESelector: React.FC<RPESelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold uppercase tracking-wider">Шкала RPE</span>
        <span className="text-indigo-400 font-bold">
          {RPE_OPTIONS.find((o) => o.rpe === value)?.rir || 'Выберите RPE'}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {RPE_OPTIONS.map((option) => {
          const isSelected = value === option.rpe;
          return (
            <button
              key={option.rpe}
              type="button"
              disabled={disabled}
              onClick={() => onChange(option.rpe)}
              className={clsx(
                'flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-150 active:scale-95 cursor-pointer',
                isSelected
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
              )}
            >
              <span className="text-sm font-black tracking-tight">{option.rpe.toFixed(1)}</span>
              <span className={clsx('text-[9px] font-medium leading-none mt-0.5', isSelected ? 'text-indigo-100' : 'text-slate-500')}>
                RIR {10 - option.rpe}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

