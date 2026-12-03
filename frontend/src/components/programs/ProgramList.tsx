import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Calendar, Layers, ChevronRight, Edit3 } from 'lucide-react';
import { usePrograms } from '../../hooks/useQueries';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

const PROGRAM_COVERS = [
  '/images/prog-dips-bw.jpg',
  '/images/hero-bench-bw.jpg',
  '/images/prog-treadmill-bw.jpg',
  '/images/prog-bike-bw.jpg',
  '/images/prog-ball-motion.jpg',
  '/images/hero-twilight-run.jpg',
];

export const ProgramList: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const navigate = useNavigate();
  const { data: programs, isLoading } = usePrograms();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">{t('programs.title')}</h2>
          <p className="text-xs text-zinc-400 mt-1">
            {isEn ? 'Periodization plans (Linear, DUP, Block)' : 'Планы периодизации (Linear, DUP, Block)'}
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => navigate('/programs/new')}
          className="rounded-full shrink-0"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          {t('programs.create')}
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-xs text-zinc-500">
          {isEn ? 'Loading programs...' : 'Загрузка программ...'}
        </div>
      ) : programs && programs.length > 0 ? (
        <div className="space-y-3.5">
          {programs.map((program, idx) => {
            const coverImg = PROGRAM_COVERS[idx % PROGRAM_COVERS.length];

            return (
              <div
                key={program.id}
                onClick={() => navigate(`/programs/${program.id}`)}
                className="relative overflow-hidden rounded-3xl bg-[#14161B] border border-white/[0.08] hover:border-[#D4FF33]/40 p-5 flex flex-col justify-between transition-all active:scale-[0.99] cursor-pointer group shadow-xl min-h-[144px]"
              >
                {/* Атмосферная фото-подложка карточки программы (в стиле референса №4) */}
                <img
                  src={coverImg}
                  alt=""
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-30 blur-[1px] group-hover:scale-105 group-hover:opacity-40 transition-all duration-500"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090A0C] via-[#090A0C]/85 to-[#090A0C]/45" />

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-extrabold text-white group-hover:text-[#D4FF33] transition-colors truncate">
                        {program.title}
                      </h3>
                      {program.is_active && (
                        <Badge variant="primary" size="sm">
                          {t('programs.active')}
                        </Badge>
                      )}
                    </div>
                    {program.description && (
                      <p className="text-xs text-zinc-300/90 line-clamp-2 max-w-md">
                        {program.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/programs/${program.id}/edit`);
                      }}
                      className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer backdrop-blur-md"
                      title={isEn ? 'Edit program' : 'Редактировать программу'}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <ChevronRight className="w-5 h-5 text-zinc-400 group-hover:text-[#D4FF33] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>

                <div className="relative z-10 mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-zinc-300">
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.07] border border-white/[0.08] backdrop-blur-md">
                      <Layers className="w-3 h-3 text-[#D4FF33]" />
                      <span className="uppercase font-bold text-[11px]">{program.periodization}</span>
                    </span>
                    <span className="flex items-center gap-1 text-zinc-300 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                      <span>
                        {program.microcycles_count} {isEn ? 'microcycles' : 'микроциклов'}
                      </span>
                    </span>
                  </div>

                  <span className="text-[10px] text-zinc-400 tabular-nums">
                    {new Date(program.created_at).toLocaleDateString(isEn ? 'en-US' : 'ru-RU')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 px-4 rounded-3xl bg-[#14161B] border border-dashed border-white/[0.1] space-y-3">
          <Calendar className="w-10 h-10 text-zinc-600 mx-auto" />
          <h3 className="text-sm font-bold text-zinc-200">{t('programs.noPrograms')}</h3>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto">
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
