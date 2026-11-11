import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LineChart,
  Line,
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

  // Находим последнее выполненное упражнение из истории тренировок
  const lastPerformedExerciseId = React.useMemo(() => {
    if (!history || !Array.isArray(history)) return null;
    for (const session of history) {
      if (!session.sets || session.sets.length === 0) continue;
      // Ищем завершённые подходы в обратном хронологическом порядке
      const completedSets = [...session.sets].reverse().filter((s) => s.is_completed);
      if (completedSets.length > 0 && completedSets[0].exercise_id) {
        return completedSets[0].exercise_id;
      }
      // Если явных completed нет, берем последний сет сессии
      const lastSet = session.sets[session.sets.length - 1];
      if (lastSet?.exercise_id) {
        return lastSet.exercise_id;
      }
    }
    return null;
  }, [history]);

  // Приоритет: выбор пользователя -> последнее выполненное упражнение -> первое в каталоге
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
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">{t('analytics.e1rmTitle')}</h3>
          <p className="text-xs text-slate-400">
            {t('analytics.e1rmSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Кнопка выбора упражнения через всплывающий каталог */}
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs text-slate-200 flex items-center gap-2 group transition cursor-pointer max-w-[280px] shadow-sm"
            title={t('analytics.selectExercise')}
          >
            <Dumbbell className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <div className="truncate text-left flex-1 min-w-0">
              <div className="font-semibold text-white group-hover:text-indigo-300 truncate flex items-center gap-1.5">
                <span className="truncate">{currentExercise?.name || t('analytics.selectExercise')}</span>
                {isDefaultLast && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-normal shrink-0">
                    {t('analytics.latestBadge')}
                  </span>
                )}
              </div>
              {currentExercise && (
                <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                  <span>
                    {getEquipmentLabel(
                      getExerciseEquipment(currentExercise.name, currentExercise.description),
                      i18n.language
                    )}
                  </span>
                  <span>•</span>
                  <span>
                    {getMuscleLabel(currentExercise.primary_muscle, i18n.language)}
                  </span>
                </div>
              )}
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0 group-hover:text-slate-300 transition-colors ml-1" />
          </button>

          {/* Период */}
          <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-xs">
            {['30d', '90d', '180d'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-2.5 py-1 rounded-lg font-medium transition ${
                  period === p ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center text-xs text-slate-500">
          {isEn ? 'Loading trend...' : 'Загрузка тренда...'}
        </div>
      ) : chartPoints.length > 0 ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartPoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
                formatter={(val: any) => [`${val} ${isEn ? 'kg' : 'кг'}`, 'e1RM']}
                labelFormatter={(label) => `${isEn ? 'Date' : 'Дата'}: ${label}`}
              />
              <Line
                type="monotone"
                dataKey="e1rm"
                stroke="#6366f1"
                strokeWidth={3}
                dot={{ fill: '#6366f1', r: 4 }}
                activeDot={{ r: 6, fill: '#818cf8' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-64 flex flex-col items-center justify-center text-center p-4 rounded-2xl bg-slate-950/40 border border-dashed border-slate-800 text-xs text-slate-400 space-y-1">
          <p className="font-semibold text-slate-300">
            {isEn ? 'No data for selected exercise' : 'Нет данных для выбранного упражнения'}
          </p>
          <p>{isEn ? 'Complete at least one working set to record e1RM' : 'Завершите хотя бы один рабочий подход, чтобы зафиксировать e1RM'}</p>
        </div>
      )}

      {trendData && trendData.best_e1rm && (
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/60 text-xs">
          <div>
            <span className="text-slate-400">{isEn ? 'Current e1RM:' : 'Текущий e1RM:'}</span>{' '}
            <strong className="text-white">{trendData.current_e1rm} {isEn ? 'kg' : 'кг'}</strong>
          </div>
          <div>
            <span className="text-slate-400">{isEn ? 'Record e1RM:' : 'Рекордный e1RM:'}</span>{' '}
            <strong className="text-indigo-400">{trendData.best_e1rm} {isEn ? 'kg' : 'кг'}</strong>
          </div>
        </div>
      )}

      {/* Модальное окно каталога упражнений с поиском, фильтрами и историей */}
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

