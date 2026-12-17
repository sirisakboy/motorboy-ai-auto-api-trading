import React, { useId } from 'react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

export type MomentumDirection = 'UP' | 'DOWN' | 'FLAT';

export interface MomentumSparklineInput {
  change: number;
  symbol?: string;
  price?: number;
  high?: number;
  low?: number;
  series?: number[];
}

export function getMomentumDirection(change: number): MomentumDirection {
  if (!Number.isFinite(change) || change === 0) return 'FLAT';
  return change > 0 ? 'UP' : 'DOWN';
}

function symbolSeed(symbol = ''): number {
  let hash = 0;
  for (let i = 0; i < symbol.length; i += 1) {
    hash = (hash * 31 + symbol.charCodeAt(i)) % 997;
  }
  return (hash % 100) / 100;
}

/**
 * Builds 7 normalized [0..1] vertical trajectory values for the mini-sparkline.
 * Uses real intraday range (`high`/`low`/`price`) or supplied `series` when available,
 * and otherwise projects a clean directional momentum curve proportional to `change`.
 */
export function buildMomentumSparklinePoints({
  change,
  symbol = '',
  price,
  high,
  low,
  series,
}: MomentumSparklineInput): number[] {
  if (Array.isArray(series) && series.length >= 2) {
    const finite = series.filter((v) => Number.isFinite(v));
    if (finite.length >= 2) {
      const min = Math.min(...finite);
      const max = Math.max(...finite);
      const span = max - min;
      return span > 0 ? finite.map((v) => (v - min) / span) : finite.map(() => 0.5);
    }
  }

  const direction = getMomentumDirection(change);
  if (direction === 'FLAT') {
    return [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
  }

  const magnitude = Math.min(Math.abs(change), 12) / 12; // 0..1 normalized strength
  const amplitude = 0.28 + magnitude * 0.56; // subtle move vs steep rally/drop
  const seed = symbolSeed(symbol);
  const w1 = (seed - 0.5) * 0.14;
  const w2 = (((seed * 7) % 1) - 0.5) * 0.14;

  // Optional anchor from live intraday range (e.g. Binance 24h high/low/price)
  let endAnchor = direction === 'UP' ? 0.5 + amplitude / 2 : 0.5 - amplitude / 2;
  if (
    typeof price === 'number' &&
    typeof high === 'number' &&
    typeof low === 'number' &&
    Number.isFinite(price) &&
    Number.isFinite(high) &&
    Number.isFinite(low) &&
    high > low
  ) {
    const pos = Math.min(1, Math.max(0, (price - low) / (high - low)));
    endAnchor = direction === 'UP' ? Math.max(0.58, pos) : Math.min(0.42, pos);
  }

  const startAnchor =
    direction === 'UP'
      ? Math.max(0.08, endAnchor - amplitude)
      : Math.min(0.92, endAnchor + amplitude);

  const steps = 6;
  const pts: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const base = startAnchor + (endAnchor - startAnchor) * t;
    // Slight deterministic S-wave in middle points; endpoints stay exact
    const wave =
      i === 0 || i === steps
        ? 0
        : Math.sin(t * Math.PI * 2) * (0.07 + w1) + Math.sin(t * Math.PI) * w2;
    pts.push(Math.min(0.94, Math.max(0.06, base + wave)));
  }
  return pts;
}

const TONE: Record<
  MomentumDirection,
  { stroke: string; textClass: string; labelTh: string }
> = {
  UP: {
    stroke: '#7EE0B5',
    textClass: 'text-[#7EE0B5]',
    labelTh: 'โมเมนตัมขาขึ้น',
  },
  DOWN: {
    stroke: '#FFB86B',
    textClass: 'text-[#FFB86B]',
    labelTh: 'โมเมนตัมขาลง',
  },
  FLAT: {
    stroke: '#A7A4B8',
    textClass: 'text-[#A7A4B8]',
    labelTh: 'โมเมนตัมทรงตัว',
  },
};

export interface MomentumSparklineProps extends MomentumSparklineInput {
  width?: number;
  height?: number;
  className?: string;
}

export const MomentumSparkline: React.FC<MomentumSparklineProps> = ({
  change,
  symbol = 'asset',
  price,
  high,
  low,
  series,
  width = 42,
  height = 16,
  className = '',
}) => {
  const gradId = useId().replace(/:/g, '');
  const direction = getMomentumDirection(change);
  const tone = TONE[direction];
  const points = buildMomentumSparklinePoints({ change, symbol, price, high, low, series });

  const padX = 2;
  const padY = 2.5;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = points.map((v, idx) => {
    const x = padX + (idx / (points.length - 1)) * innerW;
    const y = padY + (1 - v) * innerH;
    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
  });

  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const last = coords[coords.length - 1];
  const areaPoints = `${coords[0].x},${height} ${linePoints} ${last.x},${height}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      data-testid={`momentum-sparkline-${symbol.toLowerCase()}`}
      data-direction={direction}
      className={`shrink-0 overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tone.stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={tone.stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline
        points={linePoints}
        stroke={tone.stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="1.9" fill={tone.stroke} />
    </svg>
  );
};

export interface MomentumDirectionIconProps {
  change: number;
  symbol?: string;
  className?: string;
}

export const MomentumDirectionIcon: React.FC<MomentumDirectionIconProps> = ({
  change,
  symbol = 'asset',
  className = 'w-3.5 h-3.5',
}) => {
  const direction = getMomentumDirection(change);
  const testId = `momentum-icon-${symbol.toLowerCase()}`;

  if (direction === 'UP') {
    return (
      <TrendingUp
        className={`${className} shrink-0`}
        aria-hidden="true"
        data-testid={testId}
        data-direction="UP"
      />
    );
  }
  if (direction === 'DOWN') {
    return (
      <TrendingDown
        className={`${className} shrink-0`}
        aria-hidden="true"
        data-testid={testId}
        data-direction="DOWN"
      />
    );
  }
  return (
    <Minus
      className={`${className} shrink-0`}
      aria-hidden="true"
      data-testid={testId}
      data-direction="FLAT"
    />
  );
};
