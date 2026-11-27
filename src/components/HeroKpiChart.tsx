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
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { ClientHealthRow, DailyKpiPoint } from '../types';
import { fmtFullDate, fmtKpiValue, fmtShortDate, fmtThb, isHigherBetter } from '../utils/format';
import { SourceBadge } from './StatusPill';

interface HeroKpiChartProps {
  health: ClientHealthRow;
  series: DailyKpiPoint[];
  seriesSource: string;
}

const RANGES = [
  { days: 7, label: '7 วัน' },
  { days: 14, label: '14 วัน' },
  { days: 30, label: '30 วัน' },
  { days: 90, label: '90 วัน' },
] as const;

export const HeroKpiChart: React.FC<HeroKpiChartProps> = ({
  health,
  series,
  seriesSource,
}) => {
  const [range, setRange] = useState<number>(30);

  const hb = isHigherBetter(health.primary_metric_type);
  const target = health.primary_target_30d;
  const st = STATUS_STYLE[health.risk_level];
  const strokeColor = health.risk_level === 'red' ? '#EB6367' : BRAND.primary;

  const validPoints = useMemo(() => {
    const sliced = series.slice(-range);
    return sliced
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
    const isGood = (v: number) => (target == null ? true : hb ? v >= target : v <= target);
    const daysOnTarget = target != null ? vals.filter(isGood).length : null;
    const periodChg = first !== 0 ? ((latest - first) / first) * 100 : null;
    const periodChgGood = periodChg == null ? true : hb ? periodChg >= 0 : periodChg <= 0;

    return {
      domain: [Math.max(0, mn - pad), mx + pad] as [number, number],
      daysOnTarget,
      periodChg,
      periodChgGood,
    };
  }, [validPoints, target, hb]);

  const headValueNum = health.primary_perf_14d ?? health.primary_perf_30d;
  const headLabel = health.primary_perf_14d != null ? 'ค่าเฉลี่ย 14 วันล่าสุด' : 'ค่าเฉลี่ย 30 วันล่าสุด';

  const headGapInfo = (() => {
    if (headValueNum == null || target == null || target === 0) return null;
    const good = hb ? headValueNum >= target : headValueNum <= target;
    const gapPct = (Math.abs(headValueNum - target) / target) * 100;
    return {
      text: `${good ? 'ดีกว่าเป้า +' : 'ต่ำกว่าเป้า -'}${gapPct.toFixed(0)}%`,
      color: good ? '#1D7A4E' : '#C83A40',
    };
  })();

  const fm = (v: number | null | undefined) =>
    fmtKpiValue(v, health.primary_metric_type, health.primary_kpi_metric);

  const gradId = `cc-kpi-grad-${health.risk_level}`;

  return (
    <section className="cc-hero-card" style={{ display: 'grid', gap: 22 }}>
      {/* Header Row: Hero KPI Metric + Reference Inline Underlined Period Tabs */}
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
              marginBottom: 6,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontWeight: 500 }}>
              Main KPI · {health.primary_kpi_metric || 'ยังไม่ได้ตั้งค่า'}
              {health.primary_platform ? ` (${health.primary_platform})` : ''} · {headLabel}
            </span>
            <SourceBadge source={health.primary_source_used || seriesSource} />
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 40,
                fontWeight: 700,
                letterSpacing: '-0.04em',
                lineHeight: 1.08,
                color: INK.primary,
              }}
            >
              {fm(headValueNum)}
            </span>
            {target != null && (
              <span style={{ fontSize: 15, color: INK.muted, whiteSpace: 'nowrap' }}>
                เป้าหมาย {fm(target)}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              gap: 16,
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
                  color: stats.periodChgGood ? '#1D7A4E' : '#C83A40',
                }}
              >
                {stats.periodChg >= 0 ? (
                  <ArrowUpRight size={15} strokeWidth={2} />
                ) : (
                  <ArrowDownRight size={15} strokeWidth={2} />
                )}
                {Math.abs(stats.periodChg).toFixed(1)}% ในช่วง {validPoints.length} วัน
              </span>
            )}
            <span style={{ fontWeight: 400, color: INK.subtle }}>
              {health.kpi_months_checked_3m > 0
                ? `ประวัติรายเดือน: พลาด ${health.kpi_months_missed_3m}/${health.kpi_months_checked_3m} เดือน`
                : 'ยังไม่มีประวัติปิดรอบรายเดือน'}
              {health.primary_data_asof ? ` · ข้อมูลถึง ${fmtShortDate(health.primary_data_asof)}` : ''}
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

      {/* Smooth Curved Spline AreaChart (Recharts — Reference Attendance Motif) */}
      {stats ? (
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', gap: 18, fontSize: 12, color: INK.muted, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: strokeColor }} />
              ค่าเฉลี่ยเคลื่อนที่ 7 วัน (7D Rolling)
            </span>
            {target != null && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span style={{ width: 14, borderTop: `2px dashed ${INK.subtle}` }} />
                เป้าหมาย ({fm(target)})
              </span>
            )}
          </div>

          <div style={{ width: '100%', height: 248 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={validPoints} margin={{ top: 10, right: 12, left: 0, bottom: 2 }}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeColor} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#F0F2F5" />
                <XAxis
                  dataKey="shortDay"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9CA3AF', fontSize: 11.5 }}
                  minTickGap={28}
                  dy={6}
                />
                <YAxis
                  domain={stats.domain}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9CA3AF', fontSize: 11.5 }}
                  width={56}
                  tickFormatter={(v) => fm(Number(v))}
                />
                {target != null && (
                  <ReferenceLine
                    y={target}
                    stroke="#9CA3AF"
                    strokeDasharray="5 5"
                    strokeWidth={1.5}
                  />
                )}
                <Tooltip
                  cursor={{ stroke: '#D1D5DB', strokeDasharray: '4 4' }}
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
                                color: good ? '#1D7A4E' : '#C83A40',
                              }}
                            >
                              {good ? 'ตามเป้า' : 'ต่ำกว่าเป้า'}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: INK.secondary }}>
                          งบวันนั้น {fmtThb(pt.spend)} · ผลลัพธ์{' '}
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
            padding: '20px 22px',
            borderRadius: 12,
            background: SURFACE.subtleBg,
            color: INK.muted,
            fontSize: 13,
          }}
        >
          ยังไม่มีข้อมูลรายวันสำหรับกราฟ Main KPI ของลูกค้ารายนี้ ({health.primary_source_used || 'ยังไม่ได้เชื่อมข้อมูล'})
        </div>
      )}

      {/* Clean 4-Column Executive Stat Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 18,
          borderTop: `1px solid ${SURFACE.divider}`,
          paddingTop: 18,
        }}
      >
        {[
          { label: 'ผลงาน 30 วัน', value: fm(health.primary_perf_30d), color: INK.primary },
          { label: 'ค่าเฉลี่ย 28 วันก่อน', value: fm(health.primary_perf_base28), color: INK.secondary },
          {
            label: 'Pacing เทียบเป้า',
            value: health.primary_pacing_pct != null ? `${health.primary_pacing_pct.toFixed(0)}%` : '—',
            color:
              health.primary_pacing_pct == null
                ? INK.subtle
                : health.primary_pacing_pct >= 100
                  ? '#1D7A4E'
                  : st.fg,
          },
          {
            label: 'วันที่ทำได้ตามเป้า',
            value: stats?.daysOnTarget != null ? `${stats.daysOnTarget} / ${validPoints.length} วัน` : '—',
            color: INK.primary,
          },
          { label: 'งบโฆษณา 30 วัน', value: fmtThb(health.spend_30d_thb, true), color: INK.primary },
          {
            label: 'งบเทียบเดือนก่อน',
            value:
              health.spend_mom_pct != null
                ? `${health.spend_mom_pct >= 0 ? '+' : ''}${health.spend_mom_pct.toFixed(1)}%`
                : '—',
            color:
              health.spend_mom_pct != null && health.spend_mom_pct < -25
                ? '#C83A40'
                : INK.primary,
          },
          {
            label: 'อายุชิ้นงานแอดล่าสุด',
            value: health.days_since_new_ad != null ? `${health.days_since_new_ad} วัน` : '—',
            color:
              health.days_since_new_ad != null && health.days_since_new_ad >= 21
                ? '#B86214'
                : INK.primary,
          },
        ].map((item) => (
          <div key={item.label} style={{ display: 'grid', gap: 3 }}>
            <span style={{ fontSize: 12, color: INK.muted }}>{item.label}</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: item.color }}>{item.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
