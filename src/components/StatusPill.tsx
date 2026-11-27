import React from 'react';
import { CATEGORY_META, getAlertRule } from '../config/alertRules';
import { INK, SOURCE_BADGE, STATUS_STYLE, SURFACE, type RiskKey } from '../config/theme';

export const RiskPill: React.FC<{ level: RiskKey; compact?: boolean }> = ({ level, compact }) => {
  const st = STATUS_STYLE[level] ?? STATUS_STYLE.yellow;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: compact ? '3px 9px' : '4px 11px',
        borderRadius: 999,
        fontSize: compact ? 11.5 : 12,
        fontWeight: 600,
        lineHeight: '16px',
        whiteSpace: 'nowrap',
        color: st.fg,
        background: st.bg,
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot, flexShrink: 0 }} />
      {st.labelTh}
    </span>
  );
};

/** Minimalist dot + human label (replaces loud pill stacks in dense lists) */
export const RiskDotLabel: React.FC<{ level: RiskKey }> = ({ level }) => {
  const st = STATUS_STYLE[level] ?? STATUS_STYLE.yellow;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        fontSize: 12.5,
        fontWeight: 600,
        color: st.fg,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: st.dot, flexShrink: 0 }} />
      {st.labelTh}
    </span>
  );
};

/** Human Thai label for an alert (no cryptic K2_FIRST90 codes on CEO surfaces) */
export const AlertHumanBadge: React.FC<{
  code: string;
  severity: 'red' | 'yellow';
  showCode?: boolean;
}> = ({ code, severity, showCode }) => {
  const isRed = severity === 'red';
  const rule = getAlertRule(code);
  return (
    <span
      title={`${rule.code}: ${rule.title}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 9px',
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: isRed ? '#C83A40' : '#B86214',
        background: isRed ? '#FDF2F2' : '#FEF6EC',
      }}
    >
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: isRed ? '#EB6367' : '#F2994A' }} />
      {showCode ? rule.code : rule.shortTh}
    </span>
  );
};

export const AlertCodeBadge = AlertHumanBadge;

export const CategoryPill: React.FC<{ category: string }> = ({ category }) => {
  const meta = CATEGORY_META[category] ?? { label: category, labelTh: category, fg: INK.secondary, bg: SURFACE.trackBg };
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 500,
        color: meta.fg,
        background: meta.bg,
        whiteSpace: 'nowrap',
      }}
    >
      {meta.labelTh}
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
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 500,
        color: meta.fg,
        background: meta.bg,
        whiteSpace: 'nowrap',
      }}
    >
      {meta.label}
    </span>
  );
};

/** Clean pill-capped progress bar (matches uploaded reference's sleek horizontal bars) */
export const TargetProgressBar: React.FC<{
  pacingPct: number | null | undefined;
  riskLevel: RiskKey;
}> = ({ pacingPct, riskLevel }) => {
  if (pacingPct == null || Number.isNaN(pacingPct)) {
    return <span style={{ fontSize: 12, color: INK.subtle }}>ยังไม่ตั้งเป้า</span>;
  }
  const clamped = Math.max(0, Math.min(pacingPct, 140));
  const widthPct = (clamped / 140) * 100;
  const good = pacingPct >= 100;
  const fill = good ? '#1677E5' : riskLevel === 'red' ? '#EB6367' : '#F2994A';
  const diff = Math.abs(pacingPct - 100);
  const gapLabel = good
    ? diff < 1
      ? 'ตามเป้า 100%'
      : `ดีกว่าเป้า +${diff.toFixed(0)}%`
    : `ต่ำกว่าเป้า -${diff.toFixed(0)}%`;

  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div
        style={{
          position: 'relative',
          height: 6,
          borderRadius: 999,
          background: SURFACE.trackBg,
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: `${widthPct.toFixed(1)}%`,
            borderRadius: 999,
            background: fill,
          }}
        />
        <span
          title="100% Target"
          style={{
            position: 'absolute',
            left: '71.4%',
            top: -3,
            bottom: -3,
            width: 2,
            background: '#111827',
            borderRadius: 2,
            opacity: 0.45,
          }}
        />
      </div>
      <span
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: good ? '#1D7A4E' : pacingPct >= 85 ? '#B86214' : '#C83A40',
        }}
      >
        {gapLabel}
      </span>
    </div>
  );
};

/** Small Circular Progress Ring (signature motif from the uploaded reference image!) */
export const MiniRing: React.FC<{
  value: number;
  max: number;
  color: string;
  size?: number;
}> = ({ value, max, color, size = 46 }) => {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  const offset = circ * (1 - ratio);

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#EEF0F4"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 13.5,
          fontWeight: 700,
          color: INK.primary,
        }}
      >
        {value}
      </span>
    </div>
  );
};
