export type EquipmentType = 'all' | 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight';

export const EQUIPMENT_OPTIONS: { id: EquipmentType; label: string }[] = [
  { id: 'all', label: 'Все снаряды' },
  { id: 'barbell', label: 'Штанга' },
  { id: 'dumbbell', label: 'Гантели' },
  { id: 'machine', label: 'Тренажёры' },
  { id: 'cable', label: 'Блочные (кабель)' },
  { id: 'bodyweight', label: 'Собственный вес' },
];

export interface MuscleOptionItem {
  id: string;
  labelEn: string;
  labelRu: string;
  matches: string[];
}

export const MUSCLE_OPTIONS: MuscleOptionItem[] = [
  { id: 'all', labelEn: 'All', labelRu: 'Все мышцы', matches: [] },
  { id: 'chest', labelEn: 'Chest', labelRu: 'Грудные', matches: ['chest'] },
  { id: 'front_delts', labelEn: 'Front delts', labelRu: 'Передняя дельта', matches: ['front_delts', 'shoulders'] },
  { id: 'middle_delts', labelEn: 'Middle delts', labelRu: 'Средняя дельта', matches: ['middle_delts', 'shoulders'] },
  { id: 'rear_delts', labelEn: 'Rear delts', labelRu: 'Задняя дельта', matches: ['rear_delts', 'shoulders'] },
  { id: 'biceps', labelEn: 'Biceps', labelRu: 'Бицепс', matches: ['biceps', 'arms'] },
  { id: 'triceps', labelEn: 'Triceps', labelRu: 'Трицепс', matches: ['triceps', 'arms'] },
  { id: 'forearms', labelEn: 'Forearms', labelRu: 'Предплечья', matches: ['forearms', 'arms'] },
  { id: 'lats', labelEn: 'Lats', labelRu: 'Широчайшие', matches: ['lats', 'back'] },
  { id: 'upper_back', labelEn: 'Upper back', labelRu: 'Верх спины / Трапеции', matches: ['upper_back', 'back'] },
  { id: 'lower_back', labelEn: 'Lower back', labelRu: 'Поясница / Разгибатели', matches: ['lower_back', 'back'] },
  { id: 'neck', labelEn: 'Neck', labelRu: 'Шея', matches: ['neck'] },
  { id: 'abs', labelEn: 'Abs', labelRu: 'Пресс / Кор', matches: ['abs', 'core'] },
  { id: 'glutes', labelEn: 'Glutes', labelRu: 'Ягодицы', matches: ['glutes'] },
  { id: 'hamstrings', labelEn: 'Hamstrings', labelRu: 'Бицепс бедра', matches: ['hamstrings'] },
  { id: 'quadriceps', labelEn: 'Quadriceps', labelRu: 'Квадрицепсы', matches: ['quadriceps', 'quads'] },
  { id: 'abductors', labelEn: 'Abductors', labelRu: 'Отводящие мышцы', matches: ['abductors'] },
  { id: 'adductors', labelEn: 'Adductors', labelRu: 'Приводящие мышцы', matches: ['adductors'] },
  { id: 'calves', labelEn: 'Calves', labelRu: 'Икры / Голень', matches: ['calves'] },
  { id: 'olympic', labelEn: 'Olympic', labelRu: 'Тяжелая атлетика', matches: ['olympic'] },
  { id: 'full_body', labelEn: 'Full-body', labelRu: 'Всё тело', matches: ['full_body'] },
  { id: 'other', labelEn: 'Other', labelRu: 'Другое', matches: ['other'] },
];

export const MUSCLE_LABELS: Record<string, string> = {
  chest: 'Грудь',
  front_delts: 'Передняя дельта',
  middle_delts: 'Средняя дельта',
  rear_delts: 'Задняя дельта',
  shoulders: 'Плечи',
  biceps: 'Бицепс',
  triceps: 'Трицепс',
  forearms: 'Предплечья',
  arms: 'Руки',
  lats: 'Широчайшие',
  upper_back: 'Верх спины',
  lower_back: 'Поясница',
  back: 'Спина',
  neck: 'Шея',
  abs: 'Пресс',
  core: 'Кор',
  glutes: 'Ягодицы',
  hamstrings: 'Бицепс бедра',
  quadriceps: 'Квадрицепсы',
  quads: 'Квадрицепсы',
  abductors: 'Отводящие мышцы',
  adductors: 'Приводящие мышцы',
  calves: 'Икры',
  olympic: 'Тяжелая атлетика',
  full_body: 'Всё тело',
  other: 'Другое',
};

export function matchExerciseMuscle(exerciseMuscle: string, filterId: string): boolean {
  if (filterId === 'all') return true;
  const opt = MUSCLE_OPTIONS.find((o) => o.id === filterId);
  if (!opt) return exerciseMuscle === filterId;
  return opt.matches.includes(exerciseMuscle);
}

/**
 * Определяет тип снаряда/оснащения по названию и описанию упражнения.
 */
export function getExerciseEquipment(exerciseName: string, description?: string | null): EquipmentType {
  const lower = (exerciseName + ' ' + (description || '')).toLowerCase();

  // 1. Блочные / кабель (проверяем перед остальными, если упоминается блок/кроссовер/канат)
  if (
    lower.includes('блок') ||
    lower.includes('кроссовер') ||
    lower.includes('кабель') ||
    lower.includes('канат') ||
    lower.includes('face pull') ||
    lower.includes('молитва') ||
    lower.includes('тяга блока')
  ) {
    return 'cable';
  }

  // 2. Тренажёры (станки, Смит, Хаммер, Гакк, Баттерфляй, Платформа)
  if (
    lower.includes('тренажёр') ||
    lower.includes('тренажер') ||
    lower.includes('смит') ||
    lower.includes('хаммер') ||
    lower.includes('гакк') ||
    lower.includes('платформ') ||
    lower.includes('peck-deck') ||
    lower.includes('баттерфляй') ||
    lower.includes('скотт')
  ) {
    return 'machine';
  }

  // 3. Собственный вес (турник, брусья, пол, планка, вис, ролик, гиперэкстензия)
  if (
    lower.includes('подтягивания') ||
    lower.includes('планка') ||
    lower.includes('турник') ||
    lower.includes('брусь') ||
    lower.includes('отжимания') ||
    lower.includes('в висе') ||
    lower.includes('ролик') ||
    lower.includes('колесо') ||
    lower.includes('гиперэкстензия')
  ) {
    return 'bodyweight';
  }

  // 4. Гантели
  if (
    lower.includes('гантел') ||
    lower.includes('гантели') ||
    lower.includes('гантелями') ||
    lower.includes('молот') ||
    lower.includes('арнольд') ||
    lower.includes('кубков') ||
    lower.includes('goblet') ||
    lower.includes('твист') ||
    lower.includes('выпады')
  ) {
    return 'dumbbell';
  }

  // 5. Штанга (по умолчанию или при явном указании грифа/штанги/тяги)
  if (
    lower.includes('штанги') ||
    lower.includes('штангой') ||
    lower.includes('со штангой') ||
    lower.includes('т-гриф') ||
    lower.includes('гриф') ||
    lower.includes('пендли') ||
    lower.includes('армейский') ||
    lower.includes('становая') ||
    lower.includes('мостик') ||
    lower.includes('приседания')
  ) {
    return 'barbell';
  }

  return 'barbell';
}

export function getEquipmentLabel(type: EquipmentType): string {
  const item = EQUIPMENT_OPTIONS.find((opt) => opt.id === type);
  return item ? item.label : 'Оснащение';
}

