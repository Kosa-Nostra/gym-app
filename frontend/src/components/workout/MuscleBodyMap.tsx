import React, { useMemo } from 'react';

interface MuscleBodyMapProps {
  /** Количество выполненных подходов по ключу TargetMuscleGroup. */
  muscleCounts: Record<string, number>;
  className?: string;
}

const UNWORKED_FILL = '#4B505E';
const BODY_BASE_FILL = '#2A2D37';
const CONTOUR_STROKE = '#14161D';

/** Возвращает янтарно-оранжевый цвет тепловой карты по числу подходов. */
export function getMuscleHeatColor(setsCount: number): string {
  if (setsCount <= 0) return UNWORKED_FILL;
  if (setsCount <= 3) return '#FBBF24';
  if (setsCount <= 6) return '#F59E0B';
  if (setsCount <= 9) return '#F97316';
  return '#EA580C';
}

const ALIAS_EXPANSIONS: Record<string, string[]> = {
  quads: ['quadriceps'],
  shoulders: ['front_delts', 'middle_delts', 'rear_delts'],
  back: ['lats', 'upper_back', 'lower_back'],
  arms: ['biceps', 'triceps', 'forearms'],
  core: ['abs', 'lower_back'],
  olympic: ['quadriceps', 'glutes', 'hamstrings', 'upper_back', 'lower_back', 'front_delts'],
  full_body: ['chest', 'lats', 'quadriceps', 'hamstrings', 'glutes', 'front_delts', 'abs'],
};

function expandMuscleHeat(rawCounts: Record<string, number>): Record<string, number> {
  const expanded: Record<string, number> = {};
  for (const [key, count] of Object.entries(rawCounts)) {
    if (!count || count <= 0) continue;
    const targets = ALIAS_EXPANSIONS[key] || [key];
    for (const target of targets) {
      expanded[target] = (expanded[target] || 0) + count;
    }
  }
  return expanded;
}

/** Атлетичный контур правой половины тела (x >= 100 в пространстве 0..200 × 0..340). */
const HALF_BODY_PATH_BODY =
  'M 100 11 ' +
  'C 111 11, 115 19, 114.5 29 ' +
  'C 114 37, 111 43, 107.5 47 ' +
  'C 109 53, 112 58, 122 61 ' +
  'C 133 63, 143 64, 150 70 ' +
  'C 156 76, 156 88, 155 97 ' +
  'C 159 106, 160 118, 159 128 ' +
  'C 164 139, 168 153, 171 171 ' +
  'C 177 177, 180 185, 178 195 ' +
  'C 176 200, 171 199, 168 195 ' +
  'C 165 189, 163 185, 160 186 ' +
  'C 159 183, 160 177, 163 173 ' +
  'C 159 156, 154 139, 148 130 ' +
  'C 144 118, 139 105, 134 96 ' +
  'C 134 109, 131 123, 126 135 ' +
  'C 127 148, 132 162, 133 177 ' +
  'C 134 198, 132 221, 127 242 ' +
  'C 130 254, 131 268, 129 282 ' +
  'C 127 296, 123 306, 122 316 ' +
  'C 125 321, 128 326, 126 330 ' +
  'C 124 333, 116 333, 113 329 ' +
  'C 112 325, 113 320, 114 316 ' +
  'C 112 303, 109 289, 108 274 ' +
  'C 108 262, 109 250, 108 242 ' +
  'C 106 222, 103.5 198, 102 175 ' +
  'L 100 174';

const HALF_BODY_FILL = `${HALF_BODY_PATH_BODY} Z`;

interface MuscleRegion {
  muscle: string;
  paths: string[];
}

