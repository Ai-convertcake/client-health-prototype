import React, { useMemo, useState } from 'react';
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
}

function startOfWeekIso(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const wd = (dt.getUTCDay() + 6) % 7; // Monday = 0
  dt.setUTCDate(dt.getUTCDate() - wd);
  return dt.toISOString().slice(0, 10);
}

export const SpendBarChart: React.FC<SpendBarChartProps> = ({ rows, onSelectPlatform }) => {
  const [range, setRange] = useState<RangeKey>('30');
  const [mode, setMode] = useState<ModeKey>('platform');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Deduplicate tiktok_gmv_max only if needed? Keep distinct platform names so user sees exact breakdown.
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
            title: `Week of ${fmtShortDate(wk)}`,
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
    }
    return Array.from(map.values());
  }, [rows, range]);

  if (!buckets.length) {
    return (
      <section className="cc-hero-card">
        <h3 style={{ margin: 0, fontSize: 20, fontWeight: 650, letterSpacing: '-0.4px' }}>
          Advertising spend
        </h3>
        <p style={{ margin: '8px 0 0', color: INK.muted, fontSize: 13 }}>
          No paid media or marketplace spend recorded in the last 84 days.
        </p>
      </section>
    );
  }

  const maxSpend = Math.max(...buckets.map((b) => b.totalSpend), 1);
  const q = maxSpend / 4;
  const niceSteps = [100, 250, 500, 1000, 2500, 5000, 10000, 20000, 25000, 50000, 100000, 250000, 500000];
  const step = niceSteps.find((s) => s >= q) ?? Math.ceil(q / 100000) * 100000;
  const yTop = step * 4;

  const activeIndex = selectedIdx != null && selectedIdx < buckets.length ? selectedIdx : buckets.length - 1;
  const selBucket = buckets[activeIndex];
  const hoverBucket = hoverIdx != null && hoverIdx < buckets.length ? buckets[hoverIdx] : null;

  const totalSpend = buckets.reduce((a, b) => a + b.totalSpend, 0);
  const totalRevenue = buckets.reduce((a, b) => a + b.totalRevenue, 0);
  const totalResults = buckets.reduce((a, b) => a + b.totalResults, 0);
  const every = buckets.length > 14 ? 5 : 1;

  return (
    <section className="cc-hero-card" style={{ display: 'grid', gap: 22 }}>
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
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 650, letterSpacing: '-0.4px' }}>
            Advertising spend
          </h3>
          <div style={{ fontSize: 13, color: INK.muted, marginTop: 2 }}>
            {range === '12w' ? 'Last 12 weeks' : `Last ${range} days`} · THB across {platforms.length}{' '}
            {platforms.length === 1 ? 'channel' : 'channels'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div className="cc-seg">
            {(
              [
                ['7', '7D'],
                ['14', '14D'],
                ['30', '30D'],
                ['12w', '12W'],
              ] as [RangeKey, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                data-active={range === k}
                onClick={() => {
                  setRange(k);
                  setSelectedIdx(null);
                  setHoverIdx(null);
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className="cc-seg">
            {(
              [
                ['total', 'Total'],
                ['platform', 'By platform'],
              ] as [ModeKey, string][]
            ).map(([k, lbl]) => (
              <button key={k} type="button" data-active={mode === k} onClick={() => setMode(k)}>
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Big Headline Metrics */}
      <div style={{ display: 'flex', gap: 44, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 13, color: INK.muted }}>Advertising spend</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-1.3px', lineHeight: 1.1 }}>
              {fmtNum(Math.round(totalSpend))}
            </span>
            <span style={{ fontSize: 13, color: INK.muted }}>THB</span>
          </div>
        </div>
        {totalRevenue > 0 ? (
          <div>
            <div style={{ fontSize: 13, color: INK.muted }}>Platform-attributed revenue / GMV</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-1.3px', lineHeight: 1.1 }}>
                {fmtNum(Math.round(totalRevenue))}
              </span>
              <span style={{ fontSize: 13, color: INK.muted }}>THB</span>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: 13, color: INK.muted }}>Platform results (leads / msgs / conv)</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-1.3px', lineHeight: 1.1 }}>
                {fmtNum(Math.round(totalResults))}
              </span>
              <span style={{ fontSize: 13, color: INK.muted }}>results</span>
            </div>
          </div>
        )}
      </div>

      {/* Stacked Vertical Bar Chart */}
      <div style={{ display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr)', gap: 8 }}>
        <div style={{ position: 'relative', height: 210, fontSize: 11, color: INK.muted, whiteSpace: 'nowrap' }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              style={{
                position: 'absolute',
                right: 0,
                top: `${100 - i * 25}%`,
                transform: 'translateY(-50%)',
              }}
            >
              {fmtCompact((yTop * i) / 4)}
            </span>
          ))}
        </div>

        <div
          onMouseLeave={() => setHoverIdx(null)}
          style={{ position: 'relative', height: 210 }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${100 - i * 25}%`,
                borderTop: `1px dashed ${SURFACE.divider}`,
              }}
            />
          ))}

          <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: buckets.length > 20 ? 3 : 6 }}>
            {buckets.map((b, k) => {
              const isSelected = k === activeIndex;
              const isHovered = k === hoverIdx;
              const hPct = Math.max(0, Math.min(100, (b.totalSpend / yTop) * 100));
              return (
                <div
                  key={b.key}
                  onMouseEnter={() => setHoverIdx(k)}
                  onClick={() => setSelectedIdx(k)}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    cursor: 'pointer',
                    borderRadius: 7,
                    background: isSelected ? BRAND.primarySoft : 'transparent',
                  }}
                >
                  {buckets.length <= 14 && (
                    <span style={{ fontSize: 10, color: INK.subtle, marginBottom: 4, whiteSpace: 'nowrap' }}>
                      {fmtCompact(b.totalSpend)}
                    </span>
                  )}
                  <div
                    style={{
                      width: buckets.length > 20 ? '74%' : '62%',
                      maxWidth: 44,
                      height: `${hPct.toFixed(1)}%`,
                      display: 'flex',
                      flexDirection: 'column-reverse',
                      borderRadius: '4px 4px 0 0',
                      overflow: 'hidden',
                    }}
                  >
                    {mode === 'platform' ? (
                      platforms.map((pl) => {
                        const val = b.byPlatform[pl] || 0;
                        if (val <= 0 || b.totalSpend <= 0) return null;
                        const pm = getPlatformMeta(pl);
                        return (
                          <div
                            key={pl}
                            style={{
                              flex: 'none',
                              height: `${((val / b.totalSpend) * 100).toFixed(2)}%`,
                              background: pm.color,
                            }}
                          />
                        );
                      })
                    ) : (
                      <div
                        style={{
                          height: '100%',
                          background: isSelected || isHovered ? BRAND.primary : BRAND.primaryBarSoft,
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {hoverBucket && hoverIdx != null && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: `${Math.min(80, Math.max(20, ((hoverIdx + 0.5) / buckets.length) * 100))}%`,
                transform: 'translateX(-50%)',
                zIndex: 5,
                minWidth: 220,
                background: '#fff',
                border: `1px solid ${SURFACE.border}`,
                borderRadius: 12,
                boxShadow: '0 8px 24px rgba(32,37,34,.12)',
                padding: '12px 15px',
                pointerEvents: 'none',
                display: 'grid',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontWeight: 650 }}>{hoverBucket.title}</div>
                <div style={{ fontSize: 12, color: INK.muted }}>{hoverBucket.range}</div>
              </div>
              <div style={{ display: 'grid', gap: 5, borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 8 }}>
                {platforms.map((pl) => {
                  const val = hoverBucket.byPlatform[pl] || 0;
                  if (val <= 0) return null;
                  const pm = getPlatformMeta(pl);
                  return (
                    <div
                      key={pl}
                      style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 13 }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: pm.color }} />
                        {pm.label}
                      </span>
                      <span style={{ fontWeight: 600 }}>{fmtNum(Math.round(val))}</span>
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
                <span style={{ color: INK.muted }}>Total · THB</span>
                <strong style={{ fontWeight: 650 }}>{fmtNum(Math.round(hoverBucket.totalSpend))}</strong>
              </div>
            </div>
          )}
        </div>

        <span />
        <div style={{ display: 'flex', gap: buckets.length > 20 ? 3 : 6 }}>
          {buckets.map((b, k) => {
            const on = k === activeIndex;
            const show = k % every === 0 || k === buckets.length - 1;
            return (
              <span
                key={b.key}
                style={{
                  flex: 1,
                  minWidth: 0,
                  textAlign: 'center',
                  fontSize: 11,
                  whiteSpace: 'nowrap',
                  color: on ? BRAND.primary : INK.muted,
                  fontWeight: on ? 600 : 400,
                }}
              >
                {show ? b.label : ''}
              </span>
            );
          })}
        </div>
      </div>

      {/* Selected Period Platform Breakdown Cards (click to open Drawer!) */}
      <div style={{ borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 18, display: 'grid', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 17, fontWeight: 650 }}>{selBucket.title}</strong>
            <span style={{ fontSize: 13, color: INK.muted }}>{selBucket.range}</span>
          </div>
          <strong style={{ fontSize: 17, fontWeight: 650 }}>
            {fmtNum(Math.round(selBucket.totalSpend))} THB
          </strong>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '10px 14px',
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
                className="cc-card-hover"
                style={{
                  border: `1px solid ${SURFACE.divider}`,
                  background: '#fff',
                  borderRadius: 10,
                  padding: '10px 12px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  fontSize: 14,
                  color: INK.primary,
                  textAlign: 'left',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: pm.color }} />
                  {pm.label}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontWeight: 600 }}>{fmtNum(Math.round(val))}</span>
                  <span style={{ color: INK.subtle }}>›</span>
                </span>
              </button>
            );
          })}
        </div>
        <p style={{ margin: 0, fontSize: 12, color: INK.muted }}>
          Hover a bar for channel breakdown · click a bar to pin it · click any channel card to inspect Campaign › Ad Set › Ad detail.
        </p>
      </div>
    </section>
  );
};
