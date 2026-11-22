import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Calendar, Clock, Flame, Weight, HeartPulse, FileText, CheckCircle2, Trash2, Pencil } from 'lucide-react';
import type { WorkoutSession, SessionSet } from '../../types';
import { sessionsApi } from '../../api/sessions';
import { useSessionStore } from '../../stores/sessionStore';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Modal } from '../ui/Modal';

interface SessionDetailViewProps {
  session: WorkoutSession;
  onBack: () => void;
  onEdit?: () => void;
}

export const SessionDetailView: React.FC<SessionDetailViewProps> = ({ session, onBack, onEdit }) => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { reopenSession } = useSessionStore();

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isReopening, setIsReopening] = useState(false);

  const handleReopen = async () => {
    setIsReopening(true);
    try {
      await reopenSession(session.id);
      onEdit?.();
    } catch (err) {
      console.error('Failed to reopen workout for editing', err);
    } finally {
      setIsReopening(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await sessionsApi.delete(session.id);
      setIsDeleteModalOpen(false);
      onBack();
    } catch (err) {
      console.error('Failed to delete workout', err);
      setIsDeleteModalOpen(false);
      onBack();
    } finally {
      setIsDeleting(false);
    }
  };

  // Вычисление длительности тренировки
  const getDurationString = () => {
    if (!session.start_time) return '—';
    const start = new Date(session.start_time).getTime();
    const end = session.end_time ? new Date(session.end_time).getTime() : start;
    const diffSec = Math.max(0, Math.floor((end - start) / 1000));
    const minutes = Math.floor(diffSec / 60);
    const hours = Math.floor(minutes / 60);
    if (hours > 0) {
      return isEn ? `${hours} h ${minutes % 60} min` : `${hours} ч ${minutes % 60} мин`;
    }
    return isEn ? `${minutes} min` : `${minutes} мин`;
  };

  // Группировка подходов по упражнениям
  const groupedSets = session.sets.reduce((acc, set) => {
    const key = set.exercise_name || set.exercise_id || (isEn ? 'Exercise' : 'Упражнение');
    if (!acc[key]) acc[key] = [];
    acc[key].push(set);
    return acc;
  }, {} as Record<string, SessionSet[]>);

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString(isEn ? 'en-US' : 'ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Навигация назад и действия */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={onBack} className="rounded-xl">
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          {isEn ? 'Back to list' : 'Назад к списку'}
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReopen}
            isLoading={isReopening}
            className="rounded-xl border-indigo-500/40 text-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-300 hover:border-indigo-500"
          >
            <Pencil className="w-3.5 h-3.5 mr-1.5" />
            {isEn ? 'Edit workout' : 'Редактировать'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDeleteModalOpen(true)}
            className="rounded-xl border-rose-500/40 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 hover:border-rose-500"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            {isEn ? 'Delete workout' : 'Удалить'}
          </Button>
          <Badge variant={session.is_completed ? 'success' : 'slate'} size="md">
            {session.is_completed ? (
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isEn ? 'Workout completed' : 'Тренировка завершена'}
              </span>
            ) : (
              isEn ? 'In progress' : 'В процессе'
            )}
          </Badge>
        </div>
      </div>

      {/* Шапка тренировки */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-indigo-400 font-semibold uppercase tracking-wider mb-1">
            <Calendar className="w-4 h-4" />
            <span>{formatDate(session.start_time)}</span>
          </div>
          <h2 className="text-xl font-black text-white tracking-tight">
            {isEn ? 'Past Workout Summary' : 'Сводка прошедшей тренировки'}
          </h2>
        </div>

        {/* Сетка ключевых показателей */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] uppercase font-bold tracking-wider">{isEn ? 'Duration' : 'Длительность'}</span>
              <Clock className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-lg font-black text-white">{getDurationString()}</div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] uppercase font-bold tracking-wider">{isEn ? 'Tonnage' : 'Тоннаж'}</span>
              <Weight className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-lg font-black text-white">
              {session.total_tonnage}{' '}
              <span className="text-xs font-normal text-slate-400">{isEn ? 'kg' : 'кг'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] uppercase font-bold tracking-wider">Hard Sets</span>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-lg font-black text-white">
              {session.hard_sets_count}{' '}
              <span className="text-xs font-normal text-slate-400">{isEn ? 'sets' : 'сетов'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] uppercase font-bold tracking-wider">{isEn ? 'Readiness' : 'Готовность'}</span>
              <HeartPulse className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-lg font-black text-white">
              {session.readiness_score ? `${session.readiness_score}/10` : '—'}
            </div>
          </div>
        </div>

        {/* Заметки, если есть */}
        {session.notes && (
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              <span>{isEn ? 'Session Notes' : 'Заметки к сессии'}</span>
            </div>
            <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{session.notes}</p>
          </div>
        )}
      </div>

      {/* Список упражнений и подходов */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">
          {isEn ? `Completed Exercises (${Object.keys(groupedSets).length})` : `Выполненные упражнения (${Object.keys(groupedSets).length})`}
        </h3>

        {Object.keys(groupedSets).length === 0 ? (
          <Card className="p-6 text-center text-xs text-slate-500">
            {isEn ? 'No sets recorded in this workout.' : 'В этой тренировке не было записано подходов.'}
          </Card>
        ) : (
          Object.entries(groupedSets).map(([exName, sets]) => (
            <Card key={exName} className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h4 className="text-base font-bold text-white">{exName}</h4>
                <Badge variant="slate" size="sm">
                  {sets.filter((s) => s.is_completed).length} / {sets.length} {isEn ? 'sets' : 'подходов'}
                </Badge>
              </div>

              {/* Таблица сетов */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800 text-[11px] uppercase tracking-wider">
                      <th className="py-2 px-2">{isEn ? 'Set' : 'Сет'}</th>
                      <th className="py-2 px-2">{isEn ? 'Plan' : 'План'}</th>
                      <th className="py-2 px-2 font-bold text-slate-200">{isEn ? 'Fact' : 'Факт'}</th>
                      <th className="py-2 px-2">RPE / RIR</th>
                      <th className="py-2 px-2">ΔRPE</th>
                      <th className="py-2 px-2">e1RM</th>
                      <th className="py-2 px-2">{isEn ? 'Next weight' : 'След. вес'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {sets.map((set, idx) => {
                      const delta = set.delta_rpe;
                      const hasFact = set.is_completed && set.fact_weight !== null && set.fact_weight !== undefined;
                      return (
                        <tr key={set.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-2.5 px-2 font-bold text-slate-400">
                            #{set.set_order || idx + 1}
                          </td>
                          <td className="py-2.5 px-2 text-slate-400">
                            {set.plan_weight} {isEn ? 'kg' : 'кг'} × {set.plan_reps} @ {set.plan_rpe}
                          </td>
                          <td className="py-2.5 px-2 font-black text-white">
                            {hasFact ? (
                              <span className="text-emerald-400">
                                {set.fact_weight} {isEn ? 'kg' : 'кг'} × {set.fact_reps}
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-slate-300">
                            {hasFact ? (
                              <span>
                                @{set.fact_rpe}{' '}
                                <span className="text-[10px] text-slate-400">
                                  (RIR {set.fact_rir ?? (10 - (set.fact_rpe || 0))})
                                </span>
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2">
                            {delta !== null && delta !== undefined ? (
                              <span
                                className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                                  delta > 0
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                    : delta < 0
                                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                }`}
                              >
                                {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 font-semibold text-indigo-300">
                            {set.computed_e1rm ? `${set.computed_e1rm} ${isEn ? 'kg' : 'кг'}` : '—'}
                          </td>
                          <td className="py-2.5 px-2 font-semibold text-slate-200">
                            {set.recommended_next_weight ? `${set.recommended_next_weight} ${isEn ? 'kg' : 'кг'}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          ))
        )}
      </div>

      <div className="pt-2">
        <Button variant="secondary" fullWidth onClick={onBack} className="rounded-xl">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {isEn ? 'Go back' : 'Вернуться назад'}
        </Button>
      </div>

      {/* Модальное окно подтверждения удаления завершенной тренировки */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteModalOpen(false);
        }}
        title={isEn ? 'Delete Workout?' : 'Удалить тренировку?'}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300 leading-relaxed">
            {isEn
              ? 'Are you sure you want to delete this workout? This action cannot be undone and will permanently remove this session from your history and analytics.'
              : 'Вы уверены, что хотите удалить эту тренировку? Это действие необратимо и полностью удалит сессию из вашей истории и аналитики.'}
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={isDeleting}
            >
              {isEn ? 'Cancel' : 'Отмена'}
            </Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              isLoading={isDeleting}
            >
              <Trash2 className="w-4 h-4 mr-1.5" />
              {isEn ? 'Delete Workout' : 'Удалить тренировку'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
