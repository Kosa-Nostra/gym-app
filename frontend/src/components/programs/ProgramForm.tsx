import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, ArrowLeft, Save, Edit3, Dumbbell } from 'lucide-react';
import { useCreateProgram, useUpdateProgram, useProgram, useExercises } from '../../hooks/useQueries';
import type { PeriodizationType, WorkoutCreate, WorkoutExerciseCreate, Exercise } from '../../types';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ExercisePickerModal } from '../workout/ExercisePickerModal';
import {
  getExerciseEquipment,
  getEquipmentLabel,
  getMuscleLabel,
} from '../../utils/exerciseEquipment';

export const ProgramForm: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { id } = useParams<{ id?: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const { data: exercises } = useExercises();
  const { data: existingProgram, isLoading: isLoadingProgram } = useProgram(id);
  const createProgramMutation = useCreateProgram();
  const updateProgramMutation = useUpdateProgram();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [periodization, setPeriodization] = useState<PeriodizationType>('dup');
  const [microcyclesCount, setMicrocyclesCount] = useState(4);
  const [workouts, setWorkouts] = useState<WorkoutCreate[]>([
    {
      day_number: 1,
      title: 'День 1: Присед / Жим (Сила)',
      exercises: [],
    },
  ]);

  // Состояние модального окна выбора упражнений
  const [pickerState, setPickerState] = useState<{
    isOpen: boolean;
    dayIndex: number;
    exIndex: number | null;
  }>({
    isOpen: false,
    dayIndex: 0,
    exIndex: null,
  });

  // Заполнение формы данными существующей программы при редактировании
  useEffect(() => {
    if (isEditMode && existingProgram) {
      setTitle(existingProgram.title || '');
      setDescription(existingProgram.description || '');
      setPeriodization(existingProgram.periodization || 'dup');
      setMicrocyclesCount(existingProgram.microcycles_count || 4);

      if (existingProgram.workouts && existingProgram.workouts.length > 0) {
        setWorkouts(
          existingProgram.workouts.map((w, index) => ({
            day_number: w.day_number || index + 1,
            title: w.title || `День ${index + 1}`,
            order_index: w.order_index || index + 1,
            exercises: (w.workout_exercises || []).map((we, exIdx) => ({
              exercise_id: we.exercise_id,
              order_index: we.order_index || exIdx + 1,
              target_sets_count: we.target_sets_count || 3,
              target_reps: we.target_reps || 5,
              target_intensity_pct: we.target_intensity_pct ?? undefined,
              target_rpe: we.target_rpe || 8.0,
              rest_seconds: we.rest_seconds || 180,
            })),
          }))
        );
      }
    }
  }, [isEditMode, existingProgram]);

  const addWorkoutDay = () => {
    const nextDay = workouts.length + 1;
    setWorkouts([
      ...workouts,
      {
        day_number: nextDay,
        title: `День ${nextDay}: Тренировка`,
        exercises: [],
      },
    ]);
  };

  const removeWorkoutDay = (index: number) => {
    setWorkouts(workouts.filter((_, i) => i !== index));
  };

  const openAddExerciseModal = (dayIndex: number) => {
    setPickerState({
      isOpen: true,
      dayIndex,
      exIndex: null,
    });
  };

  const openChangeExerciseModal = (dayIndex: number, exIndex: number) => {
    setPickerState({
      isOpen: true,
      dayIndex,
      exIndex,
    });
  };

  const handleSelectExercise = (selectedEx: Exercise) => {
    const { dayIndex, exIndex } = pickerState;
    const updated = [...workouts];

    if (exIndex === null) {
      // Добавляем новое упражнение в тренировочный день
      updated[dayIndex].exercises.push({
        exercise_id: selectedEx.id,
        order_index: updated[dayIndex].exercises.length + 1,
        target_sets_count: 3,
        target_reps: selectedEx.is_compound ? 5 : 10,
        target_rpe: 8.0,
        rest_seconds: selectedEx.is_compound ? 180 : 90,
      });
    } else {
      // Заменяем существующее упражнение
      updated[dayIndex].exercises[exIndex] = {
        ...updated[dayIndex].exercises[exIndex],
        exercise_id: selectedEx.id,
      };
    }

    setWorkouts(updated);
  };

  const removeExerciseFromDay = (dayIndex: number, exIndex: number) => {
    const updated = [...workouts];
    updated[dayIndex].exercises = updated[dayIndex].exercises.filter((_, i) => i !== exIndex);
    setWorkouts(updated);
  };

  const updateExerciseField = (
    dayIndex: number,
    exIndex: number,
    field: keyof WorkoutExerciseCreate,
    value: any
  ) => {
    const updated = [...workouts];
    updated[dayIndex].exercises[exIndex] = {
      ...updated[dayIndex].exercises[exIndex],
      [field]: value,
    };
    setWorkouts(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      if (isEditMode && id) {
        await updateProgramMutation.mutateAsync({
          id,
          data: {
            title,
            description,
            periodization,
            microcycles_count: Number(microcyclesCount),
            workouts,
          },
        });
        navigate(`/programs/${id}`);
      } else {
        const created = await createProgramMutation.mutateAsync({
          title,
          description,
          periodization,
          microcycles_count: Number(microcyclesCount),
          workouts,
        });
        navigate(`/programs/${created.id}`);
      }
    } catch (err) {
      console.error('Failed to save program', err);
    }
  };

  if (isEditMode && isLoadingProgram) {
    return (
      <div className="text-center py-20 text-slate-400 text-xs animate-pulse">
        {isEn ? 'Loading program parameters...' : 'Загрузка параметров программы...'}
      </div>
    );
  }

  const isSaving = createProgramMutation.isPending || updateProgramMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(isEditMode && id ? `/programs/${id}` : '/programs')}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isEditMode ? (isEn ? 'Back to program' : 'Назад к программе') : (isEn ? 'Back to list' : 'Назад к списку')}</span>
        </button>

        <Button
          type="submit"
          size="sm"
          variant="primary"
          isLoading={isSaving}
          className="rounded-xl"
        >
          <Save className="w-4 h-4 mr-1.5" />
          {isEditMode ? (isEn ? 'Save Changes' : 'Сохранить изменения') : (isEn ? 'Create Program' : 'Создать программу')}
        </Button>
      </div>

      {/* Основные параметры программы */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          {isEditMode && <Edit3 className="w-4 h-4 text-[#D4FF33]" />}
          <h3 className="text-base font-extrabold text-white tracking-tight">
            {isEditMode
              ? (isEn ? 'Edit Program' : 'Редактирование программы')
              : (isEn ? 'New Program Settings' : 'Параметры новой программы')}
          </h3>
        </div>

        <Input
          label={t('programs.programTitle')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isEn ? 'E.g. Strength Block DUP 4 weeks' : 'Например: Силовой блок DUP 4 недели'}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              {t('programs.periodization')}
            </label>
            <select
              value={periodization}
              onChange={(e) => setPeriodization(e.target.value as PeriodizationType)}
              className="w-full px-3.5 py-2.5 bg-[#0D0E12] border border-white/[0.09] rounded-2xl text-xs text-zinc-100 focus:outline-none focus:border-[#D4FF33]"
            >
              <option value="dup">{isEn ? 'Undulating (DUP)' : 'Волнообразная (DUP)'}</option>
              <option value="linear">{isEn ? 'Linear' : 'Линейная (Linear)'}</option>
              <option value="block">{isEn ? 'Block' : 'Блочная (Block)'}</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              {isEn ? 'Number of microcycles' : 'Количество микроциклов'}
            </label>
            <input
              type="number"
              min="1"
              max="52"
              value={microcyclesCount}
              onChange={(e) => setMicrocyclesCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-[#0D0E12] border border-white/[0.09] rounded-2xl text-xs text-zinc-100 tabular-nums focus:outline-none focus:border-[#D4FF33]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
            {t('programs.description')}
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={isEn ? 'Goals, intensity distribution, and rest...' : 'Цели, специфика распределения интенсивности и отдыха...'}
            className="w-full px-3.5 py-2.5 bg-[#0D0E12] border border-white/[0.09] rounded-2xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#D4FF33]"
          />
        </div>
      </div>

      {/* Тренировочные дни */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-white tracking-tight">{isEn ? 'Workout Days' : 'Тренировочные дни'}</h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isEn ? 'Configure exercises, planned sets, reps, and RPE for each day' : 'Настройте упражнения, плановые сеты, повторы и RPE для каждого дня'}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={addWorkoutDay}
            className="rounded-full"
          >
            <Plus className="w-4 h-4 mr-1 text-[#D4FF33]" />
            {isEn ? 'Add day' : 'Добавить день'}
          </Button>
        </div>

        {workouts.map((workout, dayIdx) => (
          <div
            key={dayIdx}
            className="bg-[#14161B] border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <input
                type="text"
                value={workout.title}
                onChange={(e) => {
                  const updated = [...workouts];
                  updated[dayIdx].title = e.target.value;
                  setWorkouts(updated);
                }}
                className="bg-transparent font-bold text-white text-sm focus:outline-none border-b border-dashed border-white/20 focus:border-[#D4FF33] pb-0.5"
                placeholder={`${isEn ? 'Day' : 'День'} ${dayIdx + 1}`}
              />

              {workouts.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeWorkoutDay(dayIdx)}
                  className="p-1.5 rounded-full text-zinc-500 hover:text-rose-400 hover:bg-white/[0.06] transition cursor-pointer"
                  title={isEn ? 'Delete day' : 'Удалить день'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Список упражнений в дне */}
            <div className="space-y-3">
              {workout.exercises.map((ex, exIdx) => {
                const currentEx = exercises?.find((item) => item.id === ex.exercise_id);
                const eqType = currentEx ? getExerciseEquipment(currentEx.name, currentEx.description) : 'barbell';

                return (
                  <div
                    key={exIdx}
                    className="p-3 rounded-2xl bg-[#0D0E12] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex-1 min-w-0">
                      <label className="block text-[10px] uppercase font-bold text-zinc-500 mb-1">
                        {isEn ? 'Exercise' : 'Упражнение'}
                      </label>
                      <button
                        type="button"
                        onClick={() => openChangeExerciseModal(dayIdx, exIdx)}
                        className="w-full text-left p-2.5 rounded-xl bg-[#14161B] border border-white/[0.08] hover:border-[#D4FF33]/50 transition flex items-center justify-between gap-2 group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-zinc-100 group-hover:text-[#D4FF33] truncate text-xs flex items-center gap-1.5">
                            <Dumbbell className="w-3.5 h-3.5 text-[#D4FF33] shrink-0" />
                            <span className="truncate">{currentEx?.name || (isEn ? 'Select exercise' : 'Выберите упражнение')}</span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1 text-[10px] text-zinc-400">
                            {currentEx ? (
                              <>
                                <span className="text-zinc-300 font-medium">
                                  {getEquipmentLabel(eqType, i18n.language)}
                                </span>
                                <span>•</span>
                                <span className="text-zinc-400">
                                  {getMuscleLabel(currentEx.primary_muscle, i18n.language)}
                                </span>
                                {currentEx.is_compound && (
                                  <>
                                    <span>•</span>
                                    <span className="text-[#D4FF33] font-semibold">{t('exercisePicker.compound')}</span>
                                  </>
                                )}
                              </>
                            ) : (
                              <span className="text-zinc-500">{isEn ? 'Click to select' : 'Нажмите, чтобы выбрать'}</span>
                            )}
                          </div>
                        </div>
                        <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.07] text-zinc-200 group-hover:text-[#090A0C] group-hover:bg-[#D4FF33] transition shrink-0 font-bold">
                          {isEn ? 'Change' : 'Сменить'}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:w-64 tabular-nums">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-zinc-500 mb-1">
                          {t('programs.sets')}
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={ex.target_sets_count}
                          onChange={(e) =>
                            updateExerciseField(
                              dayIdx,
                              exIdx,
                              'target_sets_count',
                              Number(e.target.value)
                            )
                          }
                          className="w-full px-2 py-1.5 bg-[#14161B] border border-white/[0.08] rounded-xl text-center text-zinc-100 focus:outline-none focus:border-[#D4FF33]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] uppercase font-bold text-zinc-500 mb-1">
                          {t('programs.reps')}
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="50"
                          value={ex.target_reps}
                          onChange={(e) =>
                            updateExerciseField(dayIdx, exIdx, 'target_reps', Number(e.target.value))
                          }
                          className="w-full px-2 py-1.5 bg-[#14161B] border border-white/[0.08] rounded-xl text-center text-zinc-100 focus:outline-none focus:border-[#D4FF33]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] uppercase font-bold text-zinc-500 mb-1">
                          RPE
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="6.0"
                          max="10.0"
                          value={ex.target_rpe}
                          onChange={(e) =>
                            updateExerciseField(dayIdx, exIdx, 'target_rpe', Number(e.target.value))
                          }
                          className="w-full px-2 py-1.5 bg-[#14161B] border border-white/[0.08] rounded-xl text-center text-[#D4FF33] font-extrabold focus:outline-none focus:border-[#D4FF33]"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeExerciseFromDay(dayIdx, exIdx)}
                      className="p-1.5 rounded-full text-zinc-500 hover:text-rose-400 hover:bg-white/[0.06] transition self-end sm:self-center cursor-pointer"
                      title={isEn ? 'Remove exercise' : 'Удалить упражнение'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => openAddExerciseModal(dayIdx)}
                className="w-full py-2.5 rounded-2xl border border-dashed border-white/[0.12] text-xs font-bold text-zinc-400 hover:text-[#D4FF33] hover:border-[#D4FF33]/40 transition flex items-center justify-center gap-1.5 cursor-pointer bg-[#0D0E12]/50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isEn ? 'Add exercise to this day' : 'Добавить упражнение в этот день'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Всплывающее окно выбора упражнения с поиском и фильтрами */}
      <ExercisePickerModal
        isOpen={pickerState.isOpen}
        onClose={() => setPickerState((prev) => ({ ...prev, isOpen: false }))}
        exercises={exercises || []}
        selectedExerciseId={
          pickerState.exIndex !== null
            ? workouts[pickerState.dayIndex]?.exercises[pickerState.exIndex]?.exercise_id
            : undefined
        }
        onSelectExercise={handleSelectExercise}
        title={
          pickerState.exIndex !== null
            ? (isEn ? 'Change exercise' : 'Сменить упражнение')
            : (isEn ? `Select exercise (Day ${pickerState.dayIndex + 1})` : `Выбор упражнения (День ${pickerState.dayIndex + 1})`)
        }
      />
    </form>
  );
};
