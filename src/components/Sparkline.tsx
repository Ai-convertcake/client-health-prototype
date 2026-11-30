import React from 'react';
import { INK } from '../config/theme';

interface SparklineProps {
  values: number[];
  target?: number | null;
  color?: string;
  width?: number;
  height?: number;
  fill?: boolean;
}

export const Sparkline: React.FC<SparklineProps> = ({
  values,
  target,
  color = '#1D5BF5',
  width = 88,
  height = 24,
  fill = false,
}) => {
  const gradId = React.useId();

  if (!values || values.length < 2) {
    return (
      <div
        style={{
          width,
          height,
          display: 'flex',
          alignItems: 'center',
          color: INK.faint,
          fontSize: 12,
        }}
      >
        —
      </div>
    );
  }

  const hasTarget = target != null && Number.isFinite(target);
  const allVals = hasTarget ? [...values, target] : values;
  const min = Math.min(...allVals);
  const max = Math.max(...allVals);
  const span = max - min || 1;
  const padX = 2;
  const padY = 3;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const stepX = innerW / Math.max(1, values.length - 1);

  const yOf = (v: number) => padY + innerH - ((v - min) / span) * innerH;

  const pts = values.map((v, idx) => [padX + idx * stepX, yOf(v)] as const);
  const targetY = hasTarget ? yOf(target) : null;

  // Smooth cubic bezier path
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 1) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = ((x0 + x1) / 2).toFixed(1);
    d += ` C ${cx} ${y0.toFixed(1)}, ${cx} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }

  const last = pts[pts.length - 1];
  const areaD = `${d} L ${last[0].toFixed(1)} ${(height - 1).toFixed(1)} L ${pts[0][0].toFixed(1)} ${(height - 1).toFixed(1)} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {fill && (
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
      )}
      {targetY != null && (
        <line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="#94A3B8"
          strokeWidth={1}
          strokeDasharray="2.5 2.5"
        />
      )}
      {fill && <path d={areaD} fill={`url(#${gradId})`} />}
      <path d={d} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={2} fill={color} />
    </svg>
  );
};
