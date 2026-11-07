import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ChevronRight } from 'lucide-react';
import { E1RMChart } from './E1RMChart';
import { HardSetsChart } from './HardSetsChart';
import { FatigueIndicator } from './FatigueIndicator';
import { useSessionsHistory } from '../../hooks/useQueries';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

export const AnalyticsDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data: history } = useSessionsHistory(0, 10);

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

      {/* Журнал всех завершенных тренировок */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Журнал тренировок
          </h3>
          <span className="text-[11px] text-slate-400">
            Завершено сессий: {history?.filter((s) => s.is_completed).length || 0}
          </span>
        </div>

        {history && history.length > 0 ? (
          <div className="space-y-2">
            {history.map((sess) => (
              <Card
                key={sess.id}
                variant="interactive"
                onClick={() => navigate(`/workout/${sess.id}`)}
                className="p-3.5 flex items-center justify-between text-xs group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-800 group-hover:bg-indigo-600/20 group-hover:text-indigo-400 text-slate-300 flex items-center justify-center font-bold transition-colors">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white group-hover:text-indigo-300 transition-colors">
                      {new Date(sess.start_time).toLocaleDateString('ru-RU', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Тоннаж: {sess.total_tonnage} кг • {sess.hard_sets_count} hard sets
                      {sess.readiness_score ? ` • Самочувствие: ${sess.readiness_score}/10` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={sess.is_completed ? 'success' : 'slate'} size="sm">
                    {sess.is_completed ? 'Завершена' : 'В процессе'}
                  </Badge>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 text-center py-4">Журнал тренировок пуст</p>
        )}
      </div>
    </div>
  );
};

