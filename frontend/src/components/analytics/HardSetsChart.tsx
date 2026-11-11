import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { useHardSetsWeekly } from '../../hooks/useQueries';
import type { TargetMuscleGroup } from '../../types';
import { getMuscleLabel } from '../../utils/exerciseEquipment';

export const HardSetsChart: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { data: weeklyData, isLoading } = useHardSetsWeekly();

  const allMuscles: TargetMuscleGroup[] = [
    'chest',
    'back',
    'quads',
    'hamstrings',
    'glutes',
    'shoulders',
    'arms',
    'core',
  ];

  const dataMap = new Map(
    (weeklyData?.muscle_groups || []).map((m) => [m.muscle_group, m.hard_sets])
  );

  const chartData = allMuscles.map((mg) => {
    const count = dataMap.get(mg) || 0;
    return {
      muscle: getMuscleLabel(mg, i18n.language),
      hard_sets: count,
    };
  });

  const getBarColor = (count: number) => {
    if (count > 20) return '#f43f5e'; // красный (>20 риск)
    if (count >= 10) return '#10b981'; // зеленый (10-20 оптимум)
    return '#64748b'; // серый (<10 недостаточный)
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-white">{t('analytics.weeklyHardSetsTitle')}</h3>
          <p className="text-xs text-slate-400">
            {t('analytics.weeklyHardSetsSubtitle')}
          </p>
        </div>

        {/* Легенда цветовых зон */}
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-500" />
            <span>&lt; 10 {isEn ? 'Maintenance' : 'Поддержка'}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
            <span>10–20 {isEn ? 'Optimal' : 'Оптимум'}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
            <span>&gt; 20 {isEn ? 'Excess' : 'Избыток'}</span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center text-xs text-slate-500">
          {isEn ? 'Loading weekly volume...' : 'Загрузка недельного объёма...'}
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" stroke="#64748b" fontSize={11} domain={[0, 26]} tickLine={false} />
              <YAxis
                type="category"
                dataKey="muscle"
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                width={85}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
                formatter={(val: any) => [`${val} ${isEn ? 'sets' : 'подходов'}`, 'Hard Sets']}
              />
              <ReferenceLine x={10} stroke="#10b981" strokeDasharray="3 3" strokeOpacity={0.6} />
              <ReferenceLine x={20} stroke="#f43f5e" strokeDasharray="3 3" strokeOpacity={0.6} />
              <Bar dataKey="hard_sets" radius={[0, 8, 8, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getBarColor(entry.hard_sets)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {weeklyData && (
        <div className="text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 flex justify-between">
          <span>{isEn ? 'Total for current week:' : 'Суммарно за текущую неделю:'}</span>
          <strong className="text-white font-bold">{weeklyData.total_hard_sets} hard sets</strong>
        </div>
      )}
    </div>
  );
};

