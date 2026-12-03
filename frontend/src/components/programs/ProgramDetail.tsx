import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Play, Layers, Calendar, Trash2, Edit3 } from 'lucide-react';
import { useProgram, useDeleteProgram } from '../../hooks/useQueries';
import { useSessionStore } from '../../stores/sessionStore';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export const ProgramDetail: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: program, isLoading } = useProgram(id);
  const deleteProgramMutation = useDeleteProgram();
  const { startSession } = useSessionStore();

  const handleStartWorkout = async (workoutId: string) => {
    const session = await startSession(workoutId);
    navigate(`/workout/${session.id}`);
  };

  const handleDelete = async () => {
    if (!id || !window.confirm(t('programs.confirmDelete'))) return;
    await deleteProgramMutation.mutateAsync(id);
    navigate('/programs');
  };

  if (isLoading) {
    return <div className="text-center py-12 text-xs text-slate-500">{isEn ? 'Loading program...' : 'Загрузка программы...'}</div>;
  }

  if (!program) {
    return (
      <div className="text-center py-12 space-y-3">
        <p className="text-slate-400 text-sm">{isEn ? 'Program not found' : 'Программа не найдена'}</p>
        <Button size="sm" onClick={() => navigate('/programs')}>{isEn ? 'Back to list' : 'Назад к списку'}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/programs')}
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isEn ? 'All programs' : 'Все программы'}</span>
        </button>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/programs/${id}/edit`)}
            className="rounded-full"
          >
            <Edit3 className="w-3.5 h-3.5 mr-1.5" />
            {t('programs.edit')}
          </Button>

          <button
            onClick={handleDelete}
            className="p-2 rounded-full bg-white/[0.04] hover:bg-rose-500/15 text-zinc-400 hover:text-rose-400 transition text-xs flex items-center gap-1.5 cursor-pointer"
            title={t('programs.delete')}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Инфо-блок программы с тёмной фото-подложкой */}
      <div className="relative overflow-hidden bg-[#14161B] border border-white/[0.09] rounded-3xl p-5 space-y-3 shadow-xl">
        <img
          src="/images/prog-dips-bw.jpg"
          alt=""
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-25 blur-[2px]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090A0C] via-[#090A0C]/85 to-[#090A0C]/50" />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-tight">{program.title}</h2>
            {program.description && (
              <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                {program.description}
              </p>
            )}
          </div>
          <Badge variant="primary" size="md">
            {program.periodization.toUpperCase()}
          </Badge>
        </div>

        <div className="relative z-10 flex items-center gap-4 text-xs text-zinc-300 pt-2 border-t border-white/[0.08] tabular-nums">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-zinc-400" />
            <span>{program.microcycles_count} {isEn ? 'microcycles' : 'микроциклов'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#D4FF33]" />
            <span>{program.workouts?.length || 0} {isEn ? 'workout days' : 'тренировочных дней'}</span>
          </span>
        </div>
      </div>

      {/* Список тренировочных дней */}
      <div className="space-y-3.5">
        <h3 className="text-base font-extrabold text-white tracking-tight">{isEn ? 'Workout Days' : 'Тренировочные дни'}</h3>

        {program.workouts && program.workouts.length > 0 ? (
          program.workouts.map((workout) => (
            <Card key={workout.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">{workout.title}</h4>
                  <p className="text-[11px] text-zinc-400 tabular-nums">
                    {isEn ? 'Day' : 'День'} {workout.day_number} • {workout.workout_exercises?.length || 0} {isEn ? 'exercises' : 'упражнений'}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleStartWorkout(workout.id)}
                  className="rounded-full"
                >
                  <Play className="w-3.5 h-3.5 mr-1 fill-current" />
                  {isEn ? 'Start' : 'Начать'}
                </Button>
              </div>

              {/* Упражнения дня */}
              <div className="divide-y divide-white/[0.06] pt-2 border-t border-white/[0.07]">
                {workout.workout_exercises?.map((we) => (
                  <div key={we.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="text-zinc-200 font-medium">
                      {we.exercise_name || (isEn ? 'Exercise' : 'Упражнение')}
                    </span>
                    <span className="text-zinc-400 tabular-nums">
                      {we.target_sets_count} × {we.target_reps} @ RPE {we.target_rpe}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ))
        ) : (
          <p className="text-xs text-zinc-500">{isEn ? 'No workout days in this program' : 'В программе нет тренировочных дней'}</p>
        )}
      </div>
    </div>
  );
};

