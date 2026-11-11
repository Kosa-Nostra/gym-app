import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Calendar, ChevronRight, Search, Dumbbell, Award, Flame } from 'lucide-react';
import type { WorkoutSession } from '../../types';
import { Badge } from '../ui/Badge';

interface AllSessionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: WorkoutSession[];
  totalCount?: number;
}

export const AllSessionsModal: React.FC<AllSessionsModalProps> = ({
  isOpen,
  onClose,
  sessions,
  totalCount,
}) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'active'>('all');

  const filteredSessions = useMemo(() => {
    return (sessions || []).filter((sess) => {
      // Фильтр по статусу
      if (filterStatus === 'completed' && !sess.is_completed) return false;
      if (filterStatus === 'active' && sess.is_completed) return false;

      // Поиск
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();

      // По дате
      const dateStr = new Date(sess.start_time)
        .toLocaleDateString('ru-RU', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
        .toLowerCase();
      if (dateStr.includes(q)) return true;

      // По заметкам
      if (sess.notes && sess.notes.toLowerCase().includes(q)) return true;

      // По названиям упражнений в сессии
      const hasExercise = (sess.sets || []).some(
        (s) => s.exercise_name && s.exercise_name.toLowerCase().includes(q)
      );
      if (hasExercise) return true;

      return false;
    });
  }, [sessions, filterStatus, searchQuery]);

  if (!isOpen) return null;

  const total = totalCount ?? sessions.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden relative">
        {/* Хедер */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white">Все прошедшие тренировки</h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {total}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Полная история тренировочных сессий и прогресса
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Панель поиска и фильтров */}
        <div className="p-3 sm:p-4 border-b border-slate-800/80 bg-slate-900/50 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по дате, упражнениям или заметкам..."
              className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-white placeholder-slate-500 outline-none transition"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-xl font-medium transition ${
                filterStatus === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              Все ({sessions.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('completed')}
              className={`px-3 py-1.5 rounded-xl font-medium transition ${
                filterStatus === 'completed'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              Завершённые ({sessions.filter((s) => s.is_completed).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('active')}
              className={`px-3 py-1.5 rounded-xl font-medium transition ${
                filterStatus === 'active'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              В процессе ({sessions.filter((s) => !s.is_completed).length})
            </button>
          </div>
        </div>

        {/* Список сессий */}
        <div className="p-3 sm:p-5 overflow-y-auto space-y-2.5 flex-1 divide-y divide-slate-800/40">
          {filteredSessions.length > 0 ? (
            filteredSessions.map((sess) => {
              // Получаем уникальные названия упражнений в этой сессии
              const exerciseNames = Array.from(
                new Set((sess.sets || []).map((s) => s.exercise_name).filter(Boolean))
              );

              return (
                <div
                  key={sess.id}
                  onClick={() => {
                    onClose();
                    navigate(`/workout/${sess.id}`);
                  }}
                  className="p-3.5 pt-3 sm:p-4 rounded-2xl bg-slate-950/60 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 cursor-pointer transition-all active:scale-[0.99] group flex flex-col gap-2.5"
                  title="Нажмите, чтобы просмотреть подробности тренировки"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 group-hover:bg-indigo-600/20 group-hover:text-indigo-400 text-slate-300 flex items-center justify-center font-bold transition-colors">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-white text-xs sm:text-sm group-hover:text-indigo-300 transition-colors">
                          {new Date(sess.start_time).toLocaleDateString('ru-RU', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>
                            Тоннаж: <strong className="text-slate-200">{sess.total_tonnage} кг</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Hard sets: <strong className="text-amber-400">{sess.hard_sets_count}</strong>
                          </span>
                          {sess.readiness_score && (
                            <>
                              <span>•</span>
                              <span>Готовность: {sess.readiness_score}/10</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={sess.is_completed ? 'success' : 'slate'} size="sm">
                        {sess.is_completed ? 'Завершена' : 'В процессе'}
                      </Badge>
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>

                  {/* Список упражнений в сессии */}
                  {exerciseNames.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-850">
                      <Dumbbell className="w-3 h-3 text-slate-500 shrink-0" />
                      {exerciseNames.slice(0, 4).map((name, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-medium"
                        >
                          {name}
                        </span>
                      ))}
                      {exerciseNames.length > 4 && (
                        <span className="text-[10px] text-slate-500 font-medium">
                          +{exerciseNames.length - 4} ещё
                        </span>
                      )}
                    </div>
                  )}

                  {sess.notes && (
                    <p className="text-[11px] text-slate-400 italic line-clamp-1">
                      «{sess.notes}»
                    </p>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center py-10 space-y-2">
              <Dumbbell className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">Тренировок по вашему запросу не найдено</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
