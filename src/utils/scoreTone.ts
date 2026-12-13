import { toPercent } from '@/utils/jobFormat';

/** Colour by match strength: ≥ 80% strong, 60–79% good, below 60% weak. */
export const scoreTone = (score: number): { bar: string; text: string; stroke: string } => {
  const percent = toPercent(score);
  if (percent >= 80) return { bar: 'bg-primary-strong', text: 'text-primary-strong', stroke: 'stroke-primary-strong' };
  if (percent >= 60) return { bar: 'bg-primary', text: 'text-primary', stroke: 'stroke-primary' };
  return { bar: 'bg-warning', text: 'text-warning', stroke: 'stroke-warning' };
};
