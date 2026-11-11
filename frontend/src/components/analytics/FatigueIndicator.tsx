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
      <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 text-xs text-slate-500 text-center">
        {isEn ? 'Analyzing fatigue index...' : 'Анализ индекса утомления...'}
      </div>
    );
  }

  const needsDeload = fatigue?.needs_deload ?? false;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-2xl flex items-center justify-center ${
              needsDeload
                ? 'bg-amber-500/15 text-amber-400'
                : 'bg-emerald-500/15 text-emerald-400'
            }`}
          >
            {needsDeload ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <ShieldCheck className="w-5 h-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-white leading-tight">
              {isEn ? 'Fatigue Status & Deload' : 'Статус утомления & Deload'}
            </h3>
            <p className="text-xs text-slate-400">
              {isEn ? 'Monitoring cumulative CNS & muscular fatigue' : 'Мониторинг кумулятивного стресса ЦНС и мышц'}
            </p>
          </div>
        </div>

        {needsDeload ? (
          <Badge variant="warning">{isEn ? 'Deload Required' : 'Требуется Deload'}</Badge>
        ) : (
          <Badge variant="success">{isEn ? 'Recovery Normal' : 'Восстановление в норме'}</Badge>
        )}
      </div>

      {/* Метрики */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold uppercase">
            <Activity className="w-3.5 h-3.5 text-indigo-400" />
            <span>{isEn ? 'Average ΔRPE' : 'Среднее ΔRPE'}</span>
          </div>
          <div className="text-sm font-black text-white">
            {fatigue?.avg_delta_rpe !== null && fatigue?.avg_delta_rpe !== undefined
              ? (fatigue.avg_delta_rpe > 0 ? `+${fatigue.avg_delta_rpe}` : `${fatigue.avg_delta_rpe}`)
              : '0.0'}
          </div>
          <p className="text-[10px] text-slate-500">{isEn ? 'Deload threshold: ≥ +0.75' : 'Порог делода: ≥ +0.75'}</p>
        </div>

        <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold uppercase">
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isEn ? 'e1RM Drop' : 'Падение e1RM'}</span>
          </div>
          <div className="text-sm font-black text-white">
            {fatigue?.e1rm_drop_pct !== null && fatigue?.e1rm_drop_pct !== undefined
              ? `${fatigue.e1rm_drop_pct}%`
              : '0.0%'}
          </div>
          <p className="text-[10px] text-slate-500">{isEn ? 'Deload threshold: ≥ 4.5%' : 'Порог делода: ≥ 4.5%'}</p>
        </div>
      </div>

      {/* Рекомендации и сработавшие триггеры */}
      <div
        className={`p-3.5 rounded-2xl border text-xs leading-relaxed ${
          needsDeload
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
            : 'bg-slate-950/40 border-slate-800/80 text-slate-300'
        }`}
      >
        <div className="font-bold text-white mb-1">{isEn ? 'Algorithm Recommendation:' : 'Рекомендация алгоритма:'}</div>
        <p>{fatigue?.recommendation || (isEn ? 'Continue training according to current periodization.' : 'Продолжайте тренироваться по текущей периодизации.')}</p>

        {fatigue?.triggers && fatigue.triggers.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-amber-500/20 space-y-1">
            <span className="font-semibold text-amber-300">{isEn ? 'Triggered Deload Flags:' : 'Сработавшие триггеры:'}</span>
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

