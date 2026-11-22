// ===================== Auth Types =====================

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'athlete' | 'coach' | 'admin';
  sensitivity_k: number;
  weight_step: number;
  oauth_provider?: string;
  avatar_url?: string;
}

export interface GoogleLoginRequest {
  id_token: string;
}

export interface OAuthLoginRequest {
  provider: 'google';
  id_token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  full_name: string;
  sensitivity_k?: number;
  weight_step?: number;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UpdateUserSettingsRequest {
  full_name?: string;
  sensitivity_k?: number;
  weight_step?: number;
}

// ===================== Exercise Types =====================

export type ExerciseCategory = 'squat' | 'bench' | 'deadlift' | 'overhead_press' | 'accessory';

export type TargetMuscleGroup =
  | 'chest'
  | 'front_delts'
  | 'middle_delts'
  | 'rear_delts'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'arms'
  | 'lats'
  | 'upper_back'
  | 'lower_back'
  | 'back'
  | 'neck'
  | 'abs'
  | 'core'
  | 'glutes'
  | 'hamstrings'
  | 'quadriceps'
  | 'quads'
  | 'abductors'
  | 'adductors'
  | 'calves'
  | 'olympic'
  | 'full_body'
  | 'other'
  | string;

export interface ExerciseStatsItem {
  exercise_id: string;
  sessions_count: number;
  sets_count: number;
  max_weight?: number | null;
  best_e1rm?: number | null;
  last_performed_at?: string | null;
}

export interface ExerciseHistorySet {
  id: string;
  set_order: number;
  set_type: string;
  plan_weight: number;
  plan_reps: number;
  plan_rpe: number;
  fact_weight?: number | null;
  fact_reps?: number | null;
  fact_rpe?: number | null;
  computed_e1rm?: number | null;
  is_completed: boolean;
}

export interface ExerciseHistorySession {
  session_id: string;
  start_time: string;
  workout_title?: string | null;
  sets: ExerciseHistorySet[];
}

export interface ExerciseHistoryResponse {
  exercise_id: string;
  exercise_name: string;
  primary_muscle: string;
  category: string;
  is_compound: boolean;
  total_sessions: number;
  total_sets: number;
  max_weight?: number | null;
  best_e1rm?: number | null;
  total_tonnage: number;
  sessions: ExerciseHistorySession[];
}

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  primary_muscle: TargetMuscleGroup;
  description?: string | null;
  is_compound: boolean;
  is_custom: boolean;
  created_by_user_id?: string | null;
}

export interface ExerciseCreate {
  name: string;
  category: ExerciseCategory;
  primary_muscle: TargetMuscleGroup;
  description?: string;
  is_compound: boolean;
}

// ===================== Program Types =====================

export type PeriodizationType = 'linear' | 'dup' | 'block';

export interface WorkoutExercise {
  id: string;
  workout_id: string;
  exercise_id: string;
  exercise_name?: string;
  order_index: number;
  target_sets_count: number;
  target_reps: number;
  target_intensity_pct?: number | null;
  target_rpe: number;
  rest_seconds: number;
}

export interface WorkoutExerciseCreate {
  exercise_id: string;
  order_index?: number;
  target_sets_count: number;
  target_reps: number;
  target_intensity_pct?: number;
  target_rpe: number;
  rest_seconds: number;
}

export interface Workout {
  id: string;
  program_id: string;
  day_number: number;
  title: string;
  order_index: number;
  workout_exercises: WorkoutExercise[];
}

export interface WorkoutCreate {
  day_number: number;
  title: string;
  order_index?: number;
  exercises: WorkoutExerciseCreate[];
}

export interface Program {
  id: string;
  user_id: string;
  title: string;
  description?: string | null;
  periodization: PeriodizationType;
  microcycles_count: number;
  is_active: boolean;
  meta_params?: Record<string, any>;
  created_at: string;
  workouts?: Workout[];
}

export interface ProgramCreate {
  title: string;
  description?: string;
  periodization: PeriodizationType;
  microcycles_count: number;
  meta_params?: Record<string, any>;
  workouts: WorkoutCreate[];
}

export interface ProgramUpdate {
  title?: string;
  description?: string;
  periodization?: PeriodizationType;
  microcycles_count?: number;
  is_active?: boolean;
  meta_params?: Record<string, any>;
  workouts?: WorkoutCreate[];
}

// ===================== Session & Set Types =====================

export interface SessionSet {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_name?: string;
  set_order: number;
  set_type: 'warmup' | 'work' | 'drop' | 'failure';
  plan_weight: number;
  plan_reps: number;
  plan_rpe: number;
  fact_weight?: number | null;
  fact_reps?: number | null;
  fact_rpe?: number | null;
  fact_rir?: number | null;
  delta_rpe?: number | null;
  computed_e1rm?: number | null;
  recommended_next_weight?: number | null;
  is_completed: boolean;
  completed_at?: string | null;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  workout_id?: string | null;
  start_time: string;
  end_time?: string | null;
  is_completed: boolean;
  readiness_score?: number | null;
  total_tonnage: number;
  hard_sets_count: number;
  notes?: string | null;
  sets: SessionSet[];
}

export interface CompleteSetData {
  fact_weight: number;
  fact_reps: number;
  fact_rpe: number;
  set_type?: string;
}

export interface CompleteSetResultData {
  set_id: string;
  delta_rpe: number;
  computed_e1rm: number | null;
  recommended_next_weight: number;
  rest_timer_seconds: number;
  is_hard_set: boolean;
  deload_warning: boolean;
  feedback_message: string;
}

export interface CompleteSetResponse {
  success: boolean;
  data: CompleteSetResultData;
}

export interface SessionStartRequest {
  workout_id?: string;
}

export interface SessionFinishRequest {
  readiness_score?: number;
  notes?: string;
}

export interface SessionUpdateRequest {
  start_time?: string;
  notes?: string;
  readiness_score?: number;
}

// ===================== Analytics Types =====================

export interface E1RMDataPoint {
  date: string;
  e1rm: number;
  weight_kg: number;
  reps: number;
  rpe: number;
}

export interface E1RMTrendResponse {
  exercise_id: string;
  exercise_name: string;
  period_days: number;
  data_points: E1RMDataPoint[];
  current_e1rm: number | null;
  best_e1rm: number | null;
}

export interface MuscleGroupSets {
  muscle_group: TargetMuscleGroup;
  hard_sets: number;
  norm_min: number;
  norm_max: number;
  warning: boolean;
  warning_message?: string | null;
}

export interface HardSetsWeeklyResponse {
  week_start: string;
  week_end: string;
  muscle_groups: MuscleGroupSets[];
  total_hard_sets: number;
}

export interface FatigueStatusResponse {
  needs_deload: boolean;
  triggers: string[];
  avg_delta_rpe: number | null;
  e1rm_drop_pct: number | null;
  recommendation: string;
}
