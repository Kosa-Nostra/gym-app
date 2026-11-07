import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft, Save, Edit3 } from 'lucide-react';
import { useCreateProgram, useUpdateProgram, useProgram, useExercises } from '../../hooks/useQueries';
import type { PeriodizationType, WorkoutCreate, WorkoutExerciseCreate } from '../../types';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

export const ProgramForm: React.FC = () => {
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

  const addExerciseToDay = (dayIndex: number) => {
    if (!exercises || exercises.length === 0) return;
    const firstEx = exercises[0];

    const updated = [...workouts];
    updated[dayIndex].exercises.push({
      exercise_id: firstEx.id,
      order_index: updated[dayIndex].exercises.length + 1,
      target_sets_count: 3,
      target_reps: 5,
      target_rpe: 8.0,
      rest_seconds: 180,
    });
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
        Загрузка параметров программы...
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
          <span>{isEditMode ? 'Назад к программе' : 'Назад к списку'}</span>
        </button>

        <Button
          type="submit"
          size="sm"
          variant="primary"
          isLoading={isSaving}
          className="rounded-xl"
        >
          <Save className="w-4 h-4 mr-1.5" />
          {isEditMode ? 'Сохранить изменения' : 'Создать программу'}
        </Button>
      </div>

      {/* Основные параметры программы */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          {isEditMode && <Edit3 className="w-4 h-4 text-indigo-400" />}
          <h3 className="text-base font-bold text-white">
            {isEditMode ? 'Редактирование программы' : 'Параметры новой программы'}
          </h3>
        </div>

        <Input
          label="Название программы"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Например: Силовой блок DUP 4 недели"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Тип периодизации
            </label>
            <select
              value={periodization}
              onChange={(e) => setPeriodization(e.target.value as PeriodizationType)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
            >
              <option value="dup">Волнообразная (DUP)</option>
              <option value="linear">Линейная (Linear)</option>
              <option value="block">Блочная (Block)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Количество микроциклов
            </label>
            <input
              type="number"
              min="1"
              max="52"
              value={microcyclesCount}
              onChange={(e) => setMicrocyclesCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Описание программы
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Цели, специфика распределения интенсивности и отдыха..."
            className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Тренировочные дни */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Тренировочные дни</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Настройте упражнения, плановые сеты, повторы и RPE для каждого дня
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={addWorkoutDay}
            className="rounded-xl"
          >
            <Plus className="w-4 h-4 mr-1" />
            Добавить день
          </Button>
        </div>

        {workouts.map((workout, dayIdx) => (
          <div
            key={dayIdx}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <input
                type="text"
                value={workout.title}
                onChange={(e) => {
                  const updated = [...workouts];
                  updated[dayIdx].title = e.target.value;
                  setWorkouts(updated);
                }}
                className="bg-transparent font-bold text-white text-sm focus:outline-none border-b border-dashed border-slate-700 pb-0.5"
                placeholder={`День ${dayIdx + 1}`}
              />

              {workouts.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeWorkoutDay(dayIdx)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition cursor-pointer"
                  title="Удалить день"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Список упражнений в дне */}
            <div className="space-y-3">
              {workout.exercises.map((ex, exIdx) => (
                <div
                  key={exIdx}
                  className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex-1">
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                      Упражнение
                    </label>
                    <select
                      value={ex.exercise_id}
                      onChange={(e) =>
                        updateExerciseField(dayIdx, exIdx, 'exercise_id', e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none"
                    >
                      {exercises?.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:w-64">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Сеты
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
                        className="w-full px-2 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-center text-slate-200"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Повторы
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={ex.target_reps}
                        onChange={(e) =>
                          updateExerciseField(dayIdx, exIdx, 'target_reps', Number(e.target.value))
                        }
                        className="w-full px-2 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-center text-slate-200"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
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
                        className="w-full px-2 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-center text-indigo-400 font-bold"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeExerciseFromDay(dayIdx, exIdx)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition self-end sm:self-center cursor-pointer"
                    title="Удалить упражнение"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => addExerciseToDay(dayIdx)}
                className="w-full py-2.5 rounded-xl border border-dashed border-slate-800 text-xs font-semibold text-slate-400 hover:text-indigo-400 hover:border-slate-700 transition flex items-center justify-center gap-1.5 cursor-pointer bg-slate-950/30"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Добавить упражнение в этот день</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </form>
  );
};
