import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toBlob } from 'html-to-image';
import {
  Award,
  Check,
  Download,
  Dumbbell,
  Flame,
  Image as ImageIcon,
  Share2,
  TrendingUp,
  Upload,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
} from 'lucide-react';
import clsx from 'clsx';
import type { WorkoutSession, SessionSet } from '../../types';
import { useAuthStore } from '../../stores/authStore';
import { useExercises, usePrograms, useSessionsHistory } from '../../hooks/useQueries';
import { getMuscleLabel } from '../../utils/exerciseEquipment';
import { Button } from '../ui/Button';

interface WorkoutCelebrationProps {
  session: WorkoutSession;
  onDone: () => void;
  onViewDetails?: () => void;
}

type BackdropId =
  | 'matte'
  | 'bench'
  | 'sprint'
  | 'sled'
  | 'twilight'
  | 'dips'
  | 'treadmill'
  | 'bike'
  | 'ball'
  | 'custom';

interface PRInfo {
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  e1rm: number | null;
  isImprovement: boolean;
}

const PRESET_BACKDROPS: { id: Exclude<BackdropId, 'custom'>; labelRu: string; labelEn: string; img?: string }[] = [
  { id: 'matte', labelRu: 'Графит', labelEn: 'Matte' },
  { id: 'sprint', labelRu: 'Спринт', labelEn: 'Sprint', img: '/images/celebration-sprint-bw.jpg' },
  { id: 'bench', labelRu: 'Жим', labelEn: 'Bench', img: '/images/hero-bench-bw.jpg' },
  { id: 'sled', labelRu: 'Сани', labelEn: 'Sled', img: '/images/hero-sled-motion.jpg' },
  { id: 'twilight', labelRu: 'Трек', labelEn: 'Track', img: '/images/hero-twilight-run.jpg' },
  { id: 'dips', labelRu: 'Брусья', labelEn: 'Dips', img: '/images/prog-dips-bw.jpg' },
  { id: 'treadmill', labelRu: 'Дорожка', labelEn: 'Treadmill', img: '/images/prog-treadmill-bw.jpg' },
  { id: 'bike', labelRu: 'Вело', labelEn: 'Bike', img: '/images/prog-bike-bw.jpg' },
  { id: 'ball', labelRu: 'Слэмбол', labelEn: 'Ball', img: '/images/prog-ball-motion.jpg' },
];

const CARD_IDS = ['summary', 'record', 'progression', 'muscles', 'streak', 'year'] as const;
const YEAR_CELL_SIZE = 'w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 lg:w-3.5 lg:h-3.5';

/** Первой карточке всегда назначает «Трек», остальным — случайный фотофон (кроме графита). */
function createInitialCardBackdrops(): Record<string, BackdropId> {
  const pool = PRESET_BACKDROPS.filter((b) => b.img && b.id !== 'twilight');
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const initial: Record<string, BackdropId> = { summary: 'twilight' };
  const restIds = CARD_IDS.filter((id) => id !== 'summary');
  restIds.forEach((id, idx) => {
    initial[id] = pool[idx % pool.length]?.id ?? 'sprint';
  });
  return initial;
}

const CardBackdropLayer: React.FC<{ imgSrc?: string | null }> = ({ imgSrc }) =>
  imgSrc ? (
    <>
      <img
        src={imgSrc}
        alt=""
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-35 blur-[2px] scale-105"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090A0C]/75 via-[#090A0C]/60 to-[#090A0C]/90" />
    </>
  ) : (
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1A1C23] via-[#13151A] to-[#0E1014]" />
  );

