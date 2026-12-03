import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Dumbbell, ChevronDown } from 'lucide-react';
import { useE1RMTrend, useExercises, useSessionsHistory } from '../../hooks/useQueries';
import { ExercisePickerModal } from '../workout/ExercisePickerModal';
import {
  getExerciseEquipment,
  getEquipmentLabel,
  getMuscleLabel,
} from '../../utils/exerciseEquipment';

export const E1RMChart: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { data: exercises } = useExercises();
  const { data: history } = useSessionsHistory(0, 20);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [period, setPeriod] = useState<string>('90d');

  const lastPerformedExerciseId = React.useMemo(() => {
    if (!history || !Array.isArray(history)) return null;
    for (const session of history) {
      if (!session.sets || session.sets.length === 0) continue;
      const completedSets = [...session.sets].reverse().filter((s) => s.is_completed);
      if (completedSets.length > 0 && completedSets[0].exercise_id) {
        return completedSets[0].exercise_id;
      }
      const lastSet = session.sets[session.sets.length - 1];
      if (lastSet?.exercise_id) {
        return lastSet.exercise_id;
      }
    }
    return null;
  }, [history]);

  const currentExId = selectedExerciseId || lastPerformedExerciseId || exercises?.[0]?.id;
  const currentExercise = exercises?.find((e) => e.id === currentExId) || exercises?.[0];
  const isDefaultLast = !selectedExerciseId && Boolean(lastPerformedExerciseId);

  const { data: trendData, isLoading } = useE1RMTrend(currentExId, period);

  const chartPoints = (trendData?.data_points || []).map((pt) => ({
    date: new Date(pt.date).toLocaleDateString(isEn ? 'en-US' : 'ru-RU', { month: 'short', day: 'numeric' }),
    e1rm: pt.e1rm,
    weight: pt.weight_kg,
    reps: pt.reps,
    rpe: pt.rpe,
  }));

  return (
    <div className="bg-[#14161B] border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-4 shadow-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-white tracking-tight">{t('analytics.e1rmTitle')}</h3>
          <p className="text-xs text-zinc-400 mt-0.5">{t('analytics.e1rmSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="px-3 py-2 bg-[#0D0E12] border border-white/[0.09] hover:border-[#D4FF33]/50 rounded-2xl text-xs text-zinc-200 flex items-center gap-2 group transition cursor-pointer max-w-[280px]"
            title={t('analytics.selectExercise')}
          >
            <Dumbbell className="w-3.5 h-3.5 text-[#D4FF33] shrink-0" />
            <div className="truncate text-left flex-1 min-w-0">
              <div className="font-semibold text-white group-hover:text-[#D4FF33] truncate flex items-center gap-1.5">
                <span className="truncate">{currentExercise?.name || t('analytics.selectExercise')}</span>
                {isDefaultLast && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#D4FF33]/15 text-[#D4FF33] font-bold shrink-0">
                    {t('analytics.latestBadge')}
                  </span>
                )}
              </div>
              {currentExercise && (
                <div className="text-[10px] text-zinc-500 truncate flex items-center gap-1">
                  <span>
                    {getEquipmentLabel(
                      getExerciseEquipment(currentExercise.name, currentExercise.description),
                      i18n.language
                    )}
                  </span>
                  <span>•</span>
                  <span>{getMuscleLabel(currentExercise.primary_muscle, i18n.language)}</span>
                </div>
              )}
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0 group-hover:text-zinc-200 transition-colors ml-1" />
          </button>

          {/* Период */}
          <div className="flex bg-[#0D0E12] border border-white/[0.08] rounded-full p-0.5 text-xs">
            {['30d', '90d', '180d'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-full font-bold transition cursor-pointer ${
                  period === p ? 'bg-[#D4FF33] text-[#090A0C]' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center text-xs text-zinc-500">
          {isEn ? 'Loading trend...' : 'Загрузка тренда...'}
        </div>
      ) : chartPoints.length > 0 ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartPoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="limeE1RMGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D4FF33" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#D4FF33" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="date" stroke="#71717a" fontSize={11} tickLine={false} />
              <YAxis stroke="#71717a" fontSize={11} domain={['auto', 'auto']} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#14161B',
                  borderColor: 'rgba(255,255,255,0.12)',
                  borderRadius: '16px',
                  fontSize: '12px',
                  color: '#f4f4f5',
                }}
                formatter={(val: any) => [`${val} ${isEn ? 'kg' : 'кг'}`, 'e1RM']}
                labelFormatter={(label) => `${isEn ? 'Date' : 'Дата'}: ${label}`}
              />
              <Area
                type="monotone"
                dataKey="e1rm"
                stroke="#D4FF33"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#limeE1RMGrad)"
                dot={{ fill: '#D4FF33', r: 4, strokeWidth: 0 }}
                activeDot={{ r: 6, fill: '#E2FF66', stroke: '#090A0C', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-64 flex flex-col items-center justify-center text-center p-4 rounded-2xl bg-[#0D0E12] border border-dashed border-white/[0.08] text-xs text-zinc-400 space-y-1">
          <p className="font-bold text-zinc-200">
            {isEn ? 'No data for selected exercise' : 'Нет данных для выбранного упражнения'}
          </p>
          <p>
            {isEn
              ? 'Complete at least one working set to record e1RM'
              : 'Завершите хотя бы один рабочий подход, чтобы зафиксировать e1RM'}
          </p>
        </div>
      )}

      {trendData && trendData.best_e1rm && (
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.07] text-xs tabular-nums">
          <div>
            <span className="text-zinc-400">{isEn ? 'Current e1RM:' : 'Текущий e1RM:'}</span>{' '}
            <strong className="text-white">{trendData.current_e1rm} {isEn ? 'kg' : 'кг'}</strong>
          </div>
          <div>
            <span className="text-zinc-400">{isEn ? 'Record e1RM:' : 'Рекордный e1RM:'}</span>{' '}
            <strong className="text-[#D4FF33]">{trendData.best_e1rm} {isEn ? 'kg' : 'кг'}</strong>
          </div>
        </div>
      )}

      <ExercisePickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        exercises={exercises || []}
        selectedExerciseId={currentExId}
        onSelectExercise={(ex) => setSelectedExerciseId(ex.id)}
        title={isEn ? 'Select exercise for e1RM chart' : 'Выбор упражнения для графиков e1RM'}
      />
    </div>
  );
};
