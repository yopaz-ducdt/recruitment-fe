import { useQuery } from '@tanstack/react-query';
import { marketApi, marketKeys } from '@/services/marketApi';
import { Skeleton } from '@/components/ui/Skeleton';
import type { OpportunityGrowthPoint } from '@/types/market';

const WIDTH = 520;
const HEIGHT = 180;
const PAD_X = 8;
const PAD_Y = 16;

type Point = { x: number; y: number };

function buildPath(points: OpportunityGrowthPoint[]): {
  line: string;
  area: string;
  coords: Point[];
} {
  if (points.length === 0) {
    return { line: '', area: '', coords: [] };
  }

  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = points.length > 1 ? (WIDTH - PAD_X * 2) / (points.length - 1) : 0;

  const coords = points.map((point, index) => {
    const x = PAD_X + step * index;
    const y = PAD_Y + (HEIGHT - PAD_Y * 2) * (1 - (point.value - min) / span);
    return { x, y };
  });

  const line = coords
    .map((coord, index) => `${index === 0 ? 'M' : 'L'}${coord.x.toFixed(1)},${coord.y.toFixed(1)}`)
    .join(' ');

  const first = coords[0];
  const last = coords[coords.length - 1];
  const area = `${line} L${last.x.toFixed(1)},${HEIGHT} L${first.x.toFixed(1)},${HEIGHT} Z`;

  return { line, area, coords };
}

export function OpportunityGrowthChart() {
  const { data, isPending, isError } = useQuery({
    queryKey: marketKeys.opportunityGrowth(),
    queryFn: marketApi.getOpportunityGrowth,
  });

  const chart = data ? buildPath(data.points) : { line: '', area: '', coords: [] };

  return (
    <section aria-label="Tăng trưởng cơ hội việc làm" className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink-strong">
            Tăng trưởng cơ hội việc làm
          </h2>
          <p className="mt-1 text-xs text-muted">6 tháng gần nhất</p>
        </div>
        {!isPending && !isError && data && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success tabular-nums">
            <span aria-hidden="true">▲</span>
            {data.growthPercent.toFixed(1)}%
          </span>
        )}
      </div>

      <div className="mt-4 flex-1">
        {isPending && <Skeleton className="h-40 w-full" />}
        {isError && (
          <p className="py-8 text-sm text-muted">Chưa tải được dữ liệu tăng trưởng.</p>
        )}
        {!isPending && !isError && data && (
          <>
            <svg
              role="img"
              aria-label={`Tăng trưởng cơ hội việc làm ${data.growthPercent}% trong 6 tháng`}
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              preserveAspectRatio="none"
              className="h-40 w-full"
            >
              <defs>
                <linearGradient id="growth-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00b14f" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#00b14f" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map((ratio) => (
                <line
                  key={ratio}
                  x1={PAD_X}
                  x2={WIDTH - PAD_X}
                  y1={PAD_Y + (HEIGHT - PAD_Y * 2) * ratio}
                  y2={PAD_Y + (HEIGHT - PAD_Y * 2) * ratio}
                  stroke="#e9eaec"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
              ))}
              <path d={chart.area} fill="url(#growth-fill)" />
              <path
                d={chart.line}
                fill="none"
                stroke="#00b14f"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {chart.coords.map((coord, index) => (
                <circle
                  key={index}
                  cx={coord.x}
                  cy={coord.y}
                  r="3.5"
                  fill="#fff"
                  stroke="#00b14f"
                  strokeWidth="2"
                />
              ))}
            </svg>
            <div className="mt-1 flex justify-between text-xs text-muted tabular-nums">
              {data.points.map((point) => (
                <span key={point.label}>{point.label}</span>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
