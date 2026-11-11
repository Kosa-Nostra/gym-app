import React from 'react';
import { useTranslation } from 'react-i18next';
import { Timer, X, Plus, RotateCcw } from 'lucide-react';
import { useRestTimer } from '../../hooks/useRestTimer';

export const FloatingTimer: React.FC = () => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { seconds, isRunning, formattedTime, progressPct, stopTimer, startTimer } = useRestTimer();

  if (!isRunning && seconds <= 0) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 max-w-sm mx-auto z-40 animate-in slide-in-from-bottom duration-300">
      <div className="bg-slate-900/95 backdrop-blur-md border border-indigo-500/40 rounded-2xl p-3 shadow-2xl shadow-indigo-500/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 flex items-center justify-center">
            {/* Circular progress SVG */}
            <svg className="w-10 h-10 transform -rotate-90">
              <circle
                cx="20"
                cy="20"
                r="16"
                stroke="currentColor"
                strokeWidth="3"
                className="text-slate-800"
                fill="transparent"
              />
              <circle
                cx="20"
                cy="20"
                r="16"
                stroke="currentColor"
                strokeWidth="3"
                strokeDasharray={100}
                strokeDashoffset={100 - progressPct}
                strokeLinecap="round"
                className="text-indigo-500 transition-all duration-300"
                fill="transparent"
              />
            </svg>
            <Timer className="w-4 h-4 text-indigo-400 absolute" />
          </div>

          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
              {isEn ? 'Rest between sets' : 'Отдых между сетами'}
            </div>
            <div className="text-xl font-black text-white tabular-nums tracking-tight">
              {formattedTime}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => startTimer(seconds + 30)}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 active:scale-95 transition text-xs font-semibold flex items-center gap-0.5"
            title="+30s"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isEn ? '30s' : '30с'}</span>
          </button>

          <button
            onClick={() => startTimer(180)}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 active:scale-95 transition"
            title={isEn ? 'Reset to 3 min' : 'Сброс на 3 мин'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={stopTimer}
            className="p-2 rounded-xl bg-slate-800/80 text-slate-400 hover:text-rose-400 hover:bg-slate-800 active:scale-95 transition"
            title={isEn ? 'Close' : 'Закрыть'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
