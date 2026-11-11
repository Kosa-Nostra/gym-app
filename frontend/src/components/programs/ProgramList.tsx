import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Calendar, Layers, ChevronRight, Edit3 } from 'lucide-react';
import { usePrograms } from '../../hooks/useQueries';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export const ProgramList: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const { data: programs, isLoading } = usePrograms();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight">{t('programs.title')}</h2>
          <p className="text-xs text-slate-400 mt-1">
            {isEn ? 'Periodization plans (Linear, DUP, Block)' : 'Планы периодизации (Linear, DUP, Block)'}
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => navigate('/programs/new')}
          className="rounded-xl"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          {t('programs.create')}
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-xs text-slate-500">
          {isEn ? 'Loading programs...' : 'Загрузка программ...'}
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
                        {t('programs.active')}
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
                    title={isEn ? 'Edit program' : 'Редактировать программу'}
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
                    <span>{program.microcycles_count} {isEn ? 'microcycles' : 'микроциклов'}</span>
                  </span>
                </div>

                <span className="text-[10px] text-slate-500">
                  {new Date(program.created_at).toLocaleDateString(isEn ? 'en-US' : 'ru-RU')}
                </span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-4 rounded-3xl bg-slate-900 border border-dashed border-slate-800 space-y-3">
          <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-300">{t('programs.noPrograms')}</h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            {isEn
              ? 'Create a training program with workout days and exercises to launch autoregulation'
              : 'Создайте программу тренировок с днями и упражнениями для запуска авторегуляции'}
          </p>
          <Button
            size="sm"
            onClick={() => navigate('/programs/new')}
            className="mt-2"
          >
            {t('programs.createFirst')}
          </Button>
        </div>
      )}
    </div>
  );
};

