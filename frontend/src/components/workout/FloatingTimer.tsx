import React from 'react';
import { useTranslation } from 'react-i18next';
import { Timer, X, Plus, RotateCcw } from 'lucide-react';
import { useRestTimer } from '../../hooks/useRestTimer';

export const FloatingTimer: React.FC = () => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { seconds, isRunning, formattedTime, progressPct, stopTimer, startTimer } = useRestTimer();

  if (!isRunning && seconds <= 0) return null;

  const remainingPct = Math.max(0, Math.min(100, 100 - progressPct));

  return (
    <div className="fixed bottom-[86px] left-3 right-3 max-w-md mx-auto z-40 animate-in slide-in-from-bottom duration-250">
      <div className="bg-[#14161B]/90 backdrop-blur-2xl border border-white/[0.12] rounded-2xl px-3.5 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.85)] flex items-center gap-3">
        {/* Таймер слева (как на референсе Train set by set) */}
        <div className="flex items-center gap-2 shrink-0">
          <Timer className="w-4 h-4 text-[#D4FF33]" />
          <span className="text-base font-extrabold text-white tabular-nums font-mono tracking-tight">
            {formattedTime}
          </span>
        </div>

        {/* Линия прогресса по центру */}
        <div className="flex-1 h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#D4FF33] rounded-full transition-all duration-300"
            style={{ width: `${remainingPct}%` }}
          />
        </div>

        {/* Быстрые кнопки управления */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => startTimer(seconds + 30)}
            className="h-7 px-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 hover:text-white active:scale-95 transition text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
            title="+30s"
          >
            <Plus className="w-3 h-3 text-[#D4FF33]" />
            <span>{isEn ? '30s' : '30с'}</span>
          </button>

          <button
            type="button"
            onClick={() => startTimer(180)}
            className="w-7 h-7 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white flex items-center justify-center active:scale-95 transition cursor-pointer"
            title={isEn ? 'Reset to 3 min' : 'Сброс на 3 мин'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={stopTimer}
            className="w-7 h-7 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 flex items-center justify-center active:scale-95 transition cursor-pointer"
            title={isEn ? 'Close' : 'Закрыть'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
