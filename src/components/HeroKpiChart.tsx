import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BRAND, INK } from '../config/theme';
import type { ClientHealthRow, DailyKpiPoint } from '../types';
import { fmtFullDate, fmtKpiValue, fmtShortDate, fmtThb, isHigherBetter } from '../utils/format';
import { SourceBadge } from './StatusPill';

interface HeroKpiChartProps {
  health: ClientHealthRow;
  series: DailyKpiPoint[];
  seriesSource: string;
}

const RANGES = [
  { days: 7, label: '7D' },
  { days: 14, label: '14D' },
  { days: 30, label: '30D' },
  { days: 90, label: '90D' },
] as const;

export const HeroKpiChart: React.FC<HeroKpiChartProps> = ({
  health,
  series,
  seriesSource,
}) => {
  const [range, setRange] = useState<number>(30);

  const hb = isHigherBetter(health.primary_metric_type);
  const target = health.primary_target_30d;
  const strokeColor = health.risk_level === 'red' ? '#E5484D' : BRAND.primary;

  const validPoints = useMemo(() => {
    return series
      .slice(-range)
      .filter((p) => p.rolling7 != null && Number.isFinite(p.rolling7))
      .map((p) => ({
        ...p,
        val: p.rolling7 as number,
        shortDay: fmtShortDate(p.day),
      }));
  }, [series, range]);

  const stats = useMemo(() => {
    if (validPoints.length < 2) return null;
    const vals = validPoints.map((p) => p.val);
    const first = vals[0];
    const latest = vals[vals.length - 1];
    const all = target != null ? [...vals, target] : vals;
    const mn = Math.min(...all);
    const mx = Math.max(...all);
    const pad = (mx - mn) * 0.16 || Math.max(Math.abs(mx) * 0.1, 1);
    const periodChg = first !== 0 ? ((latest - first) / first) * 100 : null;
    const periodChgGood = periodChg == null ? true : hb ? periodChg >= 0 : periodChg <= 0;

    return {
      domain: [Math.max(0, mn - pad), mx + pad] as [number, number],
      periodChg,
      periodChgGood,
    };
  }, [validPoints, target, hb]);

  const headValueNum = health.primary_perf_14d ?? health.primary_perf_30d;
  const headLabel = health.primary_perf_14d != null ? '14-day average' : '30-day average';

  const headGapInfo = (() => {
    if (headValueNum == null || target == null || target === 0) return null;
    const good = hb ? headValueNum >= target : headValueNum <= target;
    const gapPct = (Math.abs(headValueNum - target) / target) * 100;
    return {
      text: `${good ? '+' : '-'}${gapPct.toFixed(0)}% vs target`,
      color: good ? '#047857' : '#C42B30',
    };
  })();

  const fm = (v: number | null | undefined) =>
    fmtKpiValue(v, health.primary_metric_type, health.primary_kpi_metric);

  const gradId = `cc-kpi-grad-${health.risk_level}`;

  return (
    <section className="cc-panel" style={{ display: 'grid', gap: 20 }}>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: INK.muted }}>
              Primary KPI · {health.primary_kpi_metric || 'Not configured'}
              {health.primary_platform ? ` (${health.primary_platform})` : ''} · {headLabel}
            </span>
            <SourceBadge source={health.primary_source_used || seriesSource} />
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 38,
                fontWeight: 700,
                letterSpacing: '-0.04em',
                lineHeight: 1.08,
                color: INK.primary,
              }}
            >
              {fm(headValueNum)}
            </span>
            {target != null && (
              <span style={{ fontSize: 14.5, color: INK.muted, whiteSpace: 'nowrap' }}>
                Target {fm(target)}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              gap: 14,
              marginTop: 8,
              fontSize: 13,
              fontWeight: 600,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            {headGapInfo && <span style={{ color: headGapInfo.color }}>{headGapInfo.text}</span>}
            {stats?.periodChg != null && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  color: stats.periodChgGood ? '#047857' : '#C42B30',
                }}
              >
                {stats.periodChg >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {Math.abs(stats.periodChg).toFixed(1)}% over {validPoints.length}d
              </span>
            )}
            <span style={{ fontWeight: 400, color: INK.subtle }}>
              {health.kpi_months_checked_3m > 0
                ? `พลาดเป้า ${health.kpi_months_missed_3m}/${health.kpi_months_checked_3m} เดือนล่าสุด`
                : 'ยังไม่มีประวัติผลรายเดือนที่ปิดรอบ'}
              {health.primary_data_asof ? ` · อัปเดต ${fmtShortDate(health.primary_data_asof)}` : ''}
            </span>
          </div>
        </div>

        <div className="cc-inline-tabs">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              data-active={range === r.days}
              onClick={() => setRange(r.days)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {stats ? (
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', gap: 18, fontSize: 12, color: INK.muted, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: strokeColor }} />
              7-day rolling KPI
            </span>
            {target != null && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span style={{ width: 14, borderTop: `2px dashed ${INK.subtle}` }} />
                Target ({fm(target)})
              </span>
            )}
          </div>

          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={validPoints} margin={{ top: 10, right: 12, left: 0, bottom: 2 }}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeColor} stopOpacity={0.16} />
                    <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#EEF0F4" />
                <XAxis
                  dataKey="shortDay"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11.5 }}
                  minTickGap={28}
                  dy={6}
                />
                <YAxis
                  domain={stats.domain}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11.5 }}
                  width={56}
                  tickFormatter={(v) => fm(Number(v))}
                />
                {target != null && (
                  <ReferenceLine y={target} stroke="#94A3B8" strokeDasharray="5 5" strokeWidth={1.5} />
                )}
                <Tooltip
                  cursor={{ stroke: '#CBD5E1', strokeDasharray: '4 4' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as DailyKpiPoint & { val: number };
                    const good = target == null ? true : hb ? pt.val >= target : pt.val <= target;
                    return (
                      <div
                        style={{
                          background: '#FFFFFF',
                          borderRadius: 12,
                          boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
                          padding: '10px 14px',
                          display: 'grid',
                          gap: 4,
                        }}
                      >
                        <div style={{ fontSize: 12, color: INK.muted }}>{fmtFullDate(pt.day)}</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                          <strong style={{ fontSize: 16, fontWeight: 700, color: INK.primary }}>
                            {fm(pt.val)}
                          </strong>
                          {target != null && (
                            <span
                              style={{
                                fontSize: 11.5,
                                fontWeight: 600,
                                color: good ? '#047857' : '#C42B30',
                              }}
                            >
                              {good ? 'On target' : 'Behind target'}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: INK.secondary }}>
                          Daily spend {fmtThb(pt.spend)} · Outcome{' '}
                          {pt.value.toLocaleString('en-US', { maximumFractionDigits: 1 })}
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="val"
                  stroke={strokeColor}
                  strokeWidth={2.4}
                  fill={`url(#${gradId})`}
                  activeDot={{ r: 5, fill: strokeColor, stroke: '#FFFFFF', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div
          style={{
            padding: '20px 18px',
            borderRadius: 12,
            background: '#F8FAFC',
            fontSize: 13,
            color: INK.muted,
          }}
        >
          ยังไม่มีแนวโน้ม KPI รายวันสำหรับบัญชีนี้ (ดูค่าสรุปด้านบนได้จาก KPI Tracker)
        </div>
      )}
    </section>
  );
};
