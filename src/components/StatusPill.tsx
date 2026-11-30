import React from 'react';
import { CATEGORY_META, getAlertRule } from '../config/alertRules';
import { avatarTone, INK, SOURCE_BADGE, STATUS_STYLE, SURFACE, type RiskKey } from '../config/theme';
import { initialsOf } from '../utils/format';

export const RiskBadge: React.FC<{ level: RiskKey; compact?: boolean }> = ({ level, compact }) => {
  const st = STATUS_STYLE[level];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: compact ? '2px 8px' : '4px 10px',
        borderRadius: 999,
        fontSize: compact ? 11.5 : 12,
        fontWeight: 600,
        color: st.fg,
        background: st.bg,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: st.dot,
          flexShrink: 0,
        }}
      />
      {st.label}
    </span>
  );
};

export const RiskDotLabel: React.FC<{ level: RiskKey }> = ({ level }) => {
  const st = STATUS_STYLE[level];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        fontSize: 13,
        fontWeight: 600,
        color: INK.primary,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: st.dot,
          flexShrink: 0,
        }}
      />
      {st.label}
    </span>
  );
};

export const AlertHumanBadge: React.FC<{ code: string; severity: 'red' | 'yellow' }> = ({
  code,
  severity,
}) => {
  const rule = getAlertRule(code);
  const st = STATUS_STYLE[severity];
  return (
    <span
      title={rule.whyItMatters}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        color: st.fg,
        background: st.bg,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot, flexShrink: 0 }} />
      {rule.shortLabel}
    </span>
  );
};

/* Strictly for System / Data Health screen (never executive pages) */
export const AlertCodeBadge: React.FC<{ code: string; severity: 'red' | 'yellow' }> = ({
  code,
  severity,
}) => {
  const st = STATUS_STYLE[severity];
  return (
    <span
      className="cc-mono"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '2px 8px',
        borderRadius: 6,
        fontSize: 11.5,
        fontWeight: 600,
        color: st.fg,
        background: st.bg,
        whiteSpace: 'nowrap',
      }}
    >
      {code}
    </span>
  );
};

export const CategoryPill: React.FC<{ category: string }> = ({ category }) => {
  const meta = CATEGORY_META[category] ?? {
    label: category,
    fg: INK.secondary,
    bg: SURFACE.mutedBg,
  };
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 9px',
        borderRadius: 999,
        fontSize: 11.5,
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

export const SourceBadge: React.FC<{ source: string | null | undefined }> = ({ source }) => {
  const key = source ?? 'missing';
  const info = SOURCE_BADGE[key] ?? {
    label: key,
    fg: INK.secondary,
    bg: SURFACE.mutedBg,
    desc: key,
  };
  return (
    <span
      title={info.desc}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 9px',
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 500,
        color: info.fg,
        background: info.bg,
        whiteSpace: 'nowrap',
      }}
    >
      {info.label}
    </span>
  );
};

export const AvatarBadge: React.FC<{
  name: string | null | undefined;
  size?: number;
  title?: string;
  quiet?: boolean;
}> = ({ name, size = 26, title, quiet = false }) => {
  const tone = quiet ? { bg: '#F1F4F8', fg: '#475569' } : avatarTone(name);
  return (
    <span
      title={title ?? name ?? 'Unassigned'}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: tone.bg,
        color: tone.fg,
        fontSize: Math.max(10, Math.round(size * 0.39)),
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border: '1.5px solid #FFFFFF',
      }}
    >
      {initialsOf(name)}
    </span>
  );
};

export const BrandMark: React.FC<{
  name: string;
  hasLogo?: boolean;
  logoUrl?: string | null;
  size?: number;
}> = ({ name, hasLogo, logoUrl, size = 34 }) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const radius = Math.round(size * 0.28);

  const resolvedSrc =
    logoUrl
      ? logoUrl.startsWith('data:') || logoUrl.startsWith('http')
        ? logoUrl
        : `data:image/jpeg;base64,${logoUrl}`
      : hasLogo
        ? `/api/clients/${encodeURIComponent(name)}/logo`
        : null;

  if (resolvedSrc && !imgFailed) {
    return (
      <img
        src={resolvedSrc}
        alt={name}
        loading="lazy"
        onError={() => setImgFailed(true)}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          objectFit: 'cover',
          flexShrink: 0,
          border: '1px solid #E5E8EE',
          background: '#FFFFFF',
          display: 'block',
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: '#F4F6F8',
        color: '#334155',
        border: '1px solid #E5E8EE',
        fontSize: Math.max(11, Math.round(size * 0.36)),
        fontWeight: 650,
        letterSpacing: '-0.02em',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      {initialsOf(name)}
    </span>
  );
};

export const TargetProgressBar: React.FC<{
  pacingPct: number | null;
  riskLevel: RiskKey;
  compact?: boolean;
  quiet?: boolean;
}> = ({ pacingPct, riskLevel, compact, quiet = false }) => {
  if (pacingPct == null || !Number.isFinite(pacingPct)) {
    return <span style={{ fontSize: 12, color: INK.subtle }}>No target</span>;
  }
  const clamped = Math.max(4, Math.min(100, pacingPct));
  const displayPct = pacingPct > 999 ? '999%+' : `${Math.round(pacingPct)}%`;
  const barColor =
    pacingPct >= 100
      ? '#10B981'
      : riskLevel === 'red' || pacingPct < 75
        ? '#E5484D'
        : '#F59E0B';
  const textColor = quiet
    ? pacingPct >= 100
      ? INK.primary
      : INK.secondary
    : pacingPct >= 100
      ? '#047857'
      : riskLevel === 'red' || pacingPct < 75
        ? '#C42B30'
        : '#B45309';

  return (
    <div style={{ display: 'grid', gap: compact ? 4 : 6, minWidth: compact ? 96 : 120 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: textColor }}>
          {displayPct}
        </span>
        <span style={{ fontSize: 11.5, color: INK.subtle }}>of target</span>
      </div>
      <div style={{ height: quiet ? 4 : 6, borderRadius: 999, background: SURFACE.trackBg, overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${clamped}%`,
            borderRadius: 999,
            background: barColor,
            transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </div>
    </div>
  );
};

export const MiniRing: React.FC<{
  value: number;
  max: number;
  color: string;
  size?: number;
}> = ({ value, max, color, size = 44 }) => {
  const stroke = 3.5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const offset = circ * (1 - ratio);

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={SURFACE.trackBg} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 13,
          fontWeight: 700,
          color: INK.primary,
        }}
      >
        {value}
      </span>
    </div>
  );
};
