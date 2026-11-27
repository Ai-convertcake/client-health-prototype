import React, { useMemo, useState } from 'react';
import { INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { ClientHealthRow, DailyKpiPoint } from '../types';
import { fmtFullDate, fmtKpiValue, fmtShortDate, fmtThb, isHigherBetter } from '../utils/format';
import { SourceBadge } from './StatusPill';

interface HeroKpiChartProps {
  health: ClientHealthRow;
  series: DailyKpiPoint[];
  seriesSource: string;
}

const RANGES = [7, 14, 30, 90] as const;

export const HeroKpiChart: React.FC<HeroKpiChartProps> = ({
  health,
  series,
  seriesSource,
}) => {
  const [range, setRange] = useState<number>(30);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pinIdx, setPinIdx] = useState<number | null>(null);

  const hb = isHigherBetter(health.primary_metric_type);
  const target = health.primary_target_30d;
  const st = STATUS_STYLE[health.risk_level];

  const validPoints = useMemo(() => {
    const sliced = series.slice(-range);
    return sliced.filter((p) => p.rolling7 != null && Number.isFinite(p.rolling7));
  }, [series, range]);

  const W = 640;
  const H = 220;

  const chart = useMemo(() => {
    if (validPoints.length < 2) return null;
    const vals = validPoints.map((p) => p.rolling7 as number);
    const all = target != null ? [...vals, target] : vals;
    const mn = Math.min(...all);
    const mx = Math.max(...all);
    const pad = (mx - mn) * 0.15 || Math.max(Math.abs(mx) * 0.1, 1);
    const lo = Math.max(0, mn - pad);
    const hi = mx + pad;

    const yOf = (v: number) => H - ((v - lo) / (hi - lo)) * H;
    const linePath = vals
      .map((v, i) => `${i === 0 ? 'M' : 'L'}${((i / (vals.length - 1)) * W).toFixed(1)},${yOf(v).toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L${W},${H} L0,${H} Z`;

    const first = vals[0];
    const latest = vals[vals.length - 1];
    const hiV = Math.max(...vals);
    const loV = Math.min(...vals);
    const avgV = vals.reduce((a, b) => a + b, 0) / vals.length;
    const isGood = (v: number) => (target == null ? true : hb ? v >= target : v <= target);
    const daysOnTarget = target != null ? vals.filter(isGood).length : null;
    const periodChg = first !== 0 ? ((latest - first) / first) * 100 : null;
    const periodChgGood = periodChg == null ? true : hb ? periodChg >= 0 : periodChg <= 0;

    return {
      vals,
      lo,
      hi,
      yOf,
      linePath,
      areaPath,
      first,
      latest,
      hiV,
      loV,
      avgV,
      daysOnTarget,
      periodChg,
      periodChgGood,
      isGood,
      targetY: target != null ? yOf(target) : null,
    };
  }, [validPoints, target, hb]);

  const activeIdx = hoverIdx ?? pinIdx;
  const activePoint =
    chart && activeIdx != null && activeIdx < validPoints.length
      ? validPoints[activeIdx]
      : null;

  const headValueNum = activePoint?.rolling7 ?? health.primary_perf_14d ?? health.primary_perf_30d;
  const headLabel = activePoint
    ? `7-day rolling to ${fmtShortDate(activePoint.day)}`
    : health.primary_perf_14d != null
      ? 'last 14 days (live)'
      : 'last 30 days';

  const headGapInfo = (() => {
    if (headValueNum == null || target == null || target === 0) return null;
    const good = hb ? headValueNum >= target : headValueNum <= target;
    const gapPct = (Math.abs(headValueNum - target) / target) * 100;
    return {
      text: `${good ? 'Ahead of target by ' : 'Behind target by '}${gapPct.toFixed(0)}%`,
      color: good ? '#286343' : '#B00000',
    };
  })();

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!validPoints.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const idx = Math.max(0, Math.min(validPoints.length - 1, Math.round(ratio * (validPoints.length - 1))));
    setHoverIdx(idx);
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!validPoints.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const idx = Math.max(0, Math.min(validPoints.length - 1, Math.round(ratio * (validPoints.length - 1))));
    setPinIdx((prev) => (prev === idx ? null : idx));
  };

  const fm = (v: number | null | undefined) =>
    fmtKpiValue(v, health.primary_metric_type, health.primary_kpi_metric);

  return (
    <section className="cc-hero-card" style={{ display: 'grid', gap: 20 }}>
      {/* Header row: Big Hero KPI + Range Selector */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div
            style={{
              fontSize: 13,
              color: INK.muted,
              marginBottom: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span>
              Main KPI · {health.primary_kpi_metric || 'Not configured'}
              {health.primary_platform ? ` (${health.primary_platform})` : ''} · {headLabel}
            </span>
            <SourceBadge source={health.primary_source_used || seriesSource} />
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 44,
                fontWeight: 650,
                letterSpacing: '-1.6px',
                lineHeight: 1.1,
              }}
            >
              {fm(headValueNum)}
            </span>
            {target != null && (
              <span style={{ fontSize: 16, color: INK.muted, whiteSpace: 'nowrap' }}>
                Target {fm(target)}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              gap: 16,
              marginTop: 6,
              fontSize: 13,
              fontWeight: 600,
              flexWrap: 'wrap',
            }}
          >
            {headGapInfo && (
              <span style={{ color: headGapInfo.color, whiteSpace: 'nowrap' }}>
                {headGapInfo.text}
              </span>
            )}
            {chart?.periodChg != null && (
              <span
                style={{
                  color: chart.periodChgGood ? '#286343' : '#B00000',
                  whiteSpace: 'nowrap',
                }}
              >
                {chart.periodChg >= 0 ? '↑ ' : '↓ '}
                {Math.abs(chart.periodChg).toFixed(1)}% over {validPoints.length} days
              </span>
            )}
            {health.primary_delta_pct != null && !chart && (
              <span
                style={{
                  color:
                    (hb ? health.primary_delta_pct >= 0 : health.primary_delta_pct <= 0)
                      ? '#286343'
                      : '#B00000',
                }}
              >
                {health.primary_delta_pct >= 0 ? '↑ ' : '↓ '}
                {Math.abs(health.primary_delta_pct).toFixed(1)}% vs prior 28D baseline
              </span>
            )}
          </div>

          <div style={{ fontSize: 13, color: INK.muted, marginTop: 6 }}>
            {health.kpi_months_checked_3m > 0
              ? `Closed KPI history: missed ${health.kpi_months_missed_3m} of last ${health.kpi_months_checked_3m} months`
              : 'No closed monthly KPI history recorded yet'}
            {health.primary_data_asof ? ` · Data through ${fmtShortDate(health.primary_data_asof)}` : ''}
          </div>
        </div>

        <div className="cc-seg">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              data-active={range === r}
              onClick={() => {
                setRange(r);
                setHoverIdx(null);
                setPinIdx(null);
              }}
            >
              {r}D
            </button>
          ))}
        </div>
      </div>

      {/* Interactive SVG Area + Line Chart */}
      {chart ? (
        <div>
          <div
            style={{
              display: 'flex',
              gap: '8px 16px',
              flexWrap: 'wrap',
              fontSize: 12,
              color: INK.muted,
              marginBottom: 8,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 14, height: 2, background: st.dot }} />
              Actual (7-day rolling ratio)
            </span>
            {target != null && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, borderTop: `2px dashed ${INK.muted}` }} />
                Target
              </span>
            )}
            <span style={{ marginLeft: 'auto' }}>Hover or click chart to inspect daily values</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr)', gap: 8 }}>
            {/* Y-axis labels */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                fontSize: 11,
                color: INK.muted,
                textAlign: 'right',
                height: H,
                whiteSpace: 'nowrap',
              }}
            >
              <span>{fm(chart.hi)}</span>
              <span>{fm((chart.hi + chart.lo) / 2)}</span>
              <span>{fm(chart.lo)}</span>
            </div>

            {/* Plot canvas */}
            <div
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={handleClick}
              style={{
                position: 'relative',
                height: H,
                borderBottom: `1px solid ${SURFACE.border}`,
                cursor: 'crosshair',
              }}
            >
              <svg
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  overflow: 'visible',
                  pointerEvents: 'none',
                }}
              >
                <line x1={0} x2={W} y1={0} y2={0} stroke="#f0f1ee" vectorEffect="non-scaling-stroke" />
                <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#f0f1ee" vectorEffect="non-scaling-stroke" />
                <path d={chart.areaPath} fill={st.bg} opacity={0.75} />
                {chart.targetY != null && (
                  <line
                    x1={0}
                    x2={W}
                    y1={chart.targetY}
                    y2={chart.targetY}
                    stroke={INK.muted}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                <path
                  d={chart.linePath}
                  fill="none"
                  stroke={st.dot}
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {chart.targetY != null && target != null && (
                <span
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: `${Math.max(8, Math.min(92, (chart.targetY / H) * 100))}%`,
                    transform: 'translateY(-120%)',
                    fontSize: 11,
                    fontWeight: 600,
                    background: '#fff',
                    padding: '0 4px',
                    color: INK.secondary,
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  Target {fm(target)}
                </span>
              )}

              {activePoint && activeIdx != null && (
                <>
                  {(() => {
                    const xPct = (activeIdx / (validPoints.length - 1)) * 100;
                    const yPct = (chart.yOf(activePoint.rolling7 as number) / H) * 100;
                    const tipLeft = Math.min(84, Math.max(16, xPct));
                    const good = chart.isGood(activePoint.rolling7 as number);
                    return (
                      <>
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: `${xPct}%`,
                            borderLeft: `1px dashed ${INK.muted}`,
                            pointerEvents: 'none',
                          }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            left: `${xPct}%`,
                            top: `${yPct}%`,
                            width: 12,
                            height: 12,
                            margin: '-6px 0 0 -6px',
                            borderRadius: '50%',
                            background: st.dot,
                            border: '2px solid #fff',
                            boxShadow: `0 0 0 1px ${st.dot}`,
                            pointerEvents: 'none',
                          }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            top: 'calc(100% + 8px)',
                            left: `${tipLeft}%`,
                            transform: 'translateX(-50%)',
                            zIndex: 5,
                            background: '#fff',
                            border: `1px solid ${SURFACE.border}`,
                            borderRadius: 8,
                            boxShadow: '0 4px 14px rgba(32,37,34,.12)',
                            padding: '8px 12px',
                            whiteSpace: 'nowrap',
                            pointerEvents: 'none',
                            display: 'grid',
                            gap: 2,
                          }}
                        >
                          <span style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                            <strong style={{ fontSize: 15, fontWeight: 650 }}>
                              {fm(activePoint.rolling7)}
                            </strong>
                            <span style={{ fontSize: 12, color: INK.muted }}>
                              {fmtFullDate(activePoint.day)}
                            </span>
                          </span>
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 600,
                              color: good ? '#286343' : '#B00000',
                            }}
                          >
                            Day spend {fmtThb(activePoint.spend)} · Day value {activePoint.value.toLocaleString('en-US', { maximumFractionDigits: 1 })}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </>
              )}
            </div>

            <span />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                color: INK.muted,
                paddingTop: 6,
                whiteSpace: 'nowrap',
              }}
            >
              <span>{fmtShortDate(validPoints[0].day)}</span>
              <span>{fmtShortDate(validPoints[Math.floor(validPoints.length / 2)].day)}</span>
              <span>{fmtShortDate(validPoints[validPoints.length - 1].day)}</span>
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            padding: '18px 20px',
            borderRadius: 10,
            background: SURFACE.pageBg,
            border: `1px dashed ${SURFACE.border}`,
            color: INK.muted,
            fontSize: 13,
          }}
        >
          Daily rolling chart is not available for this client’s primary KPI yet (
          <strong>{health.primary_source_used || 'unconfigured'}</strong>). Check{' '}
          <strong>Data Directory</strong> if this client’s Datalink Google Sheet still needs sharing access.
        </div>
      )}

      {/* 3-Column Summary Stat Grid (Convert Cake OS signature footer) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0 32px',
          borderTop: `1px solid ${SURFACE.divider}`,
          paddingTop: 12,
        }}
      >
        {[
          { label: '30D Performance', value: fm(health.primary_perf_30d), color: INK.primary },
          { label: '14D Performance', value: fm(health.primary_perf_14d), color: INK.primary },
          { label: 'Prior 28D Baseline', value: fm(health.primary_perf_base28), color: INK.primary },
          { label: 'Target (30D)', value: fm(target), color: INK.primary },
          {
            label: 'Pacing vs Target',
            value: health.primary_pacing_pct != null ? `${health.primary_pacing_pct.toFixed(0)}%` : '—',
            color:
              health.primary_pacing_pct == null
                ? INK.muted
                : health.primary_pacing_pct >= 100
                  ? '#286343'
                  : health.primary_pacing_pct >= 85
                    ? '#A15C00'
                    : '#B00000',
          },
          {
            label: 'Days on Target',
            value:
              chart?.daysOnTarget != null
                ? `${chart.daysOnTarget} of ${validPoints.length}`
                : '—',
            color:
              chart?.daysOnTarget != null && chart.daysOnTarget >= validPoints.length / 2
                ? '#286343'
                : INK.primary,
          },
          { label: '30D Spend', value: fmtThb(health.spend_30d_thb), color: INK.primary },
          {
            label: 'MoM Spend Change',
            value:
              health.spend_mom_pct != null
                ? `${health.spend_mom_pct >= 0 ? '+' : ''}${health.spend_mom_pct.toFixed(1)}%`
                : '—',
            color:
              health.spend_mom_pct != null && health.spend_mom_pct < -25 ? '#B00000' : INK.primary,
          },
          {
            label: 'Creative Freshness',
            value:
              health.days_since_new_ad != null ? `${health.days_since_new_ad}d since new ad` : '—',
            color:
              health.days_since_new_ad != null && health.days_since_new_ad >= 30
                ? '#A15C00'
                : INK.primary,
          },
        ].map((s) => (
          <div
            key={s.label}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              padding: '7px 0',
              fontSize: 13,
            }}
          >
            <span style={{ color: INK.muted }}>{s.label}</span>
            <span style={{ fontWeight: 600, color: s.color, whiteSpace: 'nowrap' }}>{s.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
