import { useId } from 'react';
import { toPercent } from '@/utils/jobFormat';

interface MatchRadarChartProps {
  skillScore: number | null;
  semanticScore: number | null;
  overallScore: number | null;
  matchedCount: number;
  jobSkillCount: number;
}

interface RadarAxis {
  label: string;
  value: number;
  display: string;
}

const SIZE = 280;
const CENTER = SIZE / 2;
const RADIUS = 78;

const LABEL_POSITIONS = [
  { x: CENTER, y: 14, anchor: 'middle' as const },
  { x: SIZE - 4, y: CENTER, anchor: 'end' as const },
  { x: CENTER, y: SIZE - 6, anchor: 'middle' as const },
  { x: 4, y: CENTER, anchor: 'start' as const },
];

const clamp = (value: number): number => Math.max(0, Math.min(1, value));

const point = (index: number, ratio: number): [number, number] => {
  const angle = -Math.PI / 2 + (index * Math.PI) / 2;
  return [CENTER + Math.cos(angle) * RADIUS * ratio, CENTER + Math.sin(angle) * RADIUS * ratio];
};

const toPoints = (ratios: number[]): string =>
  ratios.map((ratio, index) => point(index, ratio).join(',')).join(' ');

const percentLabel = (value: number | null): string =>
  value === null ? '—' : `${toPercent(value)}%`;

export function MatchRadarChart({
  skillScore,
  semanticScore,
  overallScore,
  matchedCount,
  jobSkillCount,
}: MatchRadarChartProps) {
  const titleId = useId();
  const coverage = jobSkillCount > 0 ? matchedCount / jobSkillCount : 0;

  const axes: RadarAxis[] = [
    { label: 'Kỹ năng', value: skillScore ?? 0, display: percentLabel(skillScore) },
    { label: 'Ngữ nghĩa', value: semanticScore ?? 0, display: percentLabel(semanticScore) },
    { label: 'Tổng hợp', value: overallScore ?? 0, display: percentLabel(overallScore) },
    {
      label: 'Độ phủ',
      value: coverage,
      display: jobSkillCount > 0 ? `${matchedCount}/${jobSkillCount}` : '—',
    },
  ];

  const shape = toPoints(axes.map((axis) => clamp(axis.value)));

  return (
    <div className="rounded-panel border border-line bg-surface-muted/40 p-3">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-labelledby={titleId}
        className="mx-auto w-full max-w-[280px]"
      >
        <title id={titleId}>Báo cáo đối sánh năng lực ứng viên</title>
        {[0.25, 0.5, 0.75, 1].map((ratio) => (
          <polygon
            key={ratio}
            points={toPoints([ratio, ratio, ratio, ratio])}
            fill="none"
            stroke="var(--color-line)"
            strokeWidth="1"
          />
        ))}
        {axes.map((axis, index) => {
          const [x, y] = point(index, 1);
          return (
            <line
              key={axis.label}
              x1={CENTER}
              y1={CENTER}
              x2={x}
              y2={y}
              stroke="var(--color-line)"
              strokeWidth="1"
            />
          );
        })}
        <polygon
          points={shape}
          fill="var(--color-primary)"
          fillOpacity="0.18"
          stroke="var(--color-primary)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {axes.map((axis, index) => {
          const [x, y] = point(index, clamp(axis.value));
          return <circle key={axis.label} cx={x} cy={y} r="3" fill="var(--color-primary)" />;
        })}
        {axes.map((axis, index) => {
          const position = LABEL_POSITIONS[index];
          return (
            <text
              key={axis.label}
              x={position.x}
              y={position.y}
              textAnchor={position.anchor}
              dominantBaseline="middle"
              fontSize="11"
              fill="var(--color-muted)"
            >
              {axis.label}
            </text>
          );
        })}
      </svg>

      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
        {axes.map((axis) => (
          <div key={axis.label} className="flex items-center justify-between gap-2">
            <dt className="text-muted">{axis.label}</dt>
            <dd className="font-semibold text-ink tabular-nums">{axis.display}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
