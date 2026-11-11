import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Calendar, ChevronRight, Dumbbell } from 'lucide-react';
import { E1RMChart } from './E1RMChart';
import { HardSetsChart } from './HardSetsChart';
import { FatigueIndicator } from './FatigueIndicator';
import { useSessionsHistory, useExercises } from '../../hooks/useQueries';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ExercisePickerModal } from '../workout/ExercisePickerModal';

export const AnalyticsDashboard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const { data: history } = useSessionsHistory(0, 10);
  const { data: exercises } = useExercises();
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight">{t('analytics.dashboardTitle')}</h2>
          <p className="text-xs text-slate-400 mt-1">
            {t('analytics.dashboardSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCatalogOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500 text-xs text-slate-200 hover:text-white font-semibold flex items-center gap-2 transition cursor-pointer self-start sm:self-auto shadow-md"
        >
          <Dumbbell className="w-4 h-4 text-indigo-400" />
          <span>{t('analytics.catalogButton')}</span>
        </button>
      </div>

      <FatigueIndicator />
      <E1RMChart />
      <HardSetsChart />

      {/* Журнал всех завершенных тренировок */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            {t('analytics.workoutLog')}
          </h3>
          <span className="text-[11px] text-slate-400">
            {t('analytics.sessionsCompleted', { count: history?.filter((s) => s.is_completed).length || 0 })}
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
                      {new Date(sess.start_time).toLocaleDateString(isEn ? 'en-US' : 'ru-RU', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isEn ? 'Tonnage' : 'Тоннаж'}: {sess.total_tonnage} {isEn ? 'kg' : 'кг'} • {sess.hard_sets_count} hard sets
                      {sess.readiness_score ? ` • ${isEn ? 'Readiness' : 'Самочувствие'}: ${sess.readiness_score}/10` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={sess.is_completed ? 'success' : 'slate'} size="sm">
                    {sess.is_completed ? t('home.completed') : t('home.inProgress')}
                  </Badge>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 text-center py-4">{t('analytics.workoutLogEmpty')}</p>
        )}
      </div>

      {/* Модальное окно просмотра каталога упражнений со статистикой и историей */}
      <ExercisePickerModal
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
        exercises={exercises || []}
        onSelectExercise={() => setIsCatalogOpen(false)}
        title={t('analytics.catalogButton')}
      />
    </div>
  );
};

