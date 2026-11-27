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
import { fmtCompact, fmtNum, fmtShortDate } from '../utils/format';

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
  range: string;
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
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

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
    const isWeekly = range === '12w';

    if (isWeekly) {
      const map = new Map<string, Bucket>();
      for (const r of rows) {
        const wk = startOfWeekIso(r.day);
        let b = map.get(wk);
        if (!b) {
          b = {
            key: wk,
            label: fmtShortDate(wk),
            title: `สัปดาห์ ${fmtShortDate(wk)}`,
            range: `${fmtShortDate(wk)} – ${fmtShortDate(r.day)}`,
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
        b.range = `${fmtShortDate(wk)} – ${fmtShortDate(r.day)}`;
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
        range: d,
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
      <section className="cc-hero-card">
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em' }}>
          งบโฆษณาแยกตามช่องทาง (Ad Spend)
        </h3>
        <p style={{ margin: '8px 0 0', color: INK.muted, fontSize: 13 }}>
          ยังไม่มีข้อมูลการใช้งบโฆษณาในช่วง 84 วันที่ผ่านมา
        </p>
      </section>
    );
  }

  const selBucket =
    (selectedKey ? buckets.find((b) => b.key === selectedKey) : null) ??
    buckets[buckets.length - 1];

  const totalSpend = buckets.reduce((a, b) => a + b.totalSpend, 0);
  const totalRevenue = buckets.reduce((a, b) => a + b.totalRevenue, 0);
  const totalResults = buckets.reduce((a, b) => a + b.totalResults, 0);

  return (
    <section className="cc-hero-card" style={{ display: 'grid', gap: 22 }}>
      {/* Header + Reference Inline Underlined Period Tabs */}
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
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em' }}>
            งบโฆษณาแยกตามช่องทาง (Ad Spend)
          </h3>
          <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
            {range === '12w' ? 'ย้อนหลัง 12 สัปดาห์' : `ย้อนหลัง ${range} วัน`} · {platforms.length} ช่องทาง
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div className="cc-inline-tabs">
            {(
              [
                ['7', '7 วัน'],
                ['14', '14 วัน'],
                ['30', '30 วัน'],
                ['12w', '12 สัปดาห์'],
              ] as [RangeKey, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                data-active={range === k}
                onClick={() => {
                  setRange(k);
                  setSelectedKey(null);
                }}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="cc-seg">
            <button type="button" data-active={mode === 'platform'} onClick={() => setMode('platform')}>
              แยกช่องทาง
            </button>
            <button type="button" data-active={mode === 'total'} onClick={() => setMode('total')}>
              ยอดรวม
            </button>
          </div>
        </div>
      </div>

      {/* Headline Metrics + Legend */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 24,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 12.5, color: INK.muted }}>งบโฆษณารวม</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                ฿{fmtNum(Math.round(totalSpend))}
              </span>
            </div>
          </div>
          {totalRevenue > 0 ? (
            <div>
              <div style={{ fontSize: 12.5, color: INK.muted }}>ยอดขายจากแพลตฟอร์ม (Revenue / GMV)</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
                <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                  ฿{fmtNum(Math.round(totalRevenue))}
                </span>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 12.5, color: INK.muted }}>ผลลัพธ์รวม (Leads / แชท / Conv)</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
                <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                  {fmtNum(Math.round(totalResults))}
                </span>
                <span style={{ fontSize: 13, color: INK.muted }}>รายการ</span>
              </div>
            </div>
          )}
        </div>

        {mode === 'platform' && (
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, color: INK.muted }}>
            {platforms.map((pl) => {
              const pm = getPlatformMeta(pl);
              return (
                <span key={pl} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: pm.color }} />
                  {pm.label}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Pill-Capped Vertical Bar Chart (Recharts — Reference Leave Request Motif) */}
      <div style={{ width: '100%', height: 224 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={buckets}
            margin={{ top: 6, right: 6, left: 0, bottom: 2 }}
            barCategoryGap={buckets.length > 20 ? '26%' : '42%'}
            onClick={(state) => {
              const idx = state?.activeTooltipIndex;
              if (typeof idx === 'number' && buckets[idx]) {
                setSelectedKey(buckets[idx].key);
              }
            }}
          >
            <CartesianGrid vertical={false} stroke="#F0F2F5" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9CA3AF', fontSize: 11.5 }}
              minTickGap={18}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9CA3AF', fontSize: 11.5 }}
              width={48}
              tickFormatter={(v) => fmtCompact(Number(v))}
            />
            <Tooltip
              cursor={{ fill: 'rgba(22, 119, 229, 0.06)', radius: 8 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const b = payload[0].payload as Bucket;
                return (
                  <div
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 12,
                      boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
                      padding: '12px 15px',
                      minWidth: 210,
                      display: 'grid',
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: INK.primary }}>{b.title}</div>
                      <div style={{ fontSize: 11.5, color: INK.muted }}>{b.range}</div>
                    </div>
                    <div style={{ display: 'grid', gap: 5, borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 8 }}>
                      {platforms.map((pl) => {
                        const val = b.byPlatform[pl] || 0;
                        if (val <= 0) return null;
                        const pm = getPlatformMeta(pl);
                        return (
                          <div
                            key={pl}
                            style={{ display: 'flex', justifyContent: 'space-between', gap: 14, fontSize: 12.5 }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: INK.secondary }}>
                              <span style={{ width: 7, height: 7, borderRadius: '50%', background: pm.color }} />
                              {pm.label}
                            </span>
                            <span style={{ fontWeight: 600 }}>฿{fmtNum(Math.round(val))}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderTop: `1px solid ${SURFACE.divider}`,
                        paddingTop: 8,
                        fontSize: 13,
                      }}
                    >
                      <span style={{ color: INK.muted }}>รวมทั้งหมด</span>
                      <strong>฿{fmtNum(Math.round(b.totalSpend))}</strong>
                    </div>
                  </div>
                );
              }}
            />

            {mode === 'platform' ? (
              platforms.map((pl, idx) => {
                const pm = getPlatformMeta(pl);
                const isTop = idx === platforms.length - 1;
                return (
                  <Bar
                    key={pl}
                    dataKey={`pl_${pl}`}
                    stackId="spend"
                    fill={pm.color}
                    maxBarSize={22}
                    radius={isTop ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                    isAnimationActive={false}
                  />
                );
              })
            ) : (
              <Bar
                dataKey="totalSpend"
                fill={BRAND.primary}
                maxBarSize={22}
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Selected Day / Week Channel Breakdown — Clickable to open Campaign Drawer */}
      <div style={{ borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 18, display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <strong style={{ fontSize: 15, fontWeight: 700 }}>{selBucket.title}</strong>
            <span style={{ fontSize: 12.5, color: INK.muted }}>คลิกที่ช่องทางเพื่อดูระดับ Campaign / Ad Set / Ad</span>
          </div>
          <strong style={{ fontSize: 15.5, fontWeight: 700 }}>
            ฿{fmtNum(Math.round(selBucket.totalSpend))}
          </strong>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
            gap: 10,
          }}
        >
          {platforms.map((pl) => {
            const pm = getPlatformMeta(pl);
            const val = selBucket.byPlatform[pl] || 0;
            return (
              <button
                key={pl}
                type="button"
                onClick={() => onSelectPlatform(pl)}
                style={{
                  border: 0,
                  background: SURFACE.subtleBg,
                  borderRadius: 12,
                  padding: '12px 15px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  fontSize: 13.5,
                  color: INK.primary,
                  textAlign: 'left',
                  transition: 'background-color 140ms ease-out',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = BRAND.primarySoft;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = SURFACE.subtleBg;
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: pm.color }} />
                  {pm.label}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700 }}>฿{fmtNum(Math.round(val))}</span>
                  <ChevronRight size={15} strokeWidth={1.8} style={{ color: INK.subtle }} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
