import React from 'react';
import { E1RMChart } from './E1RMChart';
import { HardSetsChart } from './HardSetsChart';
import { FatigueIndicator } from './FatigueIndicator';

export const AnalyticsDashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black text-white tracking-tight">Аналитический дашборд</h2>
        <p className="text-xs text-slate-400 mt-1">
          Метрики авторегуляции, динамика силы и адаптация тренировочного объёма
        </p>
      </div>

      <FatigueIndicator />
      <E1RMChart />
      <HardSetsChart />
    </div>
  );
};

