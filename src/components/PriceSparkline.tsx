import { Line, LineChart, YAxis } from 'recharts';
import type { PricePoint, TrackStatus } from '../types';

interface PriceSparklineProps {
  history?: PricePoint[];
  status: TrackStatus;
  width?: number;
  height?: number;
}

export function PriceSparkline({
  history,
  status,
  width = 96,
  height = 32,
}: PriceSparklineProps) {
  if (!history || history.length < 2) {
    return null;
  }

  const prices = history.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const pad = Math.max(10, (max - min) * 0.12);

  const strokeColor =
    status === 'dropped' || status === 'at_target'
      ? '#10B981'
      : status === 'error'
        ? '#F59E0B'
        : '#71717A';

  return (
    <div
      className="shrink-0 pointer-events-none flex items-center justify-center"
      style={{ width, height }}
      aria-hidden="true"
    >
      <LineChart
        width={width}
        height={height}
        data={history}
        margin={{ top: 3, right: 2, bottom: 3, left: 2 }}
      >
        <YAxis domain={[min - pad, max + pad]} hide />
        <Line
          type="monotone"
          dataKey="price"
          stroke={strokeColor}
          strokeWidth={1.6}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </div>
  );
}