const FRONT_HALF_MUSCLES: MuscleRegion[] = [
  {
    muscle: 'neck',
    paths: ['M 101 46.5 C 106 47, 109 52, 110 61 C 107 64, 104 65, 101 65 Z'],
  },
  {
    muscle: 'upper_back',
    paths: ['M 110 53 C 115 58, 123 61, 133 63.5 C 128 66.5, 118 66.5, 110 62 Z'],
  },
  {
    muscle: 'front_delts',
    paths: ['M 129 63 C 136 63.5, 142 67, 144 76 C 144 86, 140 93, 135 96 C 132 89, 130 79, 128 69 Z'],
  },
  {
    muscle: 'middle_delts',
    paths: ['M 140 65 C 148 67, 154 74, 155 84 C 155 91, 152 96, 146 97 C 144 89, 143 76, 140 65 Z'],
  },
  {
    muscle: 'chest',
    paths: ['M 101.2 66.5 C 111 66.5, 124 68.5, 132 74 C 134 82, 134 90, 131 95.5 C 123 99, 111 99, 101.2 96.5 Z'],
  },
  {
    muscle: 'lats',
    paths: ['M 132.5 95 C 135 104, 133 118, 126.5 130 C 124 123, 123 113, 125.5 101 Z'],
  },
  {
    muscle: 'biceps',
    paths: ['M 135.5 96 C 142 96.5, 148 98.5, 150 109 C 150 119, 148 126, 145.5 130 C 141 124, 138 113, 134.5 101 Z'],
  },
  {
    muscle: 'triceps',
    paths: ['M 148.5 96.5 C 154 98, 158 107, 158 118 C 158 124, 155 127.5, 150.5 128.5 C 150 119, 149.5 108, 148.5 96.5 Z'],
  },
  {
    muscle: 'forearms',
    paths: [
      'M 148 129.5 C 153 129, 158.5 130, 163 141 C 167 152, 169.5 163, 170.5 173 L 163 173.5 C 159.5 161, 154 146, 148 129.5 Z',
    ],
  },
  {
    muscle: 'abs',
    paths: [
      'M 101.2 98.5 L 114 99.5 C 115 103.5, 115 108, 113 111 L 101.2 111 Z',
      'M 101.2 112 L 113.5 112.5 C 114 116.5, 114 120.5, 112 124 L 101.2 124 Z',
      'M 101.2 125 L 112 125.5 C 112 130, 111.5 134.5, 110.5 138.5 L 101.2 138.5 Z',
      'M 101.2 139.5 L 110.5 140 C 109.5 147, 107 154, 102.5 159 L 101.2 159 Z',
      'M 115.5 101.5 C 122.5 105, 126.5 116, 125.5 133 C 124 144, 120 152, 114 157 C 111.5 148, 113 128, 115.5 101.5 Z',
    ],
  },
  {
    muscle: 'abductors',
    paths: ['M 124.5 146 C 130 155, 133 168, 132.5 182 C 129 177, 126 165, 124.5 146 Z'],
  },
  {
    muscle: 'adductors',
    paths: ['M 102.5 174 C 107.5 176, 111.5 182, 113.5 196 C 112.5 212, 109 224, 106.5 230 C 104 213, 102.5 193, 102.5 174 Z'],
  },
  {
    muscle: 'quadriceps',
    paths: [
      'M 124 174 C 131.5 184, 133 212, 127 239 C 123 239, 120.5 233, 119.5 218 C 119.5 198, 121 184, 124 174 Z',
      'M 113.5 175 C 119.5 176, 122 192, 120.5 218 C 119.5 231, 117 239, 113.5 239.5 C 111 228, 111 202, 113.5 175 Z',
      'M 112 200 C 114 218, 113.5 234, 109.5 241 C 106 234, 106.5 219, 112 200 Z',
    ],
  },
  {
    muscle: 'calves',
    paths: [
      'M 123.5 253 C 129.5 264, 130.5 282, 124 301 C 121.5 290, 121 270, 123.5 253 Z',
      'M 109.5 261 C 112.5 272, 112.5 286, 110 298 C 107.5 287, 107.5 273, 109.5 261 Z',
    ],
  },
];

