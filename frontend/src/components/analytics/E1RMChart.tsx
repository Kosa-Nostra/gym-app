import React, { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useE1RMTrend, useExercises } from '../../hooks/useQueries';

export const E1RMChart: React.FC = () => {
  const { data: exercises } = useExercises();
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [period, setPeriod] = useState<string>('90d');

  // Устанавливаем первое упражнение по умолчанию
  const currentExId = selectedExerciseId || exercises?.[0]?.id;

  const { data: trendData, isLoading } = useE1RMTrend(currentExId, period);

  const chartPoints = (trendData?.data_points || []).map((pt) => ({
    date: new Date(pt.date).toLocaleDateString('ru-RU', { month: 'short', day: 'numeric' }),
    e1rm: pt.e1rm,
    weight: pt.weight_kg,
    reps: pt.reps,
    rpe: pt.rpe,
  }));

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Прогрессия e1RM</h3>
          <p className="text-xs text-slate-400">
            Оценочный 1RM по ансамблю формул (Эпли, Бжицки, Уоттен, Ломбарди)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Выбор упражнения */}
          <select
            value={currentExId || ''}
            onChange={(e) => setSelectedExerciseId(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            {exercises?.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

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
          Загрузка тренда...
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
                formatter={(val: any) => [`${val} кг`, 'e1RM']}
                labelFormatter={(label) => `Дата: ${label}`}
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
          <p className="font-semibold text-slate-300">Нет данных для выбранного упражнения</p>
          <p>Завершите хотя бы один рабочий подход, чтобы зафиксировать e1RM</p>
        </div>
      )}

      {trendData && trendData.best_e1rm && (
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/60 text-xs">
          <div>
            <span className="text-slate-400">Текущий e1RM:</span>{' '}
            <strong className="text-white">{trendData.current_e1rm} кг</strong>
          </div>
          <div>
            <span className="text-slate-400">Рекордный e1RM:</span>{' '}
            <strong className="text-indigo-400">{trendData.best_e1rm} кг</strong>
          </div>
        </div>
      )}
    </div>
  );
};

