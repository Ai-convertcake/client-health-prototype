import React from 'react';
import { CATEGORY_META } from '../config/alertRules';
import { INK, SOURCE_BADGE, STATUS_STYLE, SURFACE, type RiskKey } from '../config/theme';

export const RiskPill: React.FC<{ level: RiskKey; compact?: boolean }> = ({ level, compact }) => {
  const st = STATUS_STYLE[level] ?? STATUS_STYLE.yellow;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: compact ? '2px 8px' : '3px 10px',
        borderRadius: 999,
        fontSize: compact ? 11.5 : 12,
        fontWeight: 600,
        lineHeight: '18px',
        whiteSpace: 'nowrap',
        color: st.fg,
        background: st.bg,
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
      {st.label}
    </span>
  );
};

export const AlertCodeBadge: React.FC<{
  code: string;
  severity: 'red' | 'yellow';
}> = ({ code, severity }) => {
  const isRed = severity === 'red';
  return (
    <span
      className="cc-mono"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 7px',
        borderRadius: 5,
        fontSize: 11,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: isRed ? '#B00000' : '#A15C00',
        background: isRed ? '#FDECEC' : '#FFF3DC',
      }}
    >
      {code}
    </span>
  );
};

export const CategoryPill: React.FC<{ category: string }> = ({ category }) => {
  const meta = CATEGORY_META[category] ?? { label: category, fg: INK.secondary, bg: SURFACE.trackBg };
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 600,
        color: meta.fg,
        background: meta.bg,
        whiteSpace: 'nowrap',
      }}
    >
      {meta.label}
    </span>
  );
};

export const SourceBadge: React.FC<{ source: string | null | undefined }> = ({ source }) => {
  const key = source || 'no_main_kpi';
  const meta = SOURCE_BADGE[key] ?? {
    label: key,
    fg: INK.muted,
    bg: SURFACE.trackBg,
    desc: '',
  };
  return (
    <span
      title={meta.desc}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '1px 7px',
        borderRadius: 5,
        fontSize: 11,
        fontWeight: 600,
        color: meta.fg,
        background: meta.bg,
        whiteSpace: 'nowrap',
      }}
    >
      {meta.label}
    </span>
  );
};

/**
 * Convert Cake OS signature progress bar:
 * Bar shows actual vs target (0..150% scale); black vertical tick at 66.7% marks 100% target.
 */
export const TargetProgressBar: React.FC<{
  pacingPct: number | null | undefined;
  riskLevel: RiskKey;
}> = ({ pacingPct, riskLevel }) => {
  if (pacingPct == null || Number.isNaN(pacingPct)) {
    return <span style={{ fontSize: 12, color: INK.faint }}>No target set</span>;
  }
  const st = STATUS_STYLE[riskLevel];
  const clamped = Math.max(0, Math.min(pacingPct, 150));
  const widthPct = (clamped / 150) * 100;
  const good = pacingPct >= 100;
  const diff = Math.abs(pacingPct - 100);
  const gapLabel = good
    ? diff < 1
      ? 'On target'
      : `Ahead by ${diff.toFixed(0)}%`
    : `Behind by ${diff.toFixed(0)}%`;

  return (
    <div style={{ display: 'grid', gap: 5 }}>
      <div
        style={{
          position: 'relative',
          display: 'block',
          height: 6,
          borderRadius: 3,
          background: SURFACE.divider,
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: `${widthPct.toFixed(1)}%`,
            borderRadius: 3,
            background: good ? '#2F8A57' : st.dot,
          }}
        />
        <span
          title="100% Target"
          style={{
            position: 'absolute',
            left: '66.7%',
            top: -4,
            bottom: -4,
            width: 2,
            background: INK.primary,
            borderRadius: 1,
          }}
        />
      </div>
      <span
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: good ? '#286343' : pacingPct >= 85 ? '#A15C00' : '#B00000',
        }}
      >
        {gapLabel}
      </span>
    </div>
  );
};