const BACK_HALF_MUSCLES: MuscleRegion[] = [
  {
    muscle: 'neck',
    paths: ['M 101 44 C 106.5 44, 109.5 49, 111 58 C 107 58, 103 58, 101 58 Z'],
  },
  {
    muscle: 'upper_back',
    paths: [
      'M 101 51.5 C 110 54, 121 59, 135 64 C 129 73, 117 90, 101 112 Z',
      'M 115 73 C 125 71, 133 75, 135 86 C 132 94, 123 99, 108 103 C 109 92, 112 82, 115 73 Z',
    ],
  },
  {
    muscle: 'rear_delts',
    paths: ['M 131.5 64 C 139.5 65, 145 71, 147 81 C 147 89, 143 94.5, 137 95.5 C 134 88, 133 76, 131.5 64 Z'],
  },
  {
    muscle: 'middle_delts',
    paths: ['M 141 65 C 149 68, 154 75, 155 84 C 155 91, 151 96, 146 96.5 C 145 87, 143 75, 141 65 Z'],
  },
  {
    muscle: 'lats',
    paths: [
      'M 108 102 C 122 98, 132 91, 135.5 96 C 135.5 110, 131 124, 124 137 C 117 140, 109 138, 103.5 129 C 103.5 117, 105 109, 108 102 Z',
    ],
  },
  {
    muscle: 'lower_back',
    paths: ['M 101.2 113 C 107 115, 113.5 125, 115 138.5 C 113 147, 108 153, 101.2 153 Z'],
  },
  {
    muscle: 'triceps',
    paths: [
      'M 136 95 C 141 95.5, 145.5 104, 146.5 116 C 146.5 123.5, 144 127.5, 140 128.5 C 137.5 119, 136 107, 136 95 Z',
      'M 145.5 95 C 152.5 96, 158 104, 158 116 C 157 123.5, 154 128, 148.5 128.5 C 147.5 119, 146.5 106, 145.5 95 Z',
    ],
  },
  {
    muscle: 'forearms',
    paths: [
      'M 148 129.5 C 153.5 129, 158.5 130, 163 141 C 167 152, 169.5 163, 170.5 173 L 163 173.5 C 159.5 161, 154 146, 148 129.5 Z',
    ],
  },
  {
    muscle: 'glutes',
    paths: ['M 101.2 146 C 112 146, 124 151, 129 161 C 131 170, 129 179.5, 121.5 181.5 C 112 183.5, 104 180, 101.2 174 Z'],
  },
  {
    muscle: 'abductors',
    paths: ['M 116 140 C 124.5 143, 130 152, 132.5 166 C 128 157, 122 149, 116 140 Z'],
  },
  {
    muscle: 'adductors',
    paths: ['M 102.5 180 C 107.5 182, 110.5 190, 111.5 205 C 110.5 217, 108 225, 106 228 C 103.5 211, 102.5 195, 102.5 180 Z'],
  },
  {
    muscle: 'hamstrings',
    paths: [
      'M 109.5 181.5 C 115.5 182, 119 194, 118.5 215 C 118.5 229, 116 239, 111.5 241 C 109 226, 108.5 204, 109.5 181.5 Z',
      'M 119 181.5 C 127 183.5, 131.5 198, 129 219 C 128 231, 124.5 239, 120 241 C 118 226, 118 202, 119 181.5 Z',
    ],
  },
  {
    muscle: 'calves',
    paths: [
      'M 110.5 251 C 115.5 251, 119 262, 118.5 278 C 117.5 289, 115 296, 111.5 298 C 108.5 287, 107.5 269, 110.5 251 Z',
      'M 119 252 C 126 254, 130 265, 129 279 C 127 290, 123.5 297, 120 298 C 118 287, 118 267, 119 252 Z',
    ],
  },
];

interface HalfFigureProps {
  regions: MuscleRegion[];
  heat: Record<string, number>;
  detailLines: React.ReactNode;
  getColor?: (count: number) => string;
  strokeWidth?: number;
}

const LIME_ACTIVE_FILL = '#D4FF33';

