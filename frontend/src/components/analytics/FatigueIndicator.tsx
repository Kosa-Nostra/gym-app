import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, AlertTriangle, Activity, BatteryCharging } from 'lucide-react';
import { useFatigueStatus } from '../../hooks/useQueries';
import { Badge } from '../ui/Badge';

export const FatigueIndicator: React.FC = () => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { data: fatigue, isLoading } = useFatigueStatus();

  if (isLoading) {
    return (
      <div className="p-4 rounded-3xl bg-[#14161B] border border-white/[0.07] text-xs text-zinc-500 text-center">
        {isEn ? 'Analyzing fatigue index...' : 'Анализ индекса утомления...'}
      </div>
    );
  }

  const needsDeload = fatigue?.needs_deload ?? false;

  return (
    <div className="bg-[#14161B] border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-4 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              needsDeload
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'bg-[#D4FF33]/12 text-[#D4FF33] border border-[#D4FF33]/30'
            }`}
          >
            {needsDeload ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <ShieldCheck className="w-5 h-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white tracking-tight leading-tight">
              {isEn ? 'Body Signal & Fatigue' : 'Сигнал тела & Утомление'}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isEn ? 'Monitoring cumulative CNS & muscular fatigue' : 'Мониторинг кумулятивного стресса ЦНС и мышц'}
            </p>
          </div>
        </div>

        {needsDeload ? (
          <Badge variant="warning">{isEn ? 'Deload Required' : 'Требуется Deload'}</Badge>
        ) : (
          <Badge variant="primary">{isEn ? 'Recovery Normal' : 'В норме'}</Badge>
        )}
      </div>

      {/* Метрики */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-3 rounded-2xl bg-[#0D0E12] border border-white/[0.06] space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5 text-[#D4FF33]" />
            <span>{isEn ? 'Average ΔRPE' : 'Среднее ΔRPE'}</span>
          </div>
          <div className="text-lg font-extrabold text-white tabular-nums">
            {fatigue?.avg_delta_rpe !== null && fatigue?.avg_delta_rpe !== undefined
              ? fatigue.avg_delta_rpe > 0
                ? `+${fatigue.avg_delta_rpe}`
                : `${fatigue.avg_delta_rpe}`
              : '0.0'}
          </div>
          <p className="text-[10px] text-zinc-500">{isEn ? 'Threshold: ≥ +0.75' : 'Порог: ≥ +0.75'}</p>
        </div>

        <div className="p-3 rounded-2xl bg-[#0D0E12] border border-white/[0.06] space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isEn ? 'e1RM Drop' : 'Падение e1RM'}</span>
          </div>
          <div className="text-lg font-extrabold text-white tabular-nums">
            {fatigue?.e1rm_drop_pct !== null && fatigue?.e1rm_drop_pct !== undefined
              ? `${fatigue.e1rm_drop_pct}%`
              : '0.0%'}
          </div>
          <p className="text-[10px] text-zinc-500">{isEn ? 'Threshold: ≥ 4.5%' : 'Порог: ≥ 4.5%'}</p>
        </div>
      </div>

      {/* Рекомендации */}
      <div
        className={`p-3.5 rounded-2xl border text-xs leading-relaxed ${
          needsDeload
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
            : 'bg-[#0D0E12] border-white/[0.06] text-zinc-300'
        }`}
      >
        <div className="font-bold text-white mb-1">
          {isEn ? 'Algorithm Signal:' : 'Сигнал алгоритма:'}
        </div>
        <p>
          {fatigue?.recommendation ||
            (isEn
              ? 'Continue training according to current periodization.'
              : 'Продолжайте тренироваться по текущей периодизации.')}
        </p>

        {fatigue?.triggers && fatigue.triggers.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-amber-500/20 space-y-1">
            <span className="font-semibold text-amber-300">
              {isEn ? 'Triggered Deload Flags:' : 'Сработавшие триггеры:'}
            </span>
            <ul className="list-disc list-inside text-[11px] space-y-0.5 text-amber-200/90">
              {fatigue.triggers.map((trigger, idx) => (
                <li key={idx}>{trigger}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
