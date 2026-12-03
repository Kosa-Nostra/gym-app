import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Play,
  Dumbbell,
  Calendar,
  Flame,
  Activity,
  ShieldCheck,
  AlertTriangle,
  ChevronRight,
  SlidersHorizontal,
  Plus,
  Scale,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useSessionStore } from '../stores/sessionStore';
import {
  usePrograms,
  useSessionsHistory,
  useFatigueStatus,
  useHardSetsWeekly,
} from '../hooks/useQueries';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { WorkoutHistoryModal } from '../components/workout/WorkoutHistoryModal';

export const HomePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { activeSession, clearSession, startSession } = useSessionStore();
  const { data: programs } = usePrograms();
  const { data: history, refetch: refetchHistory } = useSessionsHistory(0, 100);
  const { data: fatigue } = useFatigueStatus();
  const { data: weeklyHardSets } = useHardSetsWeekly();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const totalSessions = (history as any)?.total ?? history?.length ?? 0;
  const recentSessions = (history || []).slice(0, 3);
  const isSessionActive = Boolean(activeSession && !activeSession.is_completed);

  useEffect(() => {
    if (activeSession?.is_completed) {
      clearSession();
    }
  }, [activeSession, clearSession]);

  useEffect(() => {
    refetchHistory();
  }, [refetchHistory]);

  const activeProgram = programs?.find((p) => p.is_active) || programs?.[0];

  // Статистика за последние 7 дней для Bento-полоски объёма (как на референсе №2)
  const { last7DaysTonnage, sessionsLast7Days } = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    let tonnage = 0;
    let count = 0;
    for (const s of history || []) {
      const ts = new Date(s.start_time).getTime();
      if (ts >= cutoff) {
        tonnage += Number(s.total_tonnage || 0);
        if (s.is_completed) count += 1;
      }
    }
    return {
      last7DaysTonnage: Math.round(tonnage),
      sessionsLast7Days: count,
    };
  }, [history]);

  const handleStartWorkout = async (workoutId?: string) => {
    const session = await startSession(workoutId);
    navigate(`/workout/${session.id}`);
  };

  // Процент выполненных подходов в активной сессии (для кругового кольца)
  const activeCompletedSets = activeSession
    ? activeSession.sets.filter((s) => s.is_completed).length
    : 0;
  const activeTotalSets = activeSession ? activeSession.sets.length : 0;
  const activeProgressPct =
    activeTotalSets > 0 ? Math.round((activeCompletedSets / activeTotalSets) * 100) : 0;

  // Условная шкала прогресса недельного объёма (ориентир 40 hard sets / неделя или тоннаж)
  const weeklyHardSetsTotal = weeklyHardSets?.total_hard_sets ?? 0;
  const volumeFillPct = Math.min(100, Math.max(6, Math.round((weeklyHardSetsTotal / 45) * 100)));

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Верхний заголовок и круглые стеклянные кнопки (стиль Фото 2) */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-none">
            {t('home.welcome', {
              name: user?.full_name?.split(' ')[0] || (isEn ? 'Athlete' : 'Атлет'),
            })}
          </h2>
          <p className="text-xs text-zinc-400 mt-1.5 font-medium">
            k {user?.sensitivity_k ?? 0.03} · {user?.weight_step ?? 2.5} {isEn ? 'kg step' : 'кг шаг'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="h-10 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.09] backdrop-blur-md text-xs font-semibold text-zinc-100 flex items-center gap-2 transition active:scale-95 cursor-pointer"
            title={t('home.history', 'История')}
          >
            <Calendar className="w-4 h-4 text-[#D4FF33]" />
            <span>{t('home.history', 'История')}</span>
            {totalSessions > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#D4FF33] text-[#090A0C] font-extrabold tabular-nums leading-none">
                {totalSessions}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.09] backdrop-blur-md text-zinc-300 hover:text-white flex items-center justify-center transition active:scale-95 cursor-pointer"
            title={t('nav.profile', 'Профиль')}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              navigate(isSessionActive && activeSession ? `/workout/${activeSession.id}` : '/workout/new')
            }
            className="w-10 h-10 rounded-full bg-[#D4FF33] hover:bg-[#E2FF66] text-[#090A0C] flex items-center justify-center shadow-[0_4px_18px_-4px_rgba(212,255,51,0.5)] transition active:scale-95 cursor-pointer"
            title={isEn ? 'Quick start' : 'Быстрый старт'}
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* HERO-КАРТОЧКА (единственный блок с приглушённым фото на Главной — стильно и читаемо) */}
      {isSessionActive && activeSession ? (
        <div className="relative overflow-hidden rounded-3xl border border-[#D4FF33]/35 bg-[#14161B] p-5 shadow-[0_12px_40px_-14px_rgba(212,255,51,0.25)]">
          <img
            src="/images/hero-bench-bw.jpg"
            alt=""
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-25 blur-[2px] scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090A0C] via-[#090A0C]/85 to-[#090A0C]/45" />

          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#D4FF33]/15 border border-[#D4FF33]/35">
                <span className="w-2 h-2 rounded-full bg-[#D4FF33] animate-pulse" />
                <span className="text-[11px] font-bold text-[#D4FF33] uppercase tracking-wider">
                  {t('home.workoutInProgress', 'Тренировка в процессе')}
                </span>
              </div>

              {/* Кольцо прогресса (стиль Фото 2/4) */}
              <div className="flex items-center gap-2">
                <div className="relative w-10 h-10 flex items-center justify-center">
                  <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#D4FF33"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={`${(activeProgressPct / 100) * 87.96} 87.96`}
                    />
                  </svg>
                  <span className="absolute text-[10px] font-extrabold text-white tabular-nums">
                    {activeCompletedSets}/{activeTotalSets}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-white tracking-tight">
                {t('home.activeSessionTitle', 'Активная тренировочная сессия')}
              </h3>
              <p className="text-xs text-zinc-300 mt-1 tabular-nums">
                {t('home.tonnage', { value: activeSession.total_tonnage })} ·{' '}
                {t('home.hardSets', { count: activeSession.hard_sets_count })}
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
          </div>
        </div>
      ) : activeProgram ? (
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#14161B] p-5 shadow-xl">
          <img
            src="/images/hero-bench-bw.jpg"
            alt=""
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-30 blur-[1.5px] scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090A0C] via-[#090A0C]/82 to-[#090A0C]/40" />

          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {/* Кольцо номера тренировочного дня как на Фото 2 */}
                <div className="w-9 h-9 rounded-full border-2 border-[#D4FF33]/80 bg-[#090A0C]/70 flex items-center justify-center text-xs font-extrabold text-white tabular-nums">
                  {activeProgram.workouts?.[0]?.day_number ?? 1}
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#D4FF33] uppercase tracking-wider block">
                    {t('home.currentProgram', 'Текущая программа')}
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-white leading-tight">
                    {activeProgram.title}
                  </h3>
                </div>
              </div>

              <Badge variant="slate" size="sm" className="backdrop-blur-md bg-white/[0.08]">
                {activeProgram.periodization.toUpperCase()}
              </Badge>
            </div>

            {activeProgram.workouts && activeProgram.workouts.length > 0 && (
              <div className="text-xs bg-white/[0.05] backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-white/[0.08] flex items-center justify-between">
                <span className="text-zinc-400">{t('home.workoutDay', 'Тренировочный день:')}</span>
                <strong className="text-white font-bold">{activeProgram.workouts[0].title}</strong>
              </div>
            )}

            <div className="flex gap-2.5">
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
                  ? t('home.start', { title: activeProgram.workouts[0].title })
                  : t('home.startWorkout', 'Начать тренировку')}
              </Button>
              <Button
                variant="outline"
                className="shrink-0 backdrop-blur-md"
                onClick={() => navigate(`/programs/${activeProgram.id}`)}
              >
                {t('home.details', 'Детали')}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#14161B] p-6 text-center space-y-3 shadow-xl">
          <img
            src="/images/hero-bench-bw.jpg"
            alt=""
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-20 blur-[2px]"
          />
          <div className="pointer-events-none absolute inset-0 bg-[#090A0C]/70" />
          <div className="relative z-10 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#D4FF33]/15 border border-[#D4FF33]/30 text-[#D4FF33] flex items-center justify-center mx-auto">
              <Dumbbell className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-white">
              {t('home.noActiveProgram', 'Нет активной программы')}
            </h3>
            <p className="text-xs text-zinc-400 max-w-xs mx-auto">
              {t('home.noProgramDesc', 'Создайте программу тренировок для индивидуального расчёта нагрузок')}
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <Button size="sm" onClick={() => navigate('/programs/new')}>
                {t('home.createProgram', 'Создать программу')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate('/workout/new')}>
                {t('home.startWorkout', 'Начать тренировку')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* BENTO-СЕТКА (матовый графит как на Фото 2 + "сигналы" как на Фото 3) */}
      <div className="grid grid-cols-2 gap-3">
        {/* Карточка 1: Сигнал тела / Статус восстановления */}
        <div
          onClick={() => navigate('/analytics')}
          className="rounded-3xl bg-[#14161B] hover:bg-[#191C22] border border-white/[0.07] hover:border-white/[0.14] p-4 flex flex-col justify-between min-h-[126px] transition cursor-pointer active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              {t('home.bodySignal', 'Сигнал тела')}
            </span>
            {fatigue?.needs_deload ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-[#D4FF33] shrink-0" />
            )}
          </div>

          <div className="space-y-1.5 pt-2">
            {fatigue?.needs_deload ? (
              <>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-300">
                  {t('home.deloadTitle', 'Нужен Deload')}
                </div>
                <p className="text-[11px] text-zinc-400 line-clamp-2 leading-snug">
                  {fatigue.recommendation}
                </p>
              </>
            ) : (
              <>
                <div className="text-lg font-extrabold text-white tracking-tight leading-tight">
                  {t('home.optimalSignal', 'Готов к работе')}
                </div>
                <p className="text-[11px] text-zinc-500 font-medium">
                  {fatigue?.avg_delta_rpe !== null && fatigue?.avg_delta_rpe !== undefined
                    ? `ΔRPE ${fatigue.avg_delta_rpe > 0 ? '+' : ''}${fatigue.avg_delta_rpe.toFixed(1)}`
                    : isEn
                    ? 'Autoregulation active'
                    : 'Авторегуляция в норме'}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Карточка 2: Слот под Вес тела на будущее (в стиле 190 lbs с Фото 2) */}
        <div
          onClick={() => navigate('/profile')}
          className="rounded-3xl bg-[#14161B] hover:bg-[#191C22] border border-white/[0.07] hover:border-white/[0.14] p-4 flex flex-col justify-between min-h-[126px] transition cursor-pointer active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              {t('home.bodyWeight', 'Вес тела')}
            </span>
            <Scale className="w-4 h-4 text-zinc-500" />
          </div>

          <div className="pt-2">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-zinc-200 tracking-tight tabular-nums">
                —
              </span>
              <span className="text-xs font-semibold text-zinc-500">{isEn ? 'kg' : 'кг'}</span>
            </div>
            <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
              <span>{t('home.comingSoon', 'Скоро')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Широкая полоса объёма за 7 дней (как Volume lifted на Фото 2) */}
      <div
        onClick={() => navigate('/analytics')}
        className="relative overflow-hidden rounded-3xl bg-[#14161B] hover:bg-[#191C22] border border-white/[0.07] hover:border-white/[0.14] p-4 transition cursor-pointer active:scale-[0.99]"
      >
        {/* Фоновая полупрозрачная полоска заполнения как на Фото 2 */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 bg-[#D4FF33]/[0.06] border-r border-[#D4FF33]/20 transition-all duration-500"
          style={{ width: `${volumeFillPct}%` }}
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-white">
              {t('home.volume7d', 'Тоннаж за 7 дней')}
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
              {weeklyHardSetsTotal} hard sets · {t('home.sessionsCount7d', { count: sessionsLast7Days })}
            </div>
          </div>

          <div className="text-right flex items-center gap-2">
            <div>
              <span className="text-xl sm:text-2xl font-extrabold text-white tabular-nums tracking-tight">
                {last7DaysTonnage.toLocaleString(isEn ? 'en-US' : 'ru-RU')}
              </span>{' '}
              <span className="text-xs font-semibold text-zinc-400">{isEn ? 'kg' : 'кг'}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
          </div>
        </div>
      </div>

      {/* Быстрые переходы в аналитику */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigate('/analytics')}
          className="rounded-3xl bg-[#14161B] hover:bg-[#191C22] border border-white/[0.07] hover:border-white/[0.14] p-4 text-left space-y-2 transition active:scale-[0.98] cursor-pointer"
        >
          <div className="w-8 h-8 rounded-2xl bg-[#D4FF33]/12 text-[#D4FF33] flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-white">{t('home.e1rmProgress', 'Прогрессия e1RM')}</div>
          <p className="text-[11px] text-zinc-400 leading-snug">{t('home.e1rmDesc', 'Графики силы по упражнениям')}</p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/analytics')}
          className="rounded-3xl bg-[#14161B] hover:bg-[#191C22] border border-white/[0.07] hover:border-white/[0.14] p-4 text-left space-y-2 transition active:scale-[0.98] cursor-pointer"
        >
          <div className="w-8 h-8 rounded-2xl bg-amber-500/12 text-amber-400 flex items-center justify-center">
            <Flame className="w-4 h-4" />
          </div>
          <div className="text-xs font-bold text-white">{t('home.weeklyVolume', 'Недельный объём')}</div>
          <p className="text-[11px] text-zinc-400 leading-snug">{t('home.weeklyVolumeDesc', 'Баланс Hard Sets по группам')}</p>
        </button>
      </div>

      {/* Недавние тренировки */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white tracking-tight">
            {t('home.recentWorkouts', 'Недавние тренировки')}
          </h3>
          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="text-xs font-semibold text-zinc-300 hover:text-[#D4FF33] bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] px-3 py-1 rounded-full flex items-center gap-1 transition cursor-pointer"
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
                className="p-3.5 rounded-2xl bg-[#14161B] hover:bg-[#191C22] border border-white/[0.07] hover:border-[#D4FF33]/35 cursor-pointer transition-all active:scale-[0.99] flex items-center justify-between text-xs group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-[#1C1F26] group-hover:bg-[#D4FF33]/15 group-hover:text-[#D4FF33] text-zinc-300 flex items-center justify-center transition-colors">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white group-hover:text-[#D4FF33] transition-colors">
                      {new Date(sess.start_time).toLocaleDateString(isEn ? 'en-US' : 'ru-RU', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <div className="text-[11px] text-zinc-400 tabular-nums mt-0.5">
                      {t('home.tonnage', { value: sess.total_tonnage })} · {t('home.hardSets', { count: sess.hard_sets_count })}
                      {sess.readiness_score ? ` · ${t('home.readiness', { score: sess.readiness_score })}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={sess.is_completed ? 'primary' : 'slate'} size="sm">
                    {sess.is_completed ? t('home.completed', 'Завершена') : t('home.inProgress', 'В процессе')}
                  </Badge>
                  <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-[#D4FF33] group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            ))}

            {totalSessions > 3 && (
              <button
                type="button"
                onClick={() => setIsHistoryOpen(true)}
                className="w-full mt-1 py-2.5 px-3 rounded-2xl bg-[#14161B] hover:bg-[#191C22] border border-white/[0.07] hover:border-white/[0.15] text-xs text-zinc-300 hover:text-white font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>{t('home.showAllWorkouts', { count: totalSessions })}</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#D4FF33]" />
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#14161B] border border-white/[0.07] p-6 text-center">
            <p className="text-xs text-zinc-500">
              {t('home.noCompletedWorkouts', 'Пока нет завершённых тренировок')}
            </p>
          </div>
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
