import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Play, Dumbbell, Calendar, Flame, Activity, ShieldCheck, AlertTriangle, ChevronRight } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useSessionStore } from '../stores/sessionStore';
import { usePrograms, useSessionsHistory, useFatigueStatus } from '../hooks/useQueries';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { WorkoutHistoryModal } from '../components/workout/WorkoutHistoryModal';

export const HomePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { activeSession, clearSession, startSession } = useSessionStore();
  const { data: programs } = usePrograms();
  const { data: history, refetch: refetchHistory } = useSessionsHistory(0, 100);
  const { data: fatigue } = useFatigueStatus();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const totalSessions = (history as any)?.total ?? history?.length ?? 0;
  const recentSessions = (history || []).slice(0, 3);

  // Активная тренировка ТОЛЬКО если она существует и НЕ завершена
  const isSessionActive = Boolean(activeSession && !activeSession.is_completed);

  // Если в store висит уже завершенная сессия — очистить её
  useEffect(() => {
    if (activeSession?.is_completed) {
      clearSession();
    }
  }, [activeSession, clearSession]);

  // При заходе на главную страницу обновляем историю сессий
  useEffect(() => {
    refetchHistory();
  }, [refetchHistory]);

  // Активная программа (первая со статусом is_active или первая из списка)
  const activeProgram = programs?.find((p) => p.is_active) || programs?.[0];

  const handleStartWorkout = async (workoutId?: string) => {
    const session = await startSession(workoutId);
    navigate(`/workout/${session.id}`);
  };

  return (
    <div className="space-y-6">
      {/* Приветствие и верхняя панель действий */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight">
            {t('home.welcome', { name: user?.full_name?.split(' ')[0] || (i18n.language.startsWith('en') ? 'Athlete' : 'Атлет') })} 👋
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {t('home.readySubtitle', 'Готовы к сегодняшней тренировке? Авторегуляция активна.')}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Кнопка "История" */}
          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="px-3.5 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-400/60 text-xs font-bold text-slate-100 flex items-center gap-2 transition shadow-lg group cursor-pointer active:scale-95"
            title={t('home.history', 'История')}
          >
            <Calendar className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
            <span>{t('home.history', 'История')}</span>
            {totalSessions > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-400 text-slate-950 font-black">
                {totalSessions}
              </span>
            )}
          </button>

          <div className="text-right hidden sm:block">
            <Badge variant="primary" size="sm">
              {t('home.progression', { value: user?.sensitivity_k ?? 0.03 })}
            </Badge>
            <div className="text-[10px] text-slate-500 mt-1">{t('home.step', { value: user?.weight_step ?? 2.5 })}</div>
          </div>
        </div>
      </div>

      {/* Предупреждение Deload */}
      {fatigue?.needs_deload && (
        <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <h4 className="font-bold text-amber-300">{t('home.deloadTitle', 'Рекомендуется Deload-неделя')}</h4>
            <p className="text-amber-200/90 leading-relaxed">{fatigue.recommendation}</p>
          </div>
        </div>
      )}

      {/* Карточка активной / продолжения сессии */}
      {isSessionActive && activeSession ? (
        <Card variant="glow" className="p-5 space-y-4 border-indigo-500/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                {t('home.workoutInProgress', 'Тренировка в процессе')}
              </span>
            </div>
            <Badge variant="slate" size="sm">
              {activeSession.sets.filter((s) => s.is_completed).length} / {activeSession.sets.length} {t('workout.sets', 'сетов')}
            </Badge>
          </div>

          <div>
            <h3 className="text-lg font-black text-white">{t('home.activeSessionTitle', 'Активная тренировочная сессия')}</h3>
            <p className="text-xs text-slate-400 mt-1">
              {t('home.tonnage', { value: activeSession.total_tonnage })} •
              {' '}{t('home.hardSets', { count: activeSession.hard_sets_count })}
            </p>
          </div>

          <Button
            fullWidth
            variant="primary"
            onClick={() => navigate(`/workout/${activeSession.id}`)}
          >
            <Play className="w-4 h-4 mr-2 fill-current" />
            {t('home.continueWorkout', 'Продолжить тренировку')}
          </Button>
        </Card>
      ) : activeProgram ? (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
              {t('home.currentProgram', 'Текущая программа')}
            </span>
            <Badge variant="primary" size="sm">
              {activeProgram.periodization.toUpperCase()}
            </Badge>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">{activeProgram.title}</h3>
            {activeProgram.description && (
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                {activeProgram.description}
              </p>
            )}
          </div>

          {activeProgram.workouts && activeProgram.workouts.length > 0 && (
            <div className="text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-slate-400">{t('home.workoutDay', 'Тренировочный день:')}</span>
              <strong className="text-indigo-300 font-semibold">{activeProgram.workouts[0].title}</strong>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              fullWidth
              variant="primary"
              onClick={() => {
                const workoutId = activeProgram.workouts?.[0]?.id;
                if (workoutId) {
                  handleStartWorkout(workoutId);
                } else {
                  navigate(`/programs/${activeProgram.id}`);
                }
              }}
            >
              <Play className="w-4 h-4 mr-2 fill-current" />
              {activeProgram.workouts && activeProgram.workouts.length > 0
                ? `${t('home.start', { title: activeProgram.workouts[0].title })}`
                : t('home.startWorkout', 'Начать тренировку')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate(`/programs/${activeProgram.id}`)}
            >
              {t('home.details', 'Детали')}
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="p-6 text-center space-y-3">
          <Dumbbell className="w-10 h-10 text-indigo-400 mx-auto" />
          <h3 className="text-sm font-bold text-white">{t('home.noActiveProgram', 'Нет активной программы')}</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            {t('home.noProgramDesc', 'Создайте программу тренировок для индивидуального расчёта нагрузок')}
          </p>
          <Button size="sm" onClick={() => navigate('/programs/new')}>
            {t('home.createProgram', 'Создать программу')}
          </Button>
        </Card>
      )}

      {/* Быстрые виджеты */}
      <div className="grid grid-cols-2 gap-3">
        <Card
          variant="interactive"
          onClick={() => navigate('/analytics')}
          className="p-4 space-y-2"
        >
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-white">{t('home.e1rmProgress', 'Прогрессия e1RM')}</div>
          <p className="text-[10px] text-slate-400">{t('home.e1rmDesc', 'Графики силы по упражнениям')}</p>
        </Card>

        <Card
          variant="interactive"
          onClick={() => navigate('/analytics')}
          className="p-4 space-y-2"
        >
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <Flame className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-white">{t('home.weeklyVolume', 'Недельный объём')}</div>
          <p className="text-[10px] text-slate-400">{t('home.weeklyVolumeDesc', 'Баланс Hard Sets по группам')}</p>
        </Card>
      </div>

      {/* История последних сессий */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">{t('home.recentWorkouts', 'Недавние тренировки')}</h3>
          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-2.5 py-1 rounded-xl flex items-center gap-1 transition cursor-pointer"
            title={t('home.history', 'Открыть календарь и список всех тренировок')}
          >
            <span>{t('home.total', { count: totalSessions })}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentSessions.length > 0 ? (
          <div className="space-y-2">
            {recentSessions.map((sess) => (
              <div
                key={sess.id}
                onClick={() => navigate(`/workout/${sess.id}`)}
                className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/40 hover:bg-slate-850 cursor-pointer transition-all active:scale-[0.99] flex items-center justify-between text-xs group"
                title="Нажмите, чтобы просмотреть подробности тренировки"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-800 group-hover:bg-amber-500/20 group-hover:text-amber-400 text-slate-300 flex items-center justify-center font-bold transition-colors">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white group-hover:text-amber-300 transition-colors">
                      {new Date(sess.start_time).toLocaleDateString(i18n.language.startsWith('en') ? 'en-US' : 'ru-RU', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {t('home.tonnage', { value: sess.total_tonnage })} • {t('home.hardSets', { count: sess.hard_sets_count })}
                      {sess.readiness_score ? ` • ${t('home.readiness', { score: sess.readiness_score })}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={sess.is_completed ? 'success' : 'slate'} size="sm">
                    {sess.is_completed ? t('home.completed', 'Завершена') : t('home.inProgress', 'В процессе')}
                  </Badge>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            ))}

            {totalSessions > 3 && (
              <button
                type="button"
                onClick={() => setIsHistoryOpen(true)}
                className="w-full mt-1 py-2.5 px-3 rounded-2xl bg-slate-900/60 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 hover:text-white font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>{t('home.showAllWorkouts', { count: totalSessions })}</span>
                <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500 text-center py-4">{t('home.noCompletedWorkouts', 'Пока нет завершённых тренировок')}</p>
        )}
      </div>

      <WorkoutHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        sessions={history || []}
        onSessionUpdated={() => refetchHistory()}
      />
    </div>
  );
};

