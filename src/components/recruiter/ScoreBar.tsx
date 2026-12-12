import { toPercent } from '@/utils/jobFormat';

/** Colour by match strength: ≥ 80% strong, 60–79% good, below 60% weak. */
export const scoreTone = (score: number): { bar: string; text: string; stroke: string } => {
  const percent = toPercent(score);
  if (percent >= 80) return { bar: 'bg-primary-strong', text: 'text-primary-strong', stroke: 'stroke-primary-strong' };
  if (percent >= 60) return { bar: 'bg-primary', text: 'text-primary', stroke: 'stroke-primary' };
  return { bar: 'bg-warning', text: 'text-warning', stroke: 'stroke-warning' };
};

export function ScoreBar({ score }: { score: number }) {
  const percent = toPercent(score);
  const tone = scoreTone(score);
  return (
    <div className="flex min-w-28 items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${percent}%` }} />
      </div>
      <span className={`w-9 text-right text-sm font-semibold tabular-nums ${tone.text}`}>{percent}%</span>
    </div>
  );
}

export function ScoreRing({ score, size = 56 }: { score: number; size?: number }) {
  const percent = toPercent(score);
  const tone = scoreTone(score);
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-surface-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className={tone.stroke}
        />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums ${tone.text}`}>
        {percent}%
      </span>
    </div>
  );
}

export function SkillChips({ matched, missing }: { matched: string[]; missing: string[] }) {
  if (matched.length === 0 && missing.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {matched.map((skill) => (
        <span key={`m-${skill}`} className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
          ✓ {skill}
        </span>
      ))}
      {missing.map((skill) => (
        <span key={`x-${skill}`} className="rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-medium text-danger">
          Thiếu {skill}
        </span>
      ))}
    </div>
  );
}
