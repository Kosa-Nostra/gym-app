export type EquipmentType = 'all' | 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight';

export const EQUIPMENT_OPTIONS: { id: EquipmentType; label: string; icon: string }[] = [
  { id: 'all', label: 'Все снаряды', icon: '✨' },
  { id: 'barbell', label: 'Штанга', icon: '🏋️' },
  { id: 'dumbbell', label: 'Гантели', icon: '🪙' },
  { id: 'machine', label: 'Тренажёры', icon: '⚙️' },
  { id: 'cable', label: 'Блочные (кабель)', icon: '🪢' },
  { id: 'bodyweight', label: 'Собственный вес', icon: '🧍' },
];

export const MUSCLE_OPTIONS: { id: string; label: string }[] = [
  { id: 'all', label: 'Все мышцы' },
  { id: 'chest', label: 'Грудь' },
  { id: 'back', label: 'Спина' },
  { id: 'quads', label: 'Квадрицепсы' },
  { id: 'hamstrings', label: 'Бицепс бедра' },
  { id: 'glutes', label: 'Ягодицы' },
  { id: 'shoulders', label: 'Плечи' },
  { id: 'arms', label: 'Руки' },
  { id: 'core', label: 'Кор / Пресс' },
];

export const MUSCLE_LABELS: Record<string, string> = {
  chest: 'Грудь',
  back: 'Спина',
  quads: 'Квадрицепсы',
  hamstrings: 'Бицепс бедра',
  glutes: 'Ягодицы',
  shoulders: 'Плечи',
  arms: 'Руки',
  core: 'Кор',
};

/**
 * Определяет тип снаряда/оснащения по названию и описанию упражнения.
 */
export function getExerciseEquipment(exerciseName: string, description?: string | null): EquipmentType {
  const lower = (exerciseName + ' ' + (description || '')).toLowerCase();

  if (lower.includes('штанги') || lower.includes('штангой') || lower.includes('со штангой')) {
    return 'barbell';
  }
  if (lower.includes('гантел') || lower.includes('гантели') || lower.includes('гантелями') || lower.includes('выпады')) {
    return 'dumbbell';
  }
  if (lower.includes('тренажёр') || lower.includes('тренажер') || lower.includes('гакк') || lower.includes('платформ')) {
    return 'machine';
  }
  if (lower.includes('блок') || lower.includes('кроссовер') || lower.includes('кабель') || lower.includes('тяга блока')) {
    return 'cable';
  }
  if (lower.includes('подтягивания') || lower.includes('планка') || lower.includes('турник') || lower.includes('брусь') || lower.includes('отжимания')) {
    return 'bodyweight';
  }

  return 'barbell';
}

export function getEquipmentLabel(type: EquipmentType): string {
  const item = EQUIPMENT_OPTIONS.find((opt) => opt.id === type);
  return item ? `${item.icon} ${item.label}` : 'Оснащение';
}

