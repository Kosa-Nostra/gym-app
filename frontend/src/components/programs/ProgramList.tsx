import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Calendar, Layers, ChevronRight, Play, Edit3 } from 'lucide-react';
import { usePrograms } from '../../hooks/useQueries';
import { useSessionStore } from '../../stores/sessionStore';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export const ProgramList: React.FC = () => {
  const navigate = useNavigate();
  const { data: programs, isLoading } = usePrograms();
  const { startSession } = useSessionStore();

  const handleStartWorkout = async (workoutId: string) => {
    const session = await startSession(workoutId);
    navigate(`/workout/${session.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight">Программы тренировок</h2>
          <p className="text-xs text-slate-400 mt-1">
            Планы периодизации (Linear, DUP, Block)
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => navigate('/programs/new')}
          className="rounded-xl"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Создать
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-xs text-slate-500">
          Загрузка программ...
        </div>
      ) : programs && programs.length > 0 ? (
        <div className="space-y-3.5">
          {programs.map((program) => (
            <Card
              key={program.id}
              variant="interactive"
              onClick={() => navigate(`/programs/${program.id}`)}
              className="p-4 sm:p-5 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white hover:text-indigo-400 transition">
                      {program.title}
                    </h3>
                    {program.is_active && (
                      <Badge variant="primary" size="sm">
                        Активная
                      </Badge>
                    )}
                  </div>
                  {program.description && (
                    <p className="text-xs text-slate-400 line-clamp-2">
                      {program.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/programs/${program.id}/edit`);
                    }}
                    className="p-2 rounded-xl text-slate-500 hover:text-indigo-400 hover:bg-slate-800 transition cursor-pointer"
                    title="Редактировать программу"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="uppercase font-semibold">{program.periodization}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>{program.microcycles_count} микроциклов</span>
                  </span>
                </div>

                <span className="text-[10px] text-slate-500">
                  {new Date(program.created_at).toLocaleDateString('ru-RU')}
                </span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-4 rounded-3xl bg-slate-900 border border-dashed border-slate-800 space-y-3">
          <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-300">У вас пока нет созданных программ</h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Создайте программу тренировок с днями и упражнениями для запуска авторегуляции
          </p>
          <Button
            size="sm"
            onClick={() => navigate('/programs/new')}
            className="mt-2"
          >
            Создать первую программу
          </Button>
        </div>
      )}
    </div>
  );
};

