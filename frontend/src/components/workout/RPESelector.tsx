import React from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

interface RPESelectorProps {
  value: number;
  onChange: (val: number) => void;
  disabled?: boolean;
}

export const RPESelector: React.FC<RPESelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  const RPE_OPTIONS = [
    { rpe: 6.5, rir: isEn ? '3-4 in reserve' : '3-4 в запасе' },
    { rpe: 7.0, rir: isEn ? '3 in reserve' : '3 в запасе' },
    { rpe: 7.5, rir: isEn ? '2-3 in reserve' : '2-3 в запасе' },
    { rpe: 8.0, rir: isEn ? '2 in reserve' : '2 в запасе' },
    { rpe: 8.5, rir: isEn ? '1-2 in reserve' : '1-2 в запасе' },
    { rpe: 9.0, rir: isEn ? '1 in reserve' : '1 в запасе' },
    { rpe: 9.5, rir: isEn ? '0-1 in reserve' : '0-1 в запасе' },
    { rpe: 10.0, rir: isEn ? '0 in reserve (failure)' : '0 в запасе (отказ)' },
  ];

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span className="font-semibold uppercase tracking-wider text-[10px]">
          {isEn ? 'RPE Scale' : 'Шкала RPE'}
        </span>
        <span className="text-[#D4FF33] font-bold">
          {RPE_OPTIONS.find((o) => o.rpe === value)?.rir || (isEn ? 'Select RPE' : 'Выберите RPE')}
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
                  ? 'bg-[#D4FF33] border-[#D4FF33] text-[#090A0C] shadow-[0_4px_16px_-4px_rgba(212,255,51,0.45)]'
                  : 'bg-[#14161B] border-white/[0.07] text-zinc-200 hover:bg-[#1C1F26] hover:border-white/[0.15]'
              )}
            >
              <span className="text-sm font-extrabold tracking-tight tabular-nums">
                {option.rpe.toFixed(1)}
              </span>
              <span
                className={clsx(
                  'text-[9px] font-semibold leading-none mt-0.5 tabular-nums',
                  isSelected ? 'text-[#090A0C]/75' : 'text-zinc-500'
                )}
              >
                RIR {10 - option.rpe}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
