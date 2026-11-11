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
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isEn ? 'All programs' : 'Все программы'}</span>
        </button>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/programs/${id}/edit`)}
            className="rounded-xl"
          >
            <Edit3 className="w-3.5 h-3.5 mr-1.5" />
            {t('programs.edit')}
          </Button>

          <button
            onClick={handleDelete}
            className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition text-xs flex items-center gap-1.5 cursor-pointer"
            title={t('programs.delete')}
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">{t('programs.delete')}</span>
          </button>
        </div>
      </div>

      {/* Инфо-блок */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-white">{program.title}</h2>
            {program.description && (
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {program.description}
              </p>
            )}
          </div>
          <Badge variant="primary" size="md">
            {program.periodization.toUpperCase()}
          </Badge>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-400 pt-2 border-t border-slate-800">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-slate-500" />
            <span>{program.microcycles_count} {isEn ? 'microcycles' : 'микроциклов'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>{program.workouts?.length || 0} {isEn ? 'workout days' : 'тренировочных дней'}</span>
          </span>
        </div>
      </div>

      {/* Список тренировочных дней */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white">{isEn ? 'Workout Days' : 'Тренировочные дни'}</h3>

        {program.workouts && program.workouts.length > 0 ? (
          program.workouts.map((workout) => (
            <Card key={workout.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">{workout.title}</h4>
                  <p className="text-[11px] text-slate-400">
                    {isEn ? 'Day' : 'День'} {workout.day_number} • {workout.workout_exercises?.length || 0} {isEn ? 'exercises' : 'упражнений'}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleStartWorkout(workout.id)}
                  className="rounded-xl"
                >
                  <Play className="w-3.5 h-3.5 mr-1 fill-current" />
                  {isEn ? 'Start' : 'Начать'}
                </Button>
              </div>

              {/* Упражнения дня */}
              <div className="divide-y divide-slate-800/60 pt-2 border-t border-slate-800/80">
                {workout.workout_exercises?.map((we) => (
                  <div key={we.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">
                      {we.exercise_name || (isEn ? 'Exercise' : 'Упражнение')}
                    </span>
                    <span className="text-slate-400">
                      {we.target_sets_count} × {we.target_reps} @ RPE {we.target_rpe}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ))
        ) : (
          <p className="text-xs text-slate-500">{isEn ? 'No workout days in this program' : 'В программе нет тренировочных дней'}</p>
        )}
      </div>
    </div>
  );
};