export const WorkoutCelebration: React.FC<WorkoutCelebrationProps> = ({
  session,
  onDone,
  onViewDetails,
}) => {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const { user } = useAuthStore();
  const { data: history } = useSessionsHistory(0, 500);
  const { data: exercises = [] } = useExercises();
  const { data: programs = [] } = usePrograms();

  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [cardBackdrops, setCardBackdrops] = useState<Record<string, BackdropId>>(
    createInitialCardBackdrops
  );
  const [cardCustomPhotos, setCardCustomPhotos] = useState<Record<string, string>>({});
  const [showBackdropPicker, setShowBackdropPicker] = useState(false);
  const [exportStatus, setExportStatus] = useState<'idle' | 'saving' | 'saved' | 'sharing'>('idle');

  const carouselRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Определяем название тренировки из шаблона программы (если она запущена по программе)
  const workoutTitle = useMemo(() => {
    if (session.workout_id) {
      for (const p of programs) {
        const found = p.workouts?.find((w) => w.id === session.workout_id);
        if (found?.title) return found.title;
      }
    }
    return isEn ? 'STRENGTH SESSION' : 'СИЛОВАЯ ТРЕНИРОВКА';
  }, [programs, session.workout_id, isEn]);

  // Полный список завершённых сессий с гарантированным включением текущей
  const allCompletedSessions = useMemo(() => {
    const map = new Map<string, WorkoutSession>();
    for (const s of history || []) {
      if (s.is_completed) map.set(s.id, s);
    }
    map.set(session.id, { ...session, is_completed: true });
    return Array.from(map.values());
  }, [history, session]);

  // Общий порядковый номер завершённой тренировки
  const workoutNumber = useMemo(() => {
    const serverTotal = (history as { total?: number } | undefined)?.total ?? 0;
    const baseCount = Math.max(serverTotal, allCompletedSessions.length);
    return Math.max(1, baseCount);
  }, [history, allCompletedSessions.length]);

  const formatOrdinal = (n: number) => {
    if (!isEn) return `${n}-я`;
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
  };

  // Длительность тренировки
  const durationStr = useMemo(() => {
    const startMs = new Date(session.start_time).getTime();
    const endMs = session.end_time ? new Date(session.end_time).getTime() : Date.now();
    const totalMin = Math.max(1, Math.round((endMs - startMs) / 60000));
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h > 0) return isEn ? `${h} h ${m} m` : `${h} ч ${m} мин`;
    return isEn ? `${m} m` : `${m} мин`;
  }, [session.start_time, session.end_time, isEn]);

  // Агрегация упражнений в текущей сессии и поиск личных рекордов (PR)
  const { exerciseRows, prList, topPR, prExerciseIds, totalSetsCount } = useMemo(() => {
    // 1. Исторические максимумы по всем ПРЕДЫДУЩИМ тренировкам
    const prevStats: Record<
      string,
      { maxWeight: number; repsAtMax: number; maxE1RM: number }
    > = {};

    for (const past of allCompletedSessions) {
      if (past.id === session.id) continue;
      for (const s of past.sets || []) {
        if (!s.is_completed || !s.fact_weight || s.fact_weight <= 0) continue;
        const w = Number(s.fact_weight);
        const r = Number(s.fact_reps || 0);
        const e1rm = Number(s.computed_e1rm || 0);
        const cur = prevStats[s.exercise_id];
        if (!cur) {
          prevStats[s.exercise_id] = { maxWeight: w, repsAtMax: r, maxE1RM: e1rm };
        } else {
          if (w > cur.maxWeight || (w === cur.maxWeight && r > cur.repsAtMax)) {
            cur.maxWeight = w;
            cur.repsAtMax = r;
          }
          if (e1rm > cur.maxE1RM) cur.maxE1RM = e1rm;
        }
      }
    }

    // 2. Группируем подходы текущей сессии
    const grouped: Record<string, { name: string; sets: SessionSet[] }> = {};
    for (const s of session.sets || []) {
      if (!grouped[s.exercise_id]) {
        grouped[s.exercise_id] = {
          name: s.exercise_name || (isEn ? 'Exercise' : 'Упражнение'),
          sets: [],
        };
      }
      grouped[s.exercise_id].sets.push(s);
    }

    const recordsList: PRInfo[] = [];
    const prIds = new Set<string>();
    const rows = Object.entries(grouped).map(([exId, info]) => {
      const doneSets = info.sets.filter((s) => s.is_completed && (s.fact_weight || 0) > 0);
      const sourceSets = doneSets.length > 0 ? doneSets : info.sets;
      let bestW = 0;
      let bestR = 0;
      let bestE1RM = 0;

      for (const s of sourceSets) {
        const w = Number(s.fact_weight ?? s.plan_weight ?? 0);
        const r = Number(s.fact_reps ?? s.plan_reps ?? 0);
        const e1 = Number(s.computed_e1rm || 0);
        if (w > bestW || (w === bestW && r > bestR)) {
          bestW = w;
          bestR = r;
        }
        if (e1 > bestE1RM) bestE1RM = e1;
      }

      if (doneSets.length > 0 && bestW > 0) {
        const prev = prevStats[exId];
        if (!prev) {
          recordsList.push({
            exerciseId: exId,
            exerciseName: info.name,
            weight: bestW,
            reps: bestR,
            e1rm: bestE1RM > 0 ? bestE1RM : null,
            isImprovement: false,
          });
          prIds.add(exId);
        } else {
          const beatWeight = bestW > prev.maxWeight;
          const beatReps = bestW === prev.maxWeight && bestR > prev.repsAtMax;
          const beatE1RM = bestE1RM > 0 && prev.maxE1RM > 0 && bestE1RM > prev.maxE1RM;
          if (beatWeight || beatReps || beatE1RM) {
            recordsList.push({
              exerciseId: exId,
              exerciseName: info.name,
              weight: bestW,
              reps: bestR,
              e1rm: bestE1RM > 0 ? bestE1RM : null,
              isImprovement: true,
            });
            prIds.add(exId);
          }
        }
      }

      return {
        exerciseId: exId,
        name: info.name,
        setsCount: info.sets.length,
        completedCount: doneSets.length,
        bestWeight: bestW,
        bestReps: bestR,
        isPR: prIds.has(exId),
      };
    });

    // Приоритет: сначала побитый прошлый рекорд, потом максимальный вес
    recordsList.sort((a, b) => {
      if (a.isImprovement !== b.isImprovement) return a.isImprovement ? -1 : 1;
      return b.weight - a.weight;
    });

    const completedTotal = (session.sets || []).filter((s) => s.is_completed).length;

    return {
      exerciseRows: rows,
      prList: recordsList,
      topPR: recordsList[0] || null,
      prExerciseIds: prIds,
      totalSetsCount: completedTotal > 0 ? completedTotal : (session.sets || []).length,
    };
  }, [allCompletedSessions, session, isEn]);

  // Карточка «Сигнал прогрессии» (уникальная фича PeakLift)
  const progressionSummary = useMemo(() => {
    const completed = (session.sets || []).filter((s) => s.is_completed);
    const deltas = completed
      .map((s) => s.delta_rpe)
      .filter((d): d is number => d !== null && d !== undefined);
    const avgDelta =
      deltas.length > 0
        ? Math.round((deltas.reduce((a, b) => a + b, 0) / deltas.length) * 10) / 10
        : null;

    // Последний шаг изменения веса по каждому упражнению
    const byExercise = new Map<
      string,
      { name: string; current: number; next: number; diff: number }
    >();
    for (const s of completed) {
      if (
        s.fact_weight !== null &&
        s.fact_weight !== undefined &&
        s.recommended_next_weight !== null &&
        s.recommended_next_weight !== undefined
      ) {
        const diff = Math.round((s.recommended_next_weight - s.fact_weight) * 100) / 100;
        if (Math.abs(diff) >= 0.25) {
          byExercise.set(s.exercise_id, {
            name: s.exercise_name || (isEn ? 'Exercise' : 'Упражнение'),
            current: Number(s.fact_weight),
            next: Number(s.recommended_next_weight),
            diff,
          });
        }
      }
    }

    return {
      avgDelta,
      weightShifts: Array.from(byExercise.values()).slice(0, 5),
    };
  }, [session.sets, isEn]);

  // Нагрузка по мышечным группам (для карточки-заглушки силуэта мышц)
  const muscleBreakdown = useMemo(() => {
    const exMuscleMap = new Map<string, string>();
    for (const ex of exercises) {
      exMuscleMap.set(ex.id, ex.primary_muscle);
    }

    const counts: Record<string, number> = {};
    const doneSets = (session.sets || []).filter((s) => s.is_completed);
    const source = doneSets.length > 0 ? doneSets : session.sets || [];

    for (const s of source) {
      const m = exMuscleMap.get(s.exercise_id) || 'other';
      counts[m] = (counts[m] || 0) + 1;
    }

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([muscle, count]) => ({
        muscle,
        label: getMuscleLabel(muscle, i18n.language),
        count,
      }));
  }, [exercises, session.sets, i18n.language]);

  // Недельный стрик (подряд идущие недели Пн-Вс с тренировками)
  const weekStreak = useMemo(() => {
    const getMondayTs = (dateInput: string | Date) => {
      const d = new Date(dateInput);
      const day = d.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMonday);
      monday.setHours(0, 0, 0, 0);
      return monday.getTime();
    };

    const weekSet = new Set<number>();
    for (const s of allCompletedSessions) {
      weekSet.add(getMondayTs(s.start_time));
    }

    const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
    let cursor = getMondayTs(session.start_time);
    let streak = 0;
    while (weekSet.has(cursor)) {
      streak += 1;
      cursor -= ONE_WEEK_MS;
    }
    return Math.max(1, streak);
  }, [allCompletedSessions, session.start_time]);

  // Годовая сетка активности за текущий год (12 месяцев, как на 5-м скрине)
  const yearGrid = useMemo(() => {
    const targetYear = new Date(session.start_time).getFullYear();

    // Находим глобальные максимумы для пометки PR-дней
    const globalMax: Record<string, number> = {};
    for (const s of allCompletedSessions) {
      for (const st of s.sets || []) {
        if (st.is_completed && st.fact_weight && st.fact_weight > 0) {
          globalMax[st.exercise_id] = Math.max(globalMax[st.exercise_id] || 0, Number(st.fact_weight));
        }
      }
    }

    const dayStatus: Record<string, 'workout' | 'pr'> = {};
    let yearWorkouts = 0;

    for (const s of allCompletedSessions) {
      const d = new Date(s.start_time);
      if (d.getFullYear() !== targetYear) continue;
      yearWorkouts += 1;
      const key = `${targetYear}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;

      const hasSessionPR =
        (s.sets || []).some(
          (st) => st.is_completed && st.fact_weight && globalMax[st.exercise_id] && Number(st.fact_weight) >= globalMax[st.exercise_id]
        ) || s.hard_sets_count >= 6;

      if (hasSessionPR) {
        dayStatus[key] = 'pr';
      } else if (!dayStatus[key]) {
        dayStatus[key] = 'workout';
      }
    }

    const monthShortNames = isEn
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];

    const months = monthShortNames.map((label, monthIdx) => {
      const daysInMonth = new Date(targetYear, monthIdx + 1, 0).getDate();
      const firstDayOffset = (new Date(targetYear, monthIdx, 1).getDay() + 6) % 7; // Пн = 0
      const cells: Array<'empty' | 'none' | 'workout' | 'pr'> = [];
      for (let i = 0; i < firstDayOffset; i++) cells.push('empty');
      for (let day = 1; day <= daysInMonth; day++) {
        const key = `${targetYear}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        cells.push(dayStatus[key] || 'none');
      }
      return { label, cells };
    });

    return { year: targetYear, yearWorkouts, months };
  }, [allCompletedSessions, session.start_time, isEn]);

  // Список карточек карусели
  const cards = useMemo(() => {
    const list: Array<{ id: string }> = [{ id: 'summary' }];
    if (topPR) list.push({ id: 'record' });
    list.push({ id: 'progression' });
    list.push({ id: 'muscles' });
    list.push({ id: 'streak' });
    list.push({ id: 'year' });
    return list;
  }, [topPR]);

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closestIdx = 0;
    let minDist = Infinity;
    cardRefs.current.forEach((node, idx) => {
      if (!node) return;
      const nodeCenter = node.offsetLeft + node.offsetWidth / 2;
      const dist = Math.abs(center - nodeCenter);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });
    setActiveCardIndex(closestIdx);
  };

  const scrollToCard = (idx: number) => {
    const node = cardRefs.current[idx];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      setActiveCardIndex(idx);
    }
  };

  const activeCardId = cards[activeCardIndex]?.id ?? cards[0]?.id ?? 'summary';
  const activeBackdropMode: BackdropId = cardBackdrops[activeCardId] ?? 'matte';

  const getCardBackdropImg = (cardId: string): string | undefined => {
    const mode = cardBackdrops[cardId] ?? 'matte';
    if (mode === 'custom') return cardCustomPhotos[cardId];
    return PRESET_BACKDROPS.find((b) => b.id === mode)?.img;
  };

  const handleCustomPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const targetCardId = activeCardId;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const resultUrl = reader.result;
        setCardCustomPhotos((prev) => ({ ...prev, [targetCardId]: resultUrl }));
        setCardBackdrops((prev) => ({ ...prev, [targetCardId]: 'custom' }));
        setShowBackdropPicker(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const captureActiveCardBlob = async (): Promise<Blob | null> => {
    const node = cardRefs.current[activeCardIndex];
    if (!node) return null;
    return await toBlob(node, {
      pixelRatio: 2,
      backgroundColor: '#090A0C',
      cacheBust: true,
    });
  };

  const handleSaveCard = async () => {
    try {
      setExportStatus('saving');
      const blob = await captureActiveCardBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `peaklift-${cards[activeCardIndex]?.id || 'workout'}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setExportStatus('saved');
      setTimeout(() => setExportStatus('idle'), 2000);
    } catch (err) {
      console.error('Export failed', err);
      setExportStatus('idle');
    }
  };

  const handleShareCard = async () => {
    try {
      setExportStatus('sharing');
      const blob = await captureActiveCardBlob();
      if (!blob) {
        setExportStatus('idle');
        return;
      }
      const file = new File([blob], `peaklift-${cards[activeCardIndex]?.id || 'workout'}.png`, {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'PeakLift Workout',
          text: `${workoutTitle} · ${Math.round(session.total_tonnage)} ${isEn ? 'kg' : 'кг'}`,
        });
      } else {
        // Fallback на скачивание
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `peaklift-${cards[activeCardIndex]?.id || 'workout'}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      // Игнорируем отмену системного шаринга пользователем
      console.debug('Share dismissed or unsupported', err);
    } finally {
      setExportStatus('idle');
    }
  };

  const athleteHandle = user?.full_name
    ? `@${user.full_name.trim().replace(/\s+/g, '_')}`
    : '@peaklift_athlete';

  // Единый футер-брендинг внутри каждой карточки
  const CardWatermark = () => (
    <div className="relative z-10 pt-3 flex flex-col items-center text-center">
      <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-widest uppercase text-white">
        <span className="w-2 h-2 rounded-full bg-[#D4FF33]" />
        <span>PEAKLIFT</span>
      </div>
      <span className="text-[10px] text-zinc-400 font-medium mt-0.5">{athleteHandle}</span>
    </div>
  );

  return (
    <div className="space-y-4 pb-6 animate-in fade-in duration-300">
      {/* Верхняя шапка экрана поздравления */}
      <div className="flex items-start justify-between gap-3 pt-1">
        <div className="w-16" />
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-none">
            {isEn ? 'Good job!' : 'Отличная работа!'}
          </h2>
          <p className="text-xs text-zinc-400 mt-1.5 font-medium">
            {isEn
              ? `This is your ${formatOrdinal(workoutNumber)} workout`
              : `Это ваша ${formatOrdinal(workoutNumber)} тренировка`}
          </p>
        </div>
        <Button size="sm" variant="primary" onClick={onDone} className="rounded-full shrink-0 px-4">
          {isEn ? 'Done' : 'Готово'}
        </Button>
      </div>

      {/* Плашка нового рекорда сверху (показывается только при наличии PR) */}
      {topPR && (
        <button
          type="button"
          onClick={() => scrollToCard(1)}
          className="w-full text-left rounded-2xl border border-[#D4FF33]/45 bg-[#14161B] hover:border-[#D4FF33]/75 transition px-3.5 py-2.5 flex items-center gap-3 shadow-[0_6px_24px_-10px_rgba(212,255,51,0.3)] cursor-pointer"
        >
          <span className="px-2 py-0.5 rounded-lg bg-[#D4FF33]/15 border border-[#D4FF33]/35 text-[11px] font-extrabold text-[#D4FF33] shrink-0">
            PR
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white leading-tight">
              {prList.length > 1
                ? isEn
                  ? `New Personal Records (${prList.length})`
                  : `Новые личные рекорды (${prList.length})`
                : isEn
                ? 'New Personal Record'
                : 'Новый личный рекорд'}
            </div>
            <div className="text-[11px] text-zinc-400 truncate mt-0.5 tabular-nums">
              {prList.length > 1
                ? prList.map((p) => `${p.exerciseName} ${p.weight}×${p.reps}`).join(' · ')
                : `${topPR.exerciseName} · ${topPR.weight} ${isEn ? 'kg' : 'кг'} × ${topPR.reps}`}
            </div>
          </div>
          <Award className="w-4 h-4 text-[#D4FF33] shrink-0" />
        </button>
      )}

      {/* Горизонтальная свайп-карусель карточек (соседние края выглядывают сбоку) */}
      <div
        ref={carouselRef}
        onScroll={handleCarouselScroll}
        className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-3 -mx-4 px-[7%]"
      >
        {cards.map((card, idx) => (
          <div
            key={card.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className="w-[86%] sm:w-[78%] shrink-0 snap-center relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#14161B] p-5 flex flex-col justify-between min-h-[430px] shadow-2xl"
          >
            <CardBackdropLayer imgSrc={getCardBackdropImg(card.id)} />

            {/* ─── Карточка 1: Сводка тренировки ─── */}
            {card.id === 'summary' && (
              <>
                <div className="relative z-10 space-y-4">
                  <div className="text-center">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-[#D4FF33]">
                      {workoutTitle}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      {new Date(session.start_time).toLocaleDateString(isEn ? 'en-US' : 'ru-RU', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </div>
                  </div>

                  {/* 3 ключевые цифры в ряд как на 4-м скрине */}
                  <div className="grid grid-cols-3 gap-2 text-center py-2 border-y border-white/[0.08]">
                    <div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                        {isEn ? 'DURATION' : 'ВРЕМЯ'}
                      </div>
                      <div className="text-base sm:text-lg font-extrabold text-white tabular-nums mt-0.5">
                        {durationStr}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                        {isEn ? 'VOLUME' : 'ТОННАЖ'}
                      </div>
                      <div className="text-base sm:text-lg font-extrabold text-[#D4FF33] tabular-nums mt-0.5">
                        {Math.round(session.total_tonnage).toLocaleString(isEn ? 'en-US' : 'ru-RU')}{' '}
                        <span className="text-[11px] font-semibold text-zinc-300">
                          {isEn ? 'kg' : 'кг'}
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                        {isEn ? 'SETS' : 'ПОДХОДЫ'}
                      </div>
                      <div className="text-base sm:text-lg font-extrabold text-white tabular-nums mt-0.5">
                        {totalSetsCount}
                      </div>
                    </div>
                  </div>

                  {/* Компактный список упражнений */}
                  <div className="space-y-1.5 text-center pt-1">
                    {exerciseRows.slice(0, 7).map((ex) => (
                      <div
                        key={ex.exerciseId}
                        className="text-xs text-zinc-200 font-medium flex items-center justify-center gap-1.5"
                      >
                        <span className="text-zinc-400 font-bold tabular-nums">{ex.setsCount}×</span>
                        <span className="truncate max-w-[200px]">{ex.name}</span>
                        {ex.isPR && <Award className="w-3 h-3 text-[#D4FF33] shrink-0" />}
                      </div>
                    ))}
                    {exerciseRows.length > 7 && (
                      <div className="text-[11px] text-zinc-500 font-semibold">
                        +{exerciseRows.length - 7} {isEn ? 'more' : 'ещё'}
                      </div>
                    )}
                    {exerciseRows.length === 0 && (
                      <p className="text-xs text-zinc-500 py-6">
                        {isEn ? 'No exercises recorded' : 'Упражнения не добавлены'}
                      </p>
                    )}
                  </div>
                </div>
                <CardWatermark />
              </>
            )}

            {/* ─── Карточка 2: Новые личные рекорды (2-й скриншот) ─── */}
            {card.id === 'record' && topPR && (
              <>
                {prList.length === 1 ? (
                  <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="space-y-1">
                      <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#D4FF33]">
                        {isEn ? 'NEW RECORD' : 'НОВЫЙ РЕКОРД'}
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-white max-w-[230px] leading-snug">
                        {topPR.exerciseName}
                      </h3>
                    </div>

                    <div className="py-2">
                      <div className="text-5xl font-black text-white tracking-tight tabular-nums">
                        {topPR.weight}{' '}
                        <span className="text-2xl font-bold text-zinc-300">{isEn ? 'kg' : 'кг'}</span>
                      </div>
                      <div className="text-sm text-zinc-300 font-semibold mt-1 tabular-nums">
                        × {topPR.reps} {isEn ? 'reps' : 'повт.'}
                      </div>
                      {topPR.e1rm && (
                        <div className="mt-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D4FF33]/12 border border-[#D4FF33]/30 text-[11px] font-bold text-[#D4FF33] tabular-nums">
                          <TrendingUp className="w-3 h-3" />
                          <span>e1RM {Math.round(topPR.e1rm)} {isEn ? 'kg' : 'кг'}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative z-10 flex-1 flex flex-col justify-between space-y-3">
                    <div className="text-center">
                      <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#D4FF33] flex items-center justify-center gap-1.5">
                        <Award className="w-3.5 h-3.5" />
                        <span>
                          {isEn
                            ? `${prList.length} NEW RECORDS`
                            : `НОВЫЕ РЕКОРДЫ · ${prList.length}`}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 truncate">{workoutTitle}</div>
                    </div>

                    <div
                      className={clsx(
                        'my-auto flex flex-col',
                        prList.length > 4 ? 'gap-1.5' : 'gap-2'
                      )}
                    >
                      {prList.slice(0, 7).map((pr) => (
                        <div
                          key={pr.exerciseId}
                          className={clsx(
                            'rounded-2xl bg-black/35 border border-white/[0.08] flex items-center justify-between gap-2.5',
                            prList.length > 4 ? 'px-3 py-1.5' : 'px-3.5 py-2.5'
                          )}
                        >
                          <div className="min-w-0 flex-1 text-left">
                            <div className="text-xs sm:text-[13px] font-bold text-white truncate">
                              {pr.exerciseName}
                            </div>
                            {pr.e1rm && (
                              <div className="text-[10px] text-zinc-400 font-medium flex items-center gap-1 mt-0.5 tabular-nums">
                                <TrendingUp className="w-2.5 h-2.5 text-[#D4FF33]" />
                                <span>
                                  e1RM {Math.round(pr.e1rm)} {isEn ? 'kg' : 'кг'}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <span className="text-sm sm:text-base font-black text-white">
                              {pr.weight}{' '}
                              <span className="text-[11px] font-semibold text-zinc-400">
                                {isEn ? 'kg' : 'кг'}
                              </span>
                            </span>
                            <span className="text-xs font-extrabold text-[#D4FF33] ml-1.5">
                              × {pr.reps}
                            </span>
                          </div>
                        </div>
                      ))}
                      {prList.length > 7 && (
                        <div className="text-center text-[11px] font-semibold text-zinc-400 pt-0.5">
                          +{prList.length - 7} {isEn ? 'more PRs' : 'ещё'}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                <CardWatermark />
              </>
            )}

            {/* ─── Карточка 3: Сигнал прогрессии PeakLift ─── */}
            {card.id === 'progression' && (
              <>
                <div className="relative z-10 space-y-4">
                  <div className="text-center">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-[#D4FF33] flex items-center justify-center gap-1">
                      <Activity className="w-3.5 h-3.5" />
                      <span>{isEn ? 'AUTOREGULATION SIGNAL' : 'СИГНАЛ ПРОГРЕССИИ'}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {isEn ? 'Session load & weight adjustments' : 'Отклик нагрузки и новые цели веса'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-2xl bg-black/35 border border-white/[0.08] text-center">
                      <div className="text-[10px] font-bold uppercase text-zinc-400">
                        {isEn ? 'Avg ΔRPE' : 'Средний ΔRPE'}
                      </div>
                      <div className="text-xl font-extrabold text-white tabular-nums mt-0.5">
                        {progressionSummary.avgDelta !== null
                          ? `${progressionSummary.avgDelta > 0 ? '+' : ''}${progressionSummary.avgDelta}`
                          : '0.0'}
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-black/35 border border-white/[0.08] text-center">
                      <div className="text-[10px] font-bold uppercase text-zinc-400">
                        {isEn ? 'Readiness' : 'Готовность'}
                      </div>
                      <div className="text-xl font-extrabold text-[#D4FF33] tabular-nums mt-0.5">
                        {session.readiness_score ? `${session.readiness_score}/10` : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {progressionSummary.weightShifts.length > 0 ? (
                      progressionSummary.weightShifts.map((item, i) => {
                        const isUp = item.diff > 0;
                        return (
                          <div
                            key={i}
                            className="p-2.5 rounded-xl bg-black/35 border border-white/[0.07] flex items-center justify-between text-xs gap-2"
                          >
                            <span className="text-zinc-200 font-semibold truncate">{item.name}</span>
                            <span
                              className={clsx(
                                'shrink-0 font-bold tabular-nums flex items-center gap-1',
                                isUp ? 'text-[#D4FF33]' : 'text-amber-400'
                              )}
                            >
                              {isUp ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {item.current} → {item.next} {isEn ? 'kg' : 'кг'}
                              </span>
                            </span>
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-4 rounded-2xl bg-black/30 border border-white/[0.07] text-center text-xs text-zinc-400">
                        {isEn
                          ? 'Target working weights confirmed as planned.'
                          : 'Рабочие веса подтверждены точно по плану.'}
                      </div>
                    )}
                  </div>
                </div>
                <CardWatermark />
              </>
            )}

            {/* ─── Карточка 4: Заглушка силуэта мышц (3-й скриншот) ─── */}
            {card.id === 'muscles' && (
              <>
                <div className="relative z-10 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="text-center">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-white">
                      {workoutTitle}
                    </div>
                    <div className="text-[10px] text-zinc-400 uppercase tracking-wider mt-0.5">
                      {isEn ? 'Muscles Worked' : 'Задействованные мышцы'}
                    </div>
                  </div>

                  {/* Заглушка под будущий SVG-силуэт */}
                  <div className="my-auto rounded-2xl border border-dashed border-white/[0.14] bg-black/30 p-6 flex flex-col items-center justify-center text-center space-y-2.5 min-h-[175px]">
                    <div className="flex items-center gap-3 text-zinc-500">
                      <Dumbbell className="w-6 h-6 text-[#D4FF33]/80" />
                      <Sparkles className="w-5 h-5 text-zinc-400" />
                    </div>
                    <div className="text-xs font-bold text-zinc-200">
                      {isEn ? 'Muscle Heatmap Silhouette' : 'Силуэт карты мышц'}
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-[10px] font-semibold text-zinc-400">
                      {isEn ? 'Coming soon' : 'Появится позже'}
                    </span>
                  </div>

                  {/* Реальное распределение подходов по мышцам снизу как на скрине */}
                  <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] pt-1">
                    {muscleBreakdown.length > 0 ? (
                      muscleBreakdown.map((m) => (
                        <div key={m.muscle} className="flex items-center gap-1.5 text-zinc-200 font-medium">
                          <span className="w-2 h-2 rounded-full bg-[#D4FF33]" />
                          <span>{m.label}</span>
                          <span className="text-zinc-400 font-bold tabular-nums">{m.count}</span>
                        </div>
                      ))
                    ) : (
                      <span className="text-zinc-500 text-xs">—</span>
                    )}
                  </div>
                </div>
                <CardWatermark />
              </>
            )}

            {/* ─── Карточка 5: Недельный стрик (6-й скриншот) ─── */}
            {card.id === 'streak' && (
              <>
                <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-zinc-300">
                    {workoutTitle}
                  </div>

                  <div className="space-y-1 py-4">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D4FF33]">
                      <Flame className="w-3.5 h-3.5" />
                      <span>{isEn ? 'WEEK STREAK' : 'НЕДЕЛЬ ПОДРЯД'}</span>
                    </div>
                    <div className="text-7xl font-black text-white tracking-tighter tabular-nums leading-none">
                      {weekStreak}
                    </div>
                    <div className="text-xs text-zinc-400 pt-2 tabular-nums">
                      {isEn
                        ? `${allCompletedSessions.length} total workouts logged`
                        : `Всего завершено тренировок: ${allCompletedSessions.length}`}
                    </div>
                  </div>
                </div>
                <CardWatermark />
              </>
            )}

            {/* ─── Карточка 6: Точечная карта года (5-й скриншот) ─── */}
            {card.id === 'year' && (
              <>
                <div className="relative z-10 flex-1 flex flex-col justify-center">
                  <div className="w-fit max-w-full mx-auto space-y-3 md:space-y-4">
                    <div>
                      <div className="text-xl md:text-2xl font-extrabold text-white tracking-tight leading-none tabular-nums">
                        {yearGrid.year}
                      </div>
                      <div className="text-[11px] md:text-xs text-zinc-400 font-medium mt-1 tabular-nums">
                        {yearGrid.yearWorkouts} {isEn ? 'workouts' : 'трен.'}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 md:grid-cols-4 gap-x-3.5 sm:gap-x-6 md:gap-x-6 lg:gap-x-7 gap-y-2.5 md:gap-y-3.5">
                      {yearGrid.months.map((m) => (
                        <div key={m.label} className="space-y-1 md:space-y-1.5">
                          <div className="text-[9px] sm:text-[10px] md:text-[11px] font-bold text-zinc-400 leading-none">
                            {m.label}
                          </div>
                          <div className="inline-grid grid-cols-7 gap-[2px] md:gap-[3px]">
                            {m.cells.map((cell, cIdx) => {
                              if (cell === 'empty') {
                                return <span key={cIdx} className={YEAR_CELL_SIZE} />;
                              }
                              return (
                                <span
                                  key={cIdx}
                                  className={clsx(
                                    YEAR_CELL_SIZE,
                                    'rounded-[2px] md:rounded-[3px]',
                                    cell === 'pr'
                                      ? 'bg-orange-500'
                                      : cell === 'workout'
                                      ? 'bg-[#D4FF33]'
                                      : 'bg-white/[0.11]'
                                  )}
                                />
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-4 text-[10px] md:text-xs text-zinc-400 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-[3px] bg-[#D4FF33]" />
                        <span>{isEn ? 'Workout' : 'Тренировка'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-[3px] bg-orange-500" />
                        <span>{isEn ? 'PR day' : 'PR день'}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <CardWatermark />
              </>
            )}
          </div>
        ))}
      </div>

      {/* Индикаторы точек карусели */}
      <div className="flex items-center justify-center gap-1.5">
        {cards.map((c, idx) => (
          <button
            key={c.id}
            type="button"
            onClick={() => scrollToCard(idx)}
            aria-label={`Slide ${idx + 1}`}
            className={clsx(
              'h-1.5 rounded-full transition-all cursor-pointer',
              activeCardIndex === idx ? 'w-5 bg-[#D4FF33]' : 'w-1.5 bg-white/25 hover:bg-white/45'
            )}
          />
        ))}
      </div>

      {/* Всплывающий выбор фона (Backdrop) */}
      {showBackdropPicker && (
        <div className="rounded-2xl bg-[#14161B] border border-white/[0.1] p-3 flex items-center gap-2 overflow-x-auto no-scrollbar animate-in fade-in slide-in-from-bottom-2 duration-150">
          {PRESET_BACKDROPS.map((b) => {
            const isActive = activeBackdropMode === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setCardBackdrops((prev) => ({ ...prev, [activeCardId]: b.id }));
                  setShowBackdropPicker(false);
                }}
                className={clsx(
                  'shrink-0 flex flex-col items-center gap-1 cursor-pointer group',
                  isActive ? 'text-[#D4FF33]' : 'text-zinc-400'
                )}
              >
                <div
                  className={clsx(
                    'w-11 h-11 rounded-xl overflow-hidden border-2 transition',
                    isActive ? 'border-[#D4FF33]' : 'border-white/[0.1] group-hover:border-white/30'
                  )}
                >
                  {b.img ? (
                    <img src={b.img} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-[#1C1F26]" />
                  )}
                </div>
                <span className="text-[10px] font-semibold">{isEn ? b.labelEn : b.labelRu}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={clsx(
              'shrink-0 flex flex-col items-center gap-1 cursor-pointer group',
              activeBackdropMode === 'custom' ? 'text-[#D4FF33]' : 'text-zinc-400'
            )}
          >
            <div
              className={clsx(
                'w-11 h-11 rounded-xl border-2 border-dashed flex items-center justify-center bg-white/[0.04] transition',
                activeBackdropMode === 'custom'
                  ? 'border-[#D4FF33] text-[#D4FF33]'
                  : 'border-white/20 text-zinc-300 group-hover:border-white/40'
              )}
            >
              <Upload className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-semibold">{isEn ? 'Your photo' : 'Своё фото'}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleCustomPhotoUpload}
            className="hidden"
          />
        </div>
      )}

      {/* Нижняя панель действий: Фон / Поделиться / Сохранить (+ Подробнее) */}
      <div className="flex items-center justify-center gap-4 pt-1">
        <button
          type="button"
          onClick={() => setShowBackdropPicker((v) => !v)}
          className="flex flex-col items-center gap-1.5 group cursor-pointer"
        >
          <div
            className={clsx(
              'w-12 h-12 rounded-full border flex items-center justify-center transition active:scale-95',
              showBackdropPicker || activeBackdropMode !== 'matte'
                ? 'bg-[#D4FF33]/15 border-[#D4FF33] text-[#D4FF33]'
                : 'bg-[#14161B] border-white/[0.1] text-zinc-200 group-hover:border-white/25'
            )}
          >
            <ImageIcon className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-semibold text-zinc-400 group-hover:text-white">
            {isEn ? 'Backdrop' : 'Фон'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleShareCard}
          disabled={exportStatus !== 'idle'}
          className="flex flex-col items-center gap-1.5 group cursor-pointer disabled:opacity-60"
        >
          <div className="w-12 h-12 rounded-full bg-[#D4FF33] text-[#090A0C] flex items-center justify-center shadow-[0_6px_22px_-4px_rgba(212,255,51,0.45)] transition active:scale-95">
            <Share2 className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-semibold text-zinc-300 group-hover:text-white">
            {exportStatus === 'sharing'
              ? '...'
              : isEn
              ? 'Share'
              : 'Поделиться'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleSaveCard}
          disabled={exportStatus !== 'idle'}
          className="flex flex-col items-center gap-1.5 group cursor-pointer disabled:opacity-60"
        >
          <div className="w-12 h-12 rounded-full bg-[#14161B] border border-white/[0.1] text-zinc-200 group-hover:border-white/25 flex items-center justify-center transition active:scale-95">
            {exportStatus === 'saved' ? (
              <Check className="w-5 h-5 text-[#D4FF33]" />
            ) : (
              <Download className="w-5 h-5" />
            )}
          </div>
          <span className="text-[11px] font-semibold text-zinc-400 group-hover:text-white">
            {exportStatus === 'saved'
              ? isEn
                ? 'Saved'
                : 'Сохранено'
              : isEn
              ? 'Save'
              : 'Сохранить'}
          </span>
        </button>
      </div>

      {onViewDetails && (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={onViewDetails}
            className="text-xs font-semibold text-zinc-400 hover:text-[#D4FF33] underline underline-offset-4 cursor-pointer transition"
          >
            {isEn ? 'View full set-by-set table' : 'Открыть подробную таблицу подходов'}
          </button>
        </div>
      )}
    </div>
  );
};
