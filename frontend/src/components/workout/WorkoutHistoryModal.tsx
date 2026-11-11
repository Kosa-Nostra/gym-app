import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  X,
  ExternalLink,
  Dumbbell,
  Award,
  Clock,
  RotateCcw,
} from 'lucide-react';
import type { WorkoutSession, SessionSet } from '../../types';
import { Badge } from '../ui/Badge';

interface WorkoutHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: WorkoutSession[];
}

interface ExerciseSummary {
  exerciseId: string;
  name: string;
  totalSets: number;
  bestSetWeight: number;
  bestSetReps: number;
  isPR: boolean;
}

export const WorkoutHistoryModal: React.FC<WorkoutHistoryModalProps> = ({
  isOpen,
  onClose,
  sessions,
}) => {
  const navigate = useNavigate();

  // Текущий просматриваемый месяц в календаре
  const [currentDate, setCurrentDate] = useState(() => new Date());
  // Выбранный конкретный день (строка 'YYYY-MM-DD' или null для всех дней)
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  // Вычисляем глобальные рекорды (макс. вес) по каждому упражнению за всё время
  const exerciseGlobalMax = useMemo(() => {
    const maxMap: Record<string, number> = {};
    for (const session of sessions) {
      for (const set of session.sets || []) {
        if (set.is_completed && set.fact_weight && set.fact_weight > 0) {
          if (!maxMap[set.exercise_id] || set.fact_weight > maxMap[set.exercise_id]) {
            maxMap[set.exercise_id] = set.fact_weight;
          }
        }
      }
    }
    return maxMap;
  }, [sessions]);

  // Группируем тренировки по датам 'YYYY-MM-DD'
  const sessionsByDate = useMemo(() => {
    const map: Record<string, WorkoutSession[]> = {};
    for (const s of sessions) {
      const d = new Date(s.start_time);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${year}-${month}-${day}`;
      if (!map[key]) map[key] = [];
      map[key].push(s);
    }
    return map;
  }, [sessions]);

  // Проверяем, есть ли в сессии PR (рекорд)
  const isSessionPR = (session: WorkoutSession): boolean => {
    for (const set of session.sets || []) {
      if (
        set.is_completed &&
        set.fact_weight &&
        exerciseGlobalMax[set.exercise_id] &&
        set.fact_weight >= exerciseGlobalMax[set.exercise_id]
      ) {
        return true;
      }
    }
    // Если сессия имеет высокий тоннаж или hard_sets >= 6 — тоже считаем интенсивным днем
    return session.hard_sets_count >= 6;
  };

  // Дни в календаре для текущего месяца
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    // В России и Европе неделя начинается с понедельника (0 - вс, 1 - пн)
    let startDayOfWeek = firstDayOfMonth.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6; // Вс -> 6

    const totalDays = lastDayOfMonth.getDate();

    const days: Array<{
      dayNum: number | null;
      dateKey: string | null;
      hasWorkout: boolean;
      isPR: boolean;
      isToday: boolean;
    }> = [];

    // Пустые ячейки до первого дня месяца
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push({ dayNum: null, dateKey: null, hasWorkout: false, isPR: false, isToday: false });
    }

    const todayStr = new Date().toLocaleDateString('en-CA');

    for (let day = 1; day <= totalDays; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const daySessions = sessionsByDate[dateKey] || [];
      const hasWorkout = daySessions.length > 0;
      const isPR = daySessions.some(isSessionPR);
      const isToday = dateKey === todayStr;

      days.push({
        dayNum: day,
        dateKey,
        hasWorkout,
        isPR,
        isToday,
      });
    }

    return days;
  }, [currentDate, sessionsByDate, exerciseGlobalMax]);

  // Фильтрация сессий: если выбран день — показываем сессии за этот день, иначе все
  const displayedSessions = useMemo(() => {
    if (selectedDayKey) {
      return sessionsByDate[selectedDayKey] || [];
    }
    // Сортировка всех сессий от новых к старым
    return [...sessions].sort(
      (a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
    );
  }, [selectedDayKey, sessions, sessionsByDate]);

  // Переключение месяца
  const handlePrevMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const monthYearTitle = currentDate.toLocaleDateString('ru-RU', {
    month: 'long',
    year: 'numeric',
  });

  // Вспомогательная функция агрегации упражнений в сессии
  const getSessionExerciseSummaries = (session: WorkoutSession): ExerciseSummary[] => {
    const map: Record<string, ExerciseSummary> = {};

    for (const set of session.sets || []) {
      const exId = set.exercise_id;
      if (!map[exId]) {
        map[exId] = {
          exerciseId: exId,
          name: set.exercise_name || 'Упражнение',
          totalSets: 0,
          bestSetWeight: 0,
          bestSetReps: 0,
          isPR: false,
        };
      }
      map[exId].totalSets += 1;

      const w = set.fact_weight ?? set.plan_weight ?? 0;
      const r = set.fact_reps ?? set.plan_reps ?? 0;

      if (w > map[exId].bestSetWeight || (w === map[exId].bestSetWeight && r > map[exId].bestSetReps)) {
        map[exId].bestSetWeight = w;
        map[exId].bestSetReps = r;
      }

      if (
        set.is_completed &&
        set.fact_weight &&
        exerciseGlobalMax[exId] &&
        set.fact_weight >= exerciseGlobalMax[exId]
      ) {
        map[exId].isPR = true;
      }
    }

    return Object.values(map);
  };

  // Вычисление длительности тренировки
  const getSessionDuration = (session: WorkoutSession): string => {
    if (!session.start_time) return '';
    if (!session.end_time) return 'В процессе';
    const start = new Date(session.start_time).getTime();
    const end = new Date(session.end_time).getTime();
    const diffMin = Math.max(1, Math.round((end - start) / 60000));
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}`;
    }
    return `0:${String(m).padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#121316] border border-slate-800 rounded-3xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden relative text-slate-100">
        {/* Хедер модалки с фирменным стилем "Train History" */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between shrink-0 bg-[#16171b]">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-white tracking-tight">Train</span>
              <span className="text-xl sm:text-2xl font-black text-amber-400 tracking-tight relative">
                History
                <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-amber-400 rounded-full" />
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Интерактивный календарь и карточки выполненных тренировок
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Тело модалки со скроллом */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1">
          {/* Карточка интерактивного календаря */}
          <div className="bg-[#1a1b20] border border-slate-800/90 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
            {/* Переключение месяца */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                  title="Предыдущий месяц"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h4 className="text-sm sm:text-base font-bold text-white capitalize">
                  {monthYearTitle}
                </h4>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                  title="Следующий месяц"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {selectedDayKey && (
                <button
                  type="button"
                  onClick={() => setSelectedDayKey(null)}
                  className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-xl transition"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Показать все</span>
                </button>
              )}
            </div>

            {/* Дни недели */}
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              <span>Пн</span>
              <span>Вт</span>
              <span>Ср</span>
              <span>Чт</span>
              <span>Пт</span>
              <span>Сб</span>
              <span>Вс</span>
            </div>

            {/* Сетка дней месяца */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {calendarDays.map((d, index) => {
                if (d.dayNum === null) {
                  return <div key={`empty-${index}`} className="h-9 sm:h-11" />;
                }

                const isSelected = selectedDayKey === d.dateKey;

                // Цвета как на скриншоте:
                // PR день -> оранжевый (#f97316)
                // Обычная тренировка -> желтый/золотой (#eab308)
                // Без тренировки -> серый/прозрачный
                let bgClass = 'text-slate-400 hover:text-white hover:bg-slate-800/60';
                let textClass = '';

                if (d.isPR) {
                  bgClass = 'bg-orange-500 text-white font-bold shadow-md shadow-orange-500/20';
                } else if (d.hasWorkout) {
                  bgClass = 'bg-amber-400 text-slate-950 font-bold shadow-md shadow-amber-400/20';
                }

                return (
                  <button
                    key={d.dateKey}
                    type="button"
                    onClick={() => {
                      if (!d.dateKey) return;
                      // Клик по уже выбранному дню снимает фильтр
                      if (selectedDayKey === d.dateKey) {
                        setSelectedDayKey(null);
                      } else {
                        setSelectedDayKey(d.dateKey);
                      }
                    }}
                    className={`h-9 sm:h-11 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center text-xs transition cursor-pointer relative ${bgClass} ${textClass} ${
                      isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a1b20] scale-105 z-10' : ''
                    } ${d.isToday && !d.hasWorkout ? 'border border-indigo-500 text-indigo-400' : ''}`}
                    title={
                      d.hasWorkout
                        ? `${d.dayNum} число: ${d.isPR ? 'Рекордная тренировка (PR)' : 'Тренировка'}`
                        : `${d.dayNum} число (нет тренировок)`
                    }
                  >
                    <span>{d.dayNum}</span>
                  </button>
                );
              })}
            </div>

            {/* Легенда цветов календаря (как на скриншоте) */}
            <div className="flex items-center gap-4 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-md bg-amber-400 shrink-0" />
                <span>Workout</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-md bg-orange-500 shrink-0" />
                <span>PR day</span>
              </div>

              {selectedDayKey && (
                <div className="ml-auto text-amber-300 font-medium truncate">
                  Выбран день: {new Date(selectedDayKey).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}
                </div>
              )}
            </div>
          </div>

          {/* Список тренировок под календарем */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {selectedDayKey ? 'Тренировки за выбранный день' : 'Прошедшие тренировки'}
              </h4>
              <span className="text-[11px] text-slate-500">
                Найдено: {displayedSessions.length}
              </span>
            </div>

            {displayedSessions.length > 0 ? (
              <div className="space-y-3.5">
                {displayedSessions.map((session) => {
                  const summaries = getSessionExerciseSummaries(session);
                  const duration = getSessionDuration(session);
                  const hasPR = summaries.some((s) => s.isPR) || session.hard_sets_count >= 6;

                  return (
                    <div
                      key={session.id}
                      onClick={() => {
                        onClose();
                        navigate(`/workout/${session.id}`);
                      }}
                      className="bg-[#18191e] hover:bg-[#1d1f25] border border-slate-800 hover:border-amber-400/40 rounded-3xl p-4 sm:p-5 transition-all active:scale-[0.99] cursor-pointer group shadow-lg space-y-3.5"
                    >
                      {/* Шапка карточки тренировки */}
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-sm sm:text-base font-extrabold text-white group-hover:text-amber-300 transition-colors">
                            {new Date(session.start_time).toLocaleDateString('ru-RU', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </div>
                          <div className="text-xs font-bold text-amber-400 uppercase tracking-wider mt-0.5">
                            {session.workout_id ? 'СИЛОВАЯ ТРЕНИРОВКА' : 'ТРЕНИРОВОЧНАЯ СЕССИЯ'}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-1">
                            {duration && (
                              <>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-500" />
                                  {duration}
                                </span>
                                <span>•</span>
                              </>
                            )}
                            <span>{session.total_tonnage.toLocaleString('ru-RU')} кг тоннаж</span>
                            <span>•</span>
                            <span>{session.hard_sets_count} hard sets</span>
                            {hasPR && (
                              <>
                                <span>•</span>
                                <span className="text-orange-400 font-bold flex items-center gap-1">
                                  <Award className="w-3 h-3" /> PR
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge variant={session.is_completed ? 'success' : 'slate'} size="sm">
                            {session.is_completed ? 'Завершена' : 'В процессе'}
                          </Badge>
                          <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </div>

                      {/* Таблица упражнений как на скриншоте (EXERCISE | SETS | BEST SET) */}
                      {summaries.length > 0 && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-2">
                          <div className="grid grid-cols-12 text-[10px] font-bold text-slate-500 uppercase tracking-wider pb-1">
                            <span className="col-span-7">Упражнение</span>
                            <span className="col-span-2 text-center">Сеты</span>
                            <span className="col-span-3 text-right">Лучший сет</span>
                          </div>

                          <div className="space-y-2 divide-y divide-slate-800/30">
                            {summaries.map((ex) => (
                              <div
                                key={ex.exerciseId}
                                className="grid grid-cols-12 items-center text-xs pt-2 first:pt-0"
                              >
                                <div className="col-span-7 pr-2">
                                  <div className="font-semibold text-slate-200 group-hover:text-white truncate">
                                    {ex.name}
                                  </div>
                                  {ex.isPR && (
                                    <div className="flex items-center gap-1 text-[10px] text-orange-400 font-bold mt-0.5">
                                      <Award className="w-2.5 h-2.5 shrink-0" />
                                      <span>Top Weight, Volume, 1RM</span>
                                    </div>
                                  )}
                                </div>

                                <div className="col-span-2 text-center text-slate-400 font-medium">
                                  {ex.totalSets}
                                </div>

                                <div className="col-span-3 text-right text-slate-200 font-bold">
                                  {ex.bestSetWeight > 0 ? (
                                    <span>
                                      {ex.bestSetWeight} кг × {ex.bestSetReps || 1}
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">—</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-[#18191e] border border-slate-800 rounded-3xl p-8 text-center space-y-3">
                <Dumbbell className="w-10 h-10 text-slate-600 mx-auto" />
                <h5 className="text-sm font-bold text-white">В этот день тренировок не было</h5>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Выберите день с желтой или оранжевой отметкой в календаре, либо сбросьте фильтр
                </p>
                {selectedDayKey && (
                  <button
                    type="button"
                    onClick={() => setSelectedDayKey(null)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-400 transition"
                  >
                    Показать все тренировки
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