const BodyFigure: React.FC<HalfFigureProps> = ({
  regions,
  heat,
  detailLines,
  getColor = getMuscleHeatColor,
  strokeWidth = 1,
}) => {
  const renderHalf = (sideKey: string) => (
    <>
      <path d={HALF_BODY_FILL} fill={BODY_BASE_FILL} />
      <path
        d={HALF_BODY_PATH_BODY}
        fill="none"
        stroke={CONTOUR_STROKE}
        strokeWidth={strokeWidth * 1.25}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {regions.map((region) => {
        const count = heat[region.muscle] || 0;
        const fill = getColor(count);
        const isActive = count > 0;
        return region.paths.map((d, idx) => (
          <path
            key={`${sideKey}-${region.muscle}-${idx}`}
            d={d}
            fill={fill}
            fillOpacity={isActive ? 0.96 : 1}
            stroke={CONTOUR_STROKE}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        ));
      })}
      {detailLines}
    </>
  );

  return (
    <g>
      {renderHalf('r')}
      <g transform="translate(200, 0) scale(-1, 1)">{renderHalf('l')}</g>
    </g>
  );
};

const FrontBodyGroup: React.FC<{
  heat: Record<string, number>;
  getColor?: (count: number) => string;
  strokeWidth?: number;
}> = ({ heat, getColor, strokeWidth = 1 }) => (
  <BodyFigure
    regions={FRONT_HALF_MUSCLES}
    heat={heat}
    getColor={getColor}
    strokeWidth={strokeWidth}
    detailLines={
      <g fill="none" stroke={CONTOUR_STROKE} strokeWidth={strokeWidth * 0.95} strokeOpacity="0.65">
        {/* Ключица, нижняя линия таза и коленная чашечка */}
        <path d="M 103 65.5 Q 116 63.5 128 65" />
        <path d="M 123 151 Q 113 164 103 173" />
        <ellipse cx="118" cy="247" rx="5.5" ry="6.5" />
      </g>
    }
  />
);

const BackBodyGroup: React.FC<{
  heat: Record<string, number>;
  getColor?: (count: number) => string;
  strokeWidth?: number;
}> = ({ heat, getColor, strokeWidth = 1 }) => (
  <>
    <BodyFigure
      regions={BACK_HALF_MUSCLES}
      heat={heat}
      getColor={getColor}
      strokeWidth={strokeWidth}
      detailLines={
        <g fill="none" stroke={CONTOUR_STROKE} strokeWidth={strokeWidth * 0.95} strokeOpacity="0.65">
          {/* Линия ахиллова сухожилия */}
          <path d="M 116 298 L 116 316" />
        </g>
      }
    />
    <line
      x1="100"
      y1="54"
      x2="100"
      y2="148"
      stroke={CONTOUR_STROKE}
      strokeWidth={strokeWidth * 0.95}
      strokeOpacity="0.55"
    />
  </>
);

export const MuscleBodyMap: React.FC<MuscleBodyMapProps> = ({ muscleCounts, className }) => {
  const heat = useMemo(() => expandMuscleHeat(muscleCounts), [muscleCounts]);

  return (
    <svg
      viewBox="8 4 384 334"
      className={className}
      role="img"
      aria-label="Muscle workload heatmap"
    >
      {/* Вид спереди */}
      <g transform="translate(0, 0)">
        <FrontBodyGroup heat={heat} />
      </g>

      {/* Вид сзади */}
      <g transform="translate(200, 0)">
        <BackBodyGroup heat={heat} />
      </g>
    </svg>
  );
};

interface MusclePreviewConfig {
  side: 'front' | 'back' | 'both';
  viewBox: string;
  litMuscles: string[];
}

const ALL_MAJOR_FRONT = [
  'chest',
  'front_delts',
  'middle_delts',
  'biceps',
  'forearms',
  'abs',
  'quadriceps',
  'calves',
];

const ALL_MAJOR_BOTH = [
  ...ALL_MAJOR_FRONT,
  'rear_delts',
  'triceps',
  'lats',
  'upper_back',
  'lower_back',
  'glutes',
  'hamstrings',
];

