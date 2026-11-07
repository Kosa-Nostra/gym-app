import React, { useState, useMemo, useEffect } from 'react';
import { Search, X, Check, Dumbbell, Filter, RotateCcw, Clock, Flame, ChevronDown, ChevronUp } from 'lucide-react';
import type { Exercise, ExerciseStatsItem } from '../../types';
import { Button } from '../ui/Button';
import { exercisesApi } from '../../api/exercises';
import { ExerciseHistoryModal } from './ExerciseHistoryModal';
import {
  EQUIPMENT_OPTIONS,
  MUSCLE_OPTIONS,
  MUSCLE_LABELS,
  matchExerciseMuscle,
  getExerciseEquipment,
  getEquipmentLabel,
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
  title = 'Выбор упражнения',
}) => {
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
        const matchesMuscleName = (MUSCLE_LABELS[ex.primary_muscle] || '').toLowerCase().includes(query);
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
  }, [exercises, search, selectedMuscle, selectedEquipment]);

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
                <h3 className="text-base font-bold text-white tracking-tight">{title}</h3>
                <p className="text-[11px] text-slate-400">
                  Каталог упражнений со статистикой выполнений и историей подходов
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Закрыть"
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
                placeholder="Поиск по названию (жим, присед, тяга, гантели...)"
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
                <span>Оснащение зала</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {EQUIPMENT_OPTIONS.map((opt) => {
                  const isActive = selectedEquipment === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedEquipment(opt.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer font-medium flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                          : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                      }`}
                    >
                      <span>{opt.icon}</span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Фильтр: Детальные мышечные группы */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1.5">
                  <span>Мышечная группа</span>
                  {selectedMuscle !== 'all' && activeMuscleObj && (
                    <span className="text-indigo-400 font-semibold normal-case">
                      ({activeMuscleObj.labelEn} • {activeMuscleObj.labelRu})
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsMuscleGridExpanded(!isMuscleGridExpanded)}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
                >
                  <span>{isMuscleGridExpanded ? 'Свернуть' : 'Все 22 группы'}</span>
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
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedMuscle(opt.id);
                          setIsMuscleGridExpanded(false);
                        }}
                        className={`p-2 rounded-xl text-left transition-all cursor-pointer flex items-center gap-2 text-xs border ${
                          isActive
                            ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-850'
                        }`}
                      >
                        <span className="text-base shrink-0">{opt.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold truncate text-[11px] leading-tight">
                            {opt.labelEn}
                          </div>
                          <div className={`text-[10px] truncate ${isActive ? 'text-indigo-200' : 'text-slate-500'}`}>
                            {opt.labelRu}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {MUSCLE_OPTIONS.map((opt) => {
                    const isActive = selectedMuscle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedMuscle(opt.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer font-medium flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                            : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                        }`}
                        title={`${opt.labelEn} (${opt.labelRu})`}
                      >
                        <span>{opt.icon}</span>
                        <span>{opt.labelEn}</span>
                        <span className="text-[10px] opacity-70">({opt.labelRu})</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Статус фильтров и кнопка сброса */}
            <div className="flex items-center justify-between text-xs pt-0.5 text-slate-400">
              <span>
                Найдено: <strong className="text-white">{filteredExercises.length}</strong> из {exercises.length}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Сбросить фильтры</span>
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
                  Нет упражнений, соответствующих выбранным критериям поиска
                </p>
                <Button size="sm" variant="outline" onClick={handleResetFilters}>
                  Сбросить фильтры
                </Button>
              </div>
            ) : (
              filteredExercises.map((ex) => {
                const isSelected = selectedExerciseId === ex.id;
                const eqType = getExerciseEquipment(ex.name, ex.description);
                const muscleName = MUSCLE_LABELS[ex.primary_muscle] || ex.primary_muscle;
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
                            Базовое
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-400 font-semibold">
                            Изоляция
                          </span>
                        )}

                        {/* Счетчик выполнений в тренировках */}
                        {sessionsDone > 0 ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold flex items-center gap-1">
                            <Flame className="w-3 h-3 text-amber-400" />
                            <span>Выполнено {formatTimesDone(sessionsDone)}</span>
                            {stat?.max_weight && (
                              <span className="text-amber-300/80 font-bold ml-0.5">
                                • Макс: {stat.max_weight} кг
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-500 font-medium">
                            Не выполнялось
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
                          <span className="text-slate-500">Мышцы:</span>
                          <strong className="text-slate-300 font-medium">{muscleName}</strong>
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-400 flex items-center gap-1">
                          <span className="text-slate-500">Снаряд:</span>
                          <strong className="text-slate-300 font-medium">
                            {getEquipmentLabel(eqType)}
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
                        title="Посмотреть все выполнения упражнения в прошлых тренировках"
                      >
                        <Clock className="w-3.5 h-3.5 text-indigo-400" />
                        <span>История</span>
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
                          Выбрать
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
              Отмена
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
