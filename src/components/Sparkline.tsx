import React from 'react';
import { INK } from '../config/theme';

interface SparklineProps {
  values: number[];
  color: string;
  width?: number;
  height?: number;
  target?: number | null;
}

export const Sparkline: React.FC<SparklineProps> = ({
  values,
  color,
  width = 116,
  height = 28,
  target,
}) => {
  if (!values || values.length < 2) {
    return (
      <span style={{ fontSize: 11.5, color: INK.faint }}>No daily series</span>
    );
  }

  const all = target != null ? [...values, target] : values;
  const mn = Math.min(...all);
  const mx = Math.max(...all);
  const span = mx - mn || 1;
  const pad = span * 0.12;
  const lo = mn - pad;
  const hi = mx + pad;

  const toY = (v: number) => height - ((v - lo) / (hi - lo)) * height;
  const path = values
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${((i / (values.length - 1)) * width).toFixed(1)},${toY(v).toFixed(1)}`)
    .join(' ');

  const targetY = target != null ? toY(target) : null;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: 'block', overflow: 'visible' }}
      aria-hidden="true"
    >
      {targetY != null && (
        <line
          x1={0}
          x2={width}
          y1={targetY}
          y2={targetY}
          stroke={INK.faint}
          strokeWidth={1}
          strokeDasharray="3 3"
        />
      )}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
};
