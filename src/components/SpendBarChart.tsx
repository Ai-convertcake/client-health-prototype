import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BRAND, getPlatformMeta, INK, SURFACE } from '../config/theme';
import type { DailySpendPlatformRow } from '../types';
import { fmtCompact, fmtNum, fmtShortDate, fmtThb } from '../utils/format';

interface SpendBarChartProps {
  rows: DailySpendPlatformRow[];
  onSelectPlatform: (platform: string) => void;
}

type RangeKey = '7' | '14' | '30' | '12w';
type ModeKey = 'total' | 'platform';

interface Bucket {
  key: string;
  label: string;
  title: string;
  totalSpend: number;
  totalRevenue: number;
  totalResults: number;
  byPlatform: Record<string, number>;
  [platformKey: string]: unknown;
}

function startOfWeekIso(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const wd = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - wd);
  return dt.toISOString().slice(0, 10);
}

export const SpendBarChart: React.FC<SpendBarChartProps> = ({ rows, onSelectPlatform }) => {
  const [range, setRange] = useState<RangeKey>('30');
  const [mode, setMode] = useState<ModeKey>('platform');

  const platforms = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const r of rows) {
      totals[r.platform] = (totals[r.platform] || 0) + r.spend_thb;
    }
    return Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .map(([p]) => p);
  }, [rows]);

  const buckets = useMemo<Bucket[]>(() => {
    if (!rows.length) return [];
    const sortedDays = Array.from(new Set(rows.map((r) => r.day))).sort();

    if (range === '12w') {
      const map = new Map<string, Bucket>();
      for (const r of rows) {
        const wk = startOfWeekIso(r.day);
        let b = map.get(wk);
        if (!b) {
          b = {
            key: wk,
            label: fmtShortDate(wk),
            title: `Week of ${fmtShortDate(wk)}`,
            totalSpend: 0,
            totalRevenue: 0,
            totalResults: 0,
            byPlatform: {},
          };
          map.set(wk, b);
        }
        b.totalSpend += r.spend_thb;
        b.totalRevenue += r.revenue;
        b.totalResults += r.results;
        b.byPlatform[r.platform] = (b.byPlatform[r.platform] || 0) + r.spend_thb;
        b[`pl_${r.platform}`] = b.byPlatform[r.platform];
      }
      return Array.from(map.values())
        .sort((a, b) => a.key.localeCompare(b.key))
        .slice(-12);
    }

    const nDays = Number(range);
    const keepDays = new Set(sortedDays.slice(-nDays));
    const map = new Map<string, Bucket>();
    for (const d of Array.from(keepDays).sort()) {
      map.set(d, {
        key: d,
        label: fmtShortDate(d),
        title: fmtShortDate(d),
        totalSpend: 0,
        totalRevenue: 0,
        totalResults: 0,
        byPlatform: {},
      });
    }
    for (const r of rows) {
      const b = map.get(r.day);
      if (!b) continue;
      b.totalSpend += r.spend_thb;
      b.totalRevenue += r.revenue;
      b.totalResults += r.results;
      b.byPlatform[r.platform] = (b.byPlatform[r.platform] || 0) + r.spend_thb;
      b[`pl_${r.platform}`] = b.byPlatform[r.platform];
    }
    return Array.from(map.values());
  }, [rows, range]);

  if (!buckets.length) {
    return (
      <section className="cc-panel">
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Ad Spend by Platform</h3>
        <p style={{ margin: '6px 0 0', color: INK.muted, fontSize: 13 }}>
          ยังไม่พบข้อมูลการใช้งบโฆษณา Paid Media ในช่วง 84 วันที่ผ่านมา
        </p>
      </section>
    );
  }

  const totalSpend = buckets.reduce((a, b) => a + b.totalSpend, 0);
  const totalRevenue = buckets.reduce((a, b) => a + b.totalRevenue, 0);
  const totalResults = buckets.reduce((a, b) => a + b.totalResults, 0);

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
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em' }}>
            Ad Spend by Platform
          </h3>
          <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
            {range === '12w' ? '12 สัปดาห์ล่าสุด' : `${range} วันล่าสุด`} · {platforms.length} ช่องทาง
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div className="cc-inline-tabs">
            {(
              [
                ['7', '7D'],
                ['14', '14D'],
                ['30', '30D'],
                ['12w', '12W'],
              ] as [RangeKey, string][]
            ).map(([k, lbl]) => (
              <button key={k} type="button" data-active={range === k} onClick={() => setRange(k)}>
                {lbl}
              </button>
            ))}
          </div>

          <div className="cc-seg">
            <button type="button" data-active={mode === 'platform'} onClick={() => setMode('platform')}>
              By Platform
            </button>
            <button type="button" data-active={mode === 'total'} onClick={() => setMode('total')}>
              Total
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 36, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 12.5, color: INK.muted }}>Total Spend</div>
            <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15, marginTop: 2 }}>
              {fmtThb(totalSpend)}
            </div>
          </div>
          {totalRevenue > 0 ? (
            <div>
              <div style={{ fontSize: 12.5, color: INK.muted }}>Platform Revenue / GMV</div>
              <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15, marginTop: 2 }}>
                {fmtThb(totalRevenue)}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 12.5, color: INK.muted }}>Platform Results</div>
              <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15, marginTop: 2 }}>
                {fmtNum(Math.round(totalResults))}
              </div>
            </div>
          )}
        </div>

        {/* Clickable platform channel chips to open Campaign Drawer */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {platforms.map((pl) => {
            const pm = getPlatformMeta(pl);
            return (
              <button
                key={pl}
                type="button"
                className="cc-chip"
                onClick={() => onSelectPlatform(pl)}
                title={`Inspect ${pm.label} campaigns and ad sets`}
              >
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: pm.color }} />
                {pm.label}
                <ChevronRight size={12} style={{ color: INK.subtle }} />
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ width: '100%', height: 215 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={buckets}
            margin={{ top: 6, right: 6, left: 0, bottom: 2 }}
            barCategoryGap={buckets.length > 20 ? '26%' : '42%'}
          >
            <CartesianGrid vertical={false} stroke="#EEF0F4" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94A3B8', fontSize: 11.5 }}
              minTickGap={18}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94A3B8', fontSize: 11.5 }}
              width={48}
              tickFormatter={(v) => fmtCompact(Number(v))}
            />
            <Tooltip
              cursor={{ fill: 'rgba(29, 91, 245, 0.05)', radius: 8 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const b = payload[0].payload as Bucket;
                return (
                  <div
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 12,
                      boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
                      padding: '12px 14px',
                      minWidth: 195,
                      display: 'grid',
                      gap: 6,
                    }}
                  >
                    <div style={{ fontSize: 12, color: INK.muted }}>{b.title}</div>
                    <div style={{ fontSize: 15.5, fontWeight: 700, color: INK.primary }}>
                      {fmtThb(b.totalSpend)}
                    </div>
                    {Object.entries(b.byPlatform)
                      .sort((a, x) => x[1] - a[1])
                      .map(([pl, val]) => {
                        const pm = getPlatformMeta(pl);
                        return (
                          <div
                            key={pl}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: 12,
                              fontSize: 12,
                              color: INK.secondary,
                            }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ width: 7, height: 7, borderRadius: '50%', background: pm.color }} />
                              {pm.label}
                            </span>
                            <strong>{fmtThb(val)}</strong>
                          </div>
                        );
                      })}
                    {b.totalRevenue > 0 && (
                      <div
                        style={{
                          paddingTop: 6,
                          borderTop: `1px solid ${SURFACE.divider}`,
                          fontSize: 12,
                          color: INK.muted,
                        }}
                      >
                        Revenue: <strong style={{ color: INK.primary }}>{fmtThb(b.totalRevenue)}</strong>
                      </div>
                    )}
                  </div>
                );
              }}
            />
            {mode === 'total' ? (
              <Bar dataKey="totalSpend" fill={BRAND.primary} radius={[6, 6, 0, 0]} isAnimationActive={false} />
            ) : (
              platforms.map((pl, idx) => {
                const pm = getPlatformMeta(pl);
                const isTop = idx === platforms.length - 1;
                return (
                  <Bar
                    key={pl}
                    dataKey={`pl_${pl}`}
                    stackId="spend"
                    fill={pm.color}
                    radius={isTop ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                    isAnimationActive={false}
                  />
                );
              })
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