const MUSCLE_PREVIEW_CONFIG: Record<string, MusclePreviewConfig> = {
  all: { side: 'both', viewBox: '10 -12 380 380', litMuscles: ALL_MAJOR_BOTH },
  chest: { side: 'front', viewBox: '54 42 92 92', litMuscles: ['chest'] },
  front_delts: { side: 'front', viewBox: '100 46 68 68', litMuscles: ['front_delts'] },
  middle_delts: { side: 'front', viewBox: '108 48 64 64', litMuscles: ['middle_delts'] },
  rear_delts: { side: 'back', viewBox: '102 46 66 66', litMuscles: ['rear_delts'] },
  biceps: { side: 'front', viewBox: '108 72 74 74', litMuscles: ['biceps'] },
  triceps: { side: 'back', viewBox: '108 72 74 74', litMuscles: ['triceps'] },
  forearms: { side: 'front', viewBox: '122 118 74 74', litMuscles: ['forearms'] },
  lats: { side: 'back', viewBox: '48 68 104 104', litMuscles: ['lats'] },
  upper_back: { side: 'back', viewBox: '50 38 100 100', litMuscles: ['upper_back'] },
  lower_back: { side: 'back', viewBox: '58 92 84 84', litMuscles: ['lower_back'] },
  neck: { side: 'front', viewBox: '64 20 72 72', litMuscles: ['neck'] },
  abs: { side: 'front', viewBox: '56 82 88 88', litMuscles: ['abs'] },
  glutes: { side: 'back', viewBox: '56 124 88 88', litMuscles: ['glutes'] },
  hamstrings: { side: 'back', viewBox: '54 166 92 92', litMuscles: ['hamstrings'] },
  quadriceps: { side: 'front', viewBox: '54 162 92 92', litMuscles: ['quadriceps'] },
  abductors: { side: 'back', viewBox: '92 118 66 66', litMuscles: ['abductors'] },
  adductors: { side: 'front', viewBox: '60 158 80 80', litMuscles: ['adductors'] },
  calves: { side: 'back', viewBox: '54 234 92 92', litMuscles: ['calves'] },
  olympic: {
    side: 'front',
    viewBox: '-64 4 328 328',
    litMuscles: ['quadriceps', 'front_delts', 'upper_back', 'abs'],
  },
  full_body: { side: 'front', viewBox: '-64 4 328 328', litMuscles: ALL_MAJOR_FRONT },
  other: { side: 'front', viewBox: '-64 4 328 328', litMuscles: [] },
};

const getLimeFill = (count: number): string => (count > 0 ? LIME_ACTIVE_FILL : UNWORKED_FILL);

interface MusclePreviewIconProps {
  muscleId: string;
  className?: string;
}

/**
 * Компактная превью-иконка конкретной группы мышц с прицельным SVG-зумом
 * и подсветкой фирменным лаймом (#D4FF33).
 */
export const MusclePreviewIcon: React.FC<MusclePreviewIconProps> = ({ muscleId, className }) => {
  const cfg = MUSCLE_PREVIEW_CONFIG[muscleId] ?? {
    side: 'front',
    viewBox: '-64 4 328 328',
    litMuscles: [muscleId],
  };

  const heat = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of cfg.litMuscles) map[m] = 1;
    return map;
  }, [cfg.litMuscles]);

  const sw = cfg.side === 'both' || muscleId === 'olympic' || muscleId === 'full_body' || muscleId === 'other' ? 1.1 : 0.9;

  return (
    <svg
      viewBox={cfg.viewBox}
      preserveAspectRatio="xMidYMid meet"
      className={className}
      aria-hidden="true"
    >
      {cfg.side === 'front' && <FrontBodyGroup heat={heat} getColor={getLimeFill} strokeWidth={sw} />}
      {cfg.side === 'back' && <BackBodyGroup heat={heat} getColor={getLimeFill} strokeWidth={sw} />}
      {cfg.side === 'both' && (
        <>
          <g transform="translate(0, 0)">
            <FrontBodyGroup heat={heat} getColor={getLimeFill} strokeWidth={sw} />
          </g>
          <g transform="translate(200, 0)">
            <BackBodyGroup heat={heat} getColor={getLimeFill} strokeWidth={sw} />
          </g>
        </>
      )}
    </svg>
  );
};
