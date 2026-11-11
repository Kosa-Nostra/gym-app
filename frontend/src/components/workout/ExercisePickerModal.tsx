import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X, Check, Dumbbell, Filter, RotateCcw, Clock, Flame, ChevronDown, ChevronUp } from 'lucide-react';
import type { Exercise, ExerciseStatsItem } from '../../types';
import { Button } from '../ui/Button';
import { exercisesApi } from '../../api/exercises';
import { ExerciseHistoryModal } from './ExerciseHistoryModal';
import {
  EQUIPMENT_OPTIONS,
  MUSCLE_OPTIONS,
  matchExerciseMuscle,
  getExerciseEquipment,
  getEquipmentLabel,
  getMuscleLabel,
  type EquipmentType,
} from '../../utils/exerciseEquipment';

interface ExercisePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercises: Exercise[];
  selectedExerciseId?: string;
  onSelectExercise: (exercise: Exercise) => void;
  title?: string;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  isOpen,
  onClose,
  exercises,
  selectedExerciseId,
  onSelectExercise,
  title,
}) => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const modalTitle = title || t('exercisePicker.catalogTitle');

  const [search, setSearch] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<string>('all');
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType>('all');
  const [isMuscleGridExpanded, setIsMuscleGridExpanded] = useState(false);

  // Статистика выполнений упражнений текущим пользователем
  const [stats, setStats] = useState<Record<string, ExerciseStatsItem>>({});
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  // Состояние просмотра истории конкретного упражнения (проваливание)
  const [viewingHistoryExercise, setViewingHistoryExercise] = useState<Exercise | null>(null);

  // Загрузка статистики выполнения при открытии модального окна
  useEffect(() => {
    if (!isOpen) return;

    setIsLoadingStats(true);
    exercisesApi
      .getStats()
      .then((data) => {
        setStats(data || {});
      })
      .catch(() => {
        // Если статистика не загрузилась — отображаем без нее
      })
      .finally(() => {
        setIsLoadingStats(false);
      });
  }, [isOpen]);

  // Фильтрация упражнений по поисковому запросу, мышечной группе и оборудованию
  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      // 1. Поиск по названию или описанию
      if (search.trim()) {
        const query = search.trim().toLowerCase();
        const matchesName = ex.name.toLowerCase().includes(query);
        const matchesDesc = ex.description ? ex.description.toLowerCase().includes(query) : false;
        const matchesMuscleName = (getMuscleLabel(ex.primary_muscle, i18n.language) || '').toLowerCase().includes(query);
        if (!matchesName && !matchesDesc && !matchesMuscleName) return false;
      }

      // 2. Фильтр по детальной мышечной группе
      if (selectedMuscle !== 'all' && !matchExerciseMuscle(ex.primary_muscle, selectedMuscle)) {
        return false;
      }

      // 3. Фильтр по оснащению зала
      if (selectedEquipment !== 'all') {
        const eq = getExerciseEquipment(ex.name, ex.description);
        if (eq !== selectedEquipment) return false;
      }

      return true;
    });
  }, [exercises, search, selectedMuscle, selectedEquipment, i18n.language]);

  if (!isOpen) return null;

  const handleSelect = (ex: Exercise) => {
    onSelectExercise(ex);
    onClose();
  };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedMuscle('all');
    setSelectedEquipment('all');
  };

  const hasActiveFilters = search.trim() !== '' || selectedMuscle !== 'all' || selectedEquipment !== 'all';

  const activeMuscleObj = MUSCLE_OPTIONS.find((m) => m.id === selectedMuscle);

  const formatTimesDone = (count: number) => {
    if (isEn) return `${count} times`;
    if (count % 10 === 1 && count % 100 !== 11) return `${count} раз`;
    if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) return `${count} раза`;
    return `${count} раз`;
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
        <div
          className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Шапка модального окна */}
          <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 sticky top-0 z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">{modalTitle}</h3>
                <p className="text-[11px] text-slate-400">
                  {isEn ? 'Exercise catalog with completion stats and set history' : 'Каталог упражнений со статистикой выполнений и историей подходов'}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title={t('exercisePicker.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Секция поиска и фильтров */}
          <div className="p-3.5 sm:p-4 border-b border-slate-800/80 bg-slate-950/40 space-y-3">
            {/* Поле поиска */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('exercisePicker.searchPlaceholder')}
                className="w-full pl-10 pr-9 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
                autoFocus
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Фильтр: Оснащение зала */}
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 mb-1 flex items-center gap-1.5">
                <span>{t('exercisePicker.equipmentFilter')}</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {EQUIPMENT_OPTIONS.map((opt) => {
                  const isActive = selectedEquipment === opt.id;
                  const label = getEquipmentLabel(opt.id, i18n.language);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedEquipment(opt.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer font-medium ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                          : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                      }`}
                    >
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Фильтр: Детальные мышечные группы */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1.5">
                  <span>{t('exercisePicker.muscleFilter')}</span>
                  {selectedMuscle !== 'all' && activeMuscleObj && (
                    <span className="text-indigo-400 font-semibold normal-case">
                      ({isEn ? activeMuscleObj.labelEn : activeMuscleObj.labelRu})
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsMuscleGridExpanded(!isMuscleGridExpanded)}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
                >
                  <span>{isMuscleGridExpanded ? t('exercisePicker.collapse') : t('exercisePicker.all22Muscles')}</span>
                  {isMuscleGridExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Отображение мышечных групп: развернутая сетка или компактная прокрутка */}
              {isMuscleGridExpanded ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto p-1 bg-slate-950/60 rounded-2xl border border-slate-800">
                  {MUSCLE_OPTIONS.map((opt) => {
                    const isActive = selectedMuscle === opt.id;
                    const primaryLabel = isEn ? opt.labelEn : opt.labelRu;
                    const secondaryLabel = isEn ? opt.labelRu : opt.labelEn;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedMuscle(opt.id);
                          setIsMuscleGridExpanded(false);
                        }}
                        className={`p-2.5 rounded-xl text-left transition-all cursor-pointer flex flex-col justify-center text-xs border ${
                          isActive
                            ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-850'
                        }`}
                      >
                        <div className="font-bold truncate text-[11px] leading-tight">
                          {primaryLabel}
                        </div>
                        <div className={`text-[10px] truncate mt-0.5 ${isActive ? 'text-indigo-200' : 'text-slate-500'}`}>
                          {secondaryLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {MUSCLE_OPTIONS.map((opt) => {
                    const isActive = selectedMuscle === opt.id;
                    const primaryLabel = isEn ? opt.labelEn : opt.labelRu;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedMuscle(opt.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer font-medium flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                            : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                        }`}
                        title={`${opt.labelEn} (${opt.labelRu})`}
                      >
                        <span>{primaryLabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Статус фильтров и кнопка сброса */}
            <div className="flex items-center justify-between text-xs pt-0.5 text-slate-400">
              <span>
                {t('exercisePicker.foundCount', { count: filteredExercises.length, total: exercises.length })}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t('exercisePicker.resetFilters')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Список упражнений с прокруткой */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
            {filteredExercises.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Filter className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">
                  {t('exercisePicker.noExercisesFound')}
                </p>
                <Button size="sm" variant="outline" onClick={handleResetFilters}>
                  {t('exercisePicker.resetFilters')}
                </Button>
              </div>
            ) : (
              filteredExercises.map((ex) => {
                const isSelected = selectedExerciseId === ex.id;
                const eqType = getExerciseEquipment(ex.name, ex.description);
                const muscleName = getMuscleLabel(ex.primary_muscle, i18n.language);
                const stat = stats[ex.id];
                const sessionsDone = stat?.sessions_count || 0;

                return (
                  <div
                    key={ex.id}
                    onClick={() => handleSelect(ex)}
                    className={`p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs group ${
                      isSelected
                        ? 'bg-indigo-950/40 border-indigo-500 shadow-md shadow-indigo-500/10'
                        : 'bg-slate-950/60 border-slate-800/90 hover:border-indigo-500/50 hover:bg-slate-850/80'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-sm group-hover:text-indigo-300 transition-colors">
                          {ex.name}
                        </span>

                        {ex.is_compound ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                            {t('exercisePicker.compound')}
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-400 font-semibold">
                            {t('exercisePicker.isolation')}
                          </span>
                        )}

                        {/* Счетчик выполнений в тренировках */}
                        {sessionsDone > 0 ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold flex items-center gap-1">
                            <Flame className="w-3 h-3 text-amber-400" />
                            <span>{isEn ? `Done ${sessionsDone} times` : `Выполнено ${formatTimesDone(sessionsDone)}`}</span>
                            {stat?.max_weight && (
                              <span className="text-amber-300/80 font-bold ml-0.5">
                                • {isEn ? 'Max' : 'Макс'}: {stat.max_weight} {isEn ? 'kg' : 'кг'}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-500 font-medium">
                            {t('exercisePicker.notPerformed')}
                          </span>
                        )}
                      </div>

                      {ex.description && (
                        <p className="text-[11px] text-slate-400 line-clamp-1">
                          {ex.description}
                        </p>
                      )}

                      <div className="flex items-center gap-2 pt-0.5 text-[11px] flex-wrap">
                        <span className="text-slate-400 flex items-center gap-1">
                          <span className="text-slate-500">{t('exercisePicker.musclesLabel')}:</span>
                          <strong className="text-slate-300 font-medium">{muscleName}</strong>
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-400 flex items-center gap-1">
                          <span className="text-slate-500">{t('exercisePicker.equipmentLabel')}:</span>
                          <strong className="text-slate-300 font-medium">
                            {getEquipmentLabel(eqType, i18n.language)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {/* Действия: кнопка Истории и Выбора */}
                    <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewingHistoryExercise(ex);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-indigo-300 border border-slate-800 transition-all text-xs font-medium flex items-center gap-1 cursor-pointer"
                        title={isEn ? 'View all performances in previous workouts' : 'Посмотреть все выполнения упражнения в прошлых тренировках'}
                      >
                        <Clock className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{t('exercisePicker.history')}</span>
                      </button>

                      {isSelected ? (
                        <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                          <Check className="w-4 h-4" />
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all text-xs font-semibold cursor-pointer"
                        >
                          {t('exercisePicker.select')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Нижняя панель */}
          <div className="p-3 border-t border-slate-800 bg-slate-900 flex justify-end">
            <Button variant="outline" size="sm" onClick={onClose} className="rounded-xl">
              {t('exercisePicker.cancel')}
            </Button>
          </div>
        </div>
      </div>

      {/* Модальное окно просмотра истории и подходов упражнения */}
      <ExerciseHistoryModal
        isOpen={Boolean(viewingHistoryExercise)}
        exercise={viewingHistoryExercise}
        onClose={() => setViewingHistoryExercise(null)}
        onSelectExercise={handleSelect}
      />
    </>
  );
};
