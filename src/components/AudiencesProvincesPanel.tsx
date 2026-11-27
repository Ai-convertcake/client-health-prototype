import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { BRAND, getPlatformMeta, INK, SURFACE } from '../config/theme';
import type { ClientAudiencesResponse } from '../types';
import { fmtNum, fmtThb } from '../utils/format';

interface AudiencesProvincesPanelProps {
  clientName: string;
}

type MetricKey = 'results' | 'messages' | 'purchases' | 'link_clicks' | 'thruplays';

const METRIC_LABELS: Record<MetricKey, string> = {
  results: 'Results (Msgs+Leads+Purch)',
  messages: 'Messages',
  purchases: 'Purchases',
  link_clicks: 'Link clicks',
  thruplays: 'ThruPlays',
};

const AUDIENCE_TYPE_COLORS: Record<string, { fg: string; bg: string; bar: string; label: string }> = {
  broad: { fg: '#286343', bg: '#E6F1EA', bar: '#2F8A57', label: 'Broad' },
  interest: { fg: '#1D48F3', bg: '#EFF3FE', bar: '#1D48F3', label: 'Interest' },
  lookalike: { fg: '#A15C00', bg: '#FFF3DC', bar: '#F29D12', label: 'Lookalike' },
  retargeting: { fg: '#B00000', bg: '#FDECEC', bar: '#CC0000', label: 'Retargeting' },
  mixed: { fg: '#454b46', bg: '#f2f3ef', bar: '#626963', label: 'Mixed' },
};

const AGE_ORDER = ['13-17', '18-24', '25-34', '35-44', '45-54', '55-64', '65+', 'Unknown'];

function isBangkok(region: string): boolean {
  const r = region.toLowerCase();
  return r.includes('bangkok') || r.includes('กรุงเทพ') || r.includes('krung thep');
}

export const AudiencesProvincesPanel: React.FC<AudiencesProvincesPanelProps> = ({ clientName }) => {
  const [days, setDays] = useState<number>(30);
  const [metric, setMetric] = useState<MetricKey>('results');
  const [platform, setPlatform] = useState<string>('all');
  const [provQuery, setProvQuery] = useState('');
  const [data, setData] = useState<ClientAudiencesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api
      .getClientAudiences(clientName, days)
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((e) => {
        if (alive) setError(String(e.message || e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [clientName, days]);

  const platforms = useMemo(() => {
    const s = new Set<string>();
    for (const r of data?.age_gender ?? []) s.add(r.platform);
    for (const r of data?.provinces ?? []) s.add(r.platform);
    return Array.from(s).sort();
  }, [data]);

  const valOfAg = (r: { messages: number; leads: number; purchases: number; link_clicks: number; thruplays: number }) => {
    if (metric === 'results') return r.messages + r.leads + r.purchases;
    return r[metric];
  };

  const valOfProv = (r: { messages: number; purchases: number; link_clicks: number; thruplays: number; impressions: number }) => {
    if (metric === 'results') return r.messages + r.purchases;
    return r[metric];
  };

  // Age x Gender aggregated matrix
  const demo = useMemo(() => {
    const rows = (data?.age_gender ?? []).filter((r) => platform === 'all' || r.platform === platform);
    const ages = new Set<string>();
    const genders = new Set<string>();
    const cell = new Map<string, number>();
    const byAge = new Map<string, number>();
    const byGender = new Map<string, number>();
    let total = 0;

    for (const r of rows) {
      const v = valOfAg(r);
      const a = r.age || 'Unknown';
      const g = r.gender || 'Unknown';
      ages.add(a);
      genders.add(g);
      cell.set(`${a}|${g}`, (cell.get(`${a}|${g}`) || 0) + v);
      byAge.set(a, (byAge.get(a) || 0) + v);
      byGender.set(g, (byGender.get(g) || 0) + v);
      total += v;
    }

    const sortedAges = Array.from(ages).sort((a, b) => {
      const ia = AGE_ORDER.indexOf(a);
      const ib = AGE_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
    const sortedGenders = Array.from(genders).sort((a, b) => (byGender.get(b) || 0) - (byGender.get(a) || 0));
    const maxCell = Math.max(...Array.from(cell.values()), 1);

    return { sortedAges, sortedGenders, cell, byAge, byGender, total, maxCell };
  }, [data, platform, metric]);

  // Province aggregation (merge across platforms if platform === 'all')
  const provinces = useMemo(() => {
    const rows = (data?.provinces ?? []).filter((r) => platform === 'all' || r.platform === platform);
    const map = new Map<
      string,
      { region: string; impressions: number; link_clicks: number; messages: number; purchases: number; video_views: number; thruplays: number }
    >();
    for (const r of rows) {
      const key = r.region.trim() || 'Unknown';
      let cur = map.get(key);
      if (!cur) {
        cur = { region: key, impressions: 0, link_clicks: 0, messages: 0, purchases: 0, video_views: 0, thruplays: 0 };
        map.set(key, cur);
      }
      cur.impressions += r.impressions;
      cur.link_clicks += r.link_clicks;
      cur.messages += r.messages;
      cur.purchases += r.purchases;
      cur.video_views += r.video_views;
      cur.thruplays += r.thruplays;
    }
    const list = Array.from(map.values()).sort((a, b) => {
      const diff = valOfProv(b) - valOfProv(a);
      return diff !== 0 ? diff : b.impressions - a.impressions;
    });
    const totalVal = list.reduce((s, x) => s + valOfProv(x), 0);
    const totalImp = list.reduce((s, x) => s + x.impressions, 0);
    const bkkVal = list.filter((x) => isBangkok(x.region)).reduce((s, x) => s + valOfProv(x), 0);
    const bkkImp = list.filter((x) => isBangkok(x.region)).reduce((s, x) => s + x.impressions, 0);
    return { list, totalVal, totalImp, bkkVal, bkkImp };
  }, [data, platform, metric]);

  const filteredProvinces = useMemo(() => {
    const q = provQuery.trim().toLowerCase();
    if (!q) return provinces.list;
    return provinces.list.filter((p) => p.region.toLowerCase().includes(q));
  }, [provinces.list, provQuery]);

  // Adset audience type summary
  const adsetSummary = useMemo(() => {
    const rows = data?.adset_audiences ?? [];
    const byType = new Map<string, { type: string; count: number; spend: number }>();
    let totalSpend = 0;
    for (const r of rows) {
      const t = r.audience_type.toLowerCase();
      const cur = byType.get(t) ?? { type: t, count: 0, spend: 0 };
      cur.count += 1;
      cur.spend += r.lifetime_spend;
      byType.set(t, cur);
      totalSpend += r.lifetime_spend;
    }
    const groups = Array.from(byType.values()).sort((a, b) => b.spend - a.spend);
    return { rows, groups, totalSpend };
  }, [data]);

  if (loading && !data) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="cc-skeleton" style={{ height: 220 }} />
        <div className="cc-skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 16, borderRadius: 10, background: '#FDECEC', color: '#B00000' }}>
        Failed to load audience & province data: {error}
      </div>
    );
  }

  const maxProvMetric = Math.max(
    ...provinces.list.slice(0, 12).map((p) => (provinces.totalVal > 0 ? valOfProv(p) : p.impressions)),
    1,
  );

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Shared Controls Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="cc-seg">
            {[7, 14, 30, 90].map((d) => (
              <button key={d} type="button" data-active={days === d} onClick={() => setDays(d)}>
                {d}D
              </button>
            ))}
          </div>

          {platforms.length > 1 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="cc-chip"
                data-active={platform === 'all'}
                onClick={() => setPlatform('all')}
                style={{ padding: '4px 11px', fontSize: 12.5 }}
              >
                All platforms
              </button>
              {platforms.map((pl) => {
                const pm = getPlatformMeta(pl);
                return (
                  <button
                    key={pl}
                    type="button"
                    className="cc-chip"
                    data-active={platform === pl}
                    onClick={() => setPlatform(pl)}
                    style={{ padding: '4px 11px', fontSize: 12.5 }}
                  >
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: pm.color }} />
                    {pm.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: INK.muted }}>Metric</span>
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as MetricKey)}
            className="cc-input"
            style={{ background: '#fff' }}
          >
            {(Object.entries(METRIC_LABELS) as [MetricKey, string][]).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* SECTION 1: AGE × GENDER AUDIENCE BREAKDOWN */}
      <section className="cc-hero-card" style={{ display: 'grid', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 650, letterSpacing: '-0.3px' }}>
              Audience Demographics (Age × Gender)
            </h3>
            <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
              Last {days} days · {METRIC_LABELS[metric]} · Source: <code className="cc-mono">audience_daily</code>
            </div>
          </div>
          <strong style={{ fontSize: 16, fontWeight: 650 }}>
            {fmtNum(Math.round(demo.total))} total
          </strong>
        </div>

        {demo.sortedAges.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 24 }}>
            {/* Age x Gender Heatmap Grid */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${SURFACE.border}`, color: INK.muted, fontSize: 12 }}>
                    <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 500 }}>Age</th>
                    {demo.sortedGenders.map((g) => (
                      <th key={g} style={{ textAlign: 'right', padding: '6px 8px', fontWeight: 500, textTransform: 'capitalize' }}>
                        {g}
                      </th>
                    ))}
                    <th style={{ textAlign: 'right', padding: '6px 8px', fontWeight: 600 }}>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {demo.sortedAges.map((age) => {
                    const rowTot = demo.byAge.get(age) || 0;
                    const pct = demo.total > 0 ? (rowTot / demo.total) * 100 : 0;
                    return (
                      <tr key={age} style={{ borderBottom: `1px solid ${SURFACE.divider}` }}>
                        <td style={{ padding: '8px', fontWeight: 600 }}>{age}</td>
                        {demo.sortedGenders.map((g) => {
                          const v = demo.cell.get(`${age}|${g}`) || 0;
                          const intensity = Math.min(1, v / demo.maxCell);
                          return (
                            <td key={g} style={{ textAlign: 'right', padding: '6px 8px' }}>
                              <span
                                style={{
                                  display: 'inline-block',
                                  minWidth: 52,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  background:
                                    v > 0
                                      ? `rgba(29, 72, 243, ${(0.07 + intensity * 0.24).toFixed(2)})`
                                      : 'transparent',
                                  color: v > 0 ? INK.primary : INK.faint,
                                  fontWeight: intensity > 0.55 ? 650 : 500,
                                }}
                              >
                                {v > 0 ? fmtNum(Math.round(v)) : '—'}
                              </span>
                            </td>
                          );
                        })}
                        <td style={{ textAlign: 'right', padding: '8px', color: INK.muted, fontWeight: 500 }}>
                          {pct.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Gender Split Bars */}
            <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: INK.secondary }}>Gender share</div>
              {demo.sortedGenders.map((g) => {
                const v = demo.byGender.get(g) || 0;
                const pct = demo.total > 0 ? (v / demo.total) * 100 : 0;
                return (
                  <div key={g} style={{ display: 'grid', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ fontWeight: 500, textTransform: 'capitalize' }}>{g}</span>
                      <span>
                        <strong>{fmtNum(Math.round(v))}</strong>{' '}
                        <span style={{ color: INK.muted }}>({pct.toFixed(1)}%)</span>
                      </span>
                    </div>
                    <div style={{ height: 7, borderRadius: 4, background: SURFACE.divider, overflow: 'hidden' }}>
                      <div style={{ height: 7, width: `${pct.toFixed(1)}%`, background: BRAND.primary, borderRadius: 4 }} />
                    </div>
                  </div>
                );
              })}

              {/* Top Age Bracket Callout */}
              {demo.sortedAges.length > 0 && (() => {
                const topAge = [...demo.sortedAges].sort((a, b) => (demo.byAge.get(b) || 0) - (demo.byAge.get(a) || 0))[0];
                const topPct = demo.total > 0 ? ((demo.byAge.get(topAge) || 0) / demo.total) * 100 : 0;
                return (
                  <div
                    style={{
                      marginTop: 6,
                      padding: '10px 12px',
                      borderRadius: 9,
                      background: SURFACE.pageBg,
                      border: `1px solid ${SURFACE.divider}`,
                      fontSize: 12.5,
                      color: INK.secondary,
                    }}
                  >
                    Top age bracket: <strong style={{ color: INK.primary }}>{topAge}</strong> ({topPct.toFixed(1)}% of{' '}
                    {METRIC_LABELS[metric].toLowerCase()})
                  </div>
                );
              })()}
            </div>
          </div>
        ) : (
          <p style={{ margin: 0, color: INK.muted, fontSize: 13 }}>
            No demographic breakdown rows synced in <code className="cc-mono">audience_daily</code> for this client in the last {days} days.
          </p>
        )}
      </section>

      {/* SECTION 2: THAILAND PROVINCES / REGIONS */}
      <section className="cc-hero-card" style={{ display: 'grid', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 650, letterSpacing: '-0.3px' }}>
              Provinces & Regions ({provinces.list.length})
            </h3>
            <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
              Last {days} days · Source: <code className="cc-mono">region_daily</code>
            </div>
          </div>
          {provinces.list.length > 0 && (
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13 }}>
              <div>
                <span style={{ color: INK.muted }}>Bangkok share: </span>
                <strong>
                  {provinces.totalVal > 0
                    ? `${((provinces.bkkVal / provinces.totalVal) * 100).toFixed(1)}%`
                    : provinces.totalImp > 0
                      ? `${((provinces.bkkImp / provinces.totalImp) * 100).toFixed(1)}%`
                      : '—'}
                </strong>
              </div>
              <div>
                <span style={{ color: INK.muted }}>Upcountry: </span>
                <strong>
                  {provinces.totalVal > 0
                    ? `${(100 - (provinces.bkkVal / provinces.totalVal) * 100).toFixed(1)}%`
                    : provinces.totalImp > 0
                      ? `${(100 - (provinces.bkkImp / provinces.totalImp) * 100).toFixed(1)}%`
                      : '—'}
                </strong>
              </div>
            </div>
          )}
        </div>

        {provinces.list.length > 0 ? (
          <>
            {/* Top 12 Provinces Horizontal Bars */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px 28px' }}>
              {provinces.list.slice(0, 12).map((p, idx) => {
                const useMetric = provinces.totalVal > 0;
                const val = useMetric ? valOfProv(p) : p.impressions;
                const denom = useMetric ? provinces.totalVal : provinces.totalImp;
                const pct = denom > 0 ? (val / denom) * 100 : 0;
                const barW = (val / maxProvMetric) * 100;
                return (
                  <div key={p.region} style={{ display: 'grid', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13 }}>
                      <span style={{ fontWeight: idx < 3 ? 600 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {idx + 1}. {p.region}
                      </span>
                      <span style={{ whiteSpace: 'nowrap' }}>
                        <strong>{fmtNum(Math.round(val))}</strong>{' '}
                        <span style={{ color: INK.muted, fontSize: 12 }}>({pct.toFixed(1)}%)</span>
                      </span>
                    </div>
                    <div style={{ height: 5, borderRadius: 3, background: SURFACE.divider }}>
                      <div
                        style={{
                          height: 5,
                          borderRadius: 3,
                          width: `${barW.toFixed(1)}%`,
                          background: idx === 0 ? BRAND.primary : '#7c98fa',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Searchable Full Province Table */}
            <div style={{ borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 14, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <input
                  value={provQuery}
                  onChange={(e) => setProvQuery(e.target.value)}
                  placeholder="Search province or region…"
                  className="cc-input"
                  style={{ width: 240 }}
                />
                <span style={{ fontSize: 12, color: INK.muted }}>
                  Showing {Math.min(25, filteredProvinces.length)} of {filteredProvinces.length} regions
                </span>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: 620, borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${SURFACE.border}`, color: INK.muted, fontSize: 12 }}>
                      <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 500 }}>Province / Region</th>
                      <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>Impressions</th>
                      <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>Link clicks</th>
                      <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>Link CTR</th>
                      <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>Messages</th>
                      <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>Purchases</th>
                      <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>ThruPlays</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProvinces.slice(0, 25).map((p) => {
                      const ctr = p.impressions > 0 ? `${((p.link_clicks / p.impressions) * 100).toFixed(2)}%` : '—';
                      return (
                        <tr key={p.region} style={{ borderBottom: `1px solid ${SURFACE.divider}` }}>
                          <td style={{ padding: '8px 6px', fontWeight: 500 }}>{p.region}</td>
                          <td style={{ textAlign: 'right', padding: '8px 6px', color: INK.secondary }}>{fmtNum(p.impressions)}</td>
                          <td style={{ textAlign: 'right', padding: '8px 6px' }}>{fmtNum(p.link_clicks)}</td>
                          <td style={{ textAlign: 'right', padding: '8px 6px', color: INK.secondary }}>{ctr}</td>
                          <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: p.messages > 0 ? 600 : 400 }}>{fmtNum(p.messages)}</td>
                          <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: p.purchases > 0 ? 600 : 400 }}>{fmtNum(Math.round(p.purchases))}</td>
                          <td style={{ textAlign: 'right', padding: '8px 6px', color: INK.secondary }}>{fmtNum(p.thruplays)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <p style={{ margin: 0, color: INK.muted, fontSize: 13 }}>
            No province/region rows synced in <code className="cc-mono">region_daily</code> for this client in the last {days} days.
          </p>
        )}
      </section>

      {/* SECTION 3: AD SET AUDIENCE TARGETING MIX (Broad vs Interest vs Lookalike vs Retargeting) */}
      <section className="cc-hero-card" style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 650, letterSpacing: '-0.3px' }}>
              Ad Set Audience Targeting Mix
            </h3>
            <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
              Meta targeting classification (Broad, Interest, Lookalike, Retargeting) · Source:{' '}
              <code className="cc-mono">adset_audience</code>
            </div>
          </div>
          {adsetSummary.rows.length > 0 && (
            <span style={{ fontSize: 12.5, color: INK.muted }}>
              {adsetSummary.rows.length} classified ad sets
            </span>
          )}
        </div>

        {adsetSummary.groups.length > 0 ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
              {adsetSummary.groups.map((g) => {
                const st = AUDIENCE_TYPE_COLORS[g.type] ?? AUDIENCE_TYPE_COLORS.mixed;
                const pct = adsetSummary.totalSpend > 0 ? (g.spend / adsetSummary.totalSpend) * 100 : 0;
                return (
                  <div
                    key={g.type}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: `1px solid ${SURFACE.divider}`,
                      background: SURFACE.pageBg,
                      display: 'grid',
                      gap: 4,
                    }}
                  >
                    <span
                      style={{
                        justifySelf: 'start',
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: st.fg,
                        background: st.bg,
                        padding: '1px 8px',
                        borderRadius: 999,
                      }}
                    >
                      {st.label}
                    </span>
                    <div style={{ fontSize: 22, fontWeight: 650 }}>{pct.toFixed(0)}%</div>
                    <div style={{ fontSize: 12, color: INK.muted }}>
                      {g.count} ad sets · {fmtThb(g.spend, true)} lifetime
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', minWidth: 560, borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${SURFACE.border}`, color: INK.muted, fontSize: 12 }}>
                    <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 500 }}>Ad set</th>
                    <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 500 }}>Type</th>
                    <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 500 }}>Targeting signals</th>
                    <th style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 500 }}>Lifetime spend</th>
                  </tr>
                </thead>
                <tbody>
                  {adsetSummary.rows.slice(0, 15).map((r, i) => {
                    const st = AUDIENCE_TYPE_COLORS[r.audience_type.toLowerCase()] ?? AUDIENCE_TYPE_COLORS.mixed;
                    return (
                      <tr key={`${r.adset_name}-${i}`} style={{ borderBottom: `1px solid ${SURFACE.divider}` }}>
                        <td style={{ padding: '8px 6px', fontWeight: 500 }}>{r.adset_name}</td>
                        <td style={{ padding: '8px 6px' }}>
                          <span style={{ fontSize: 11.5, fontWeight: 600, color: st.fg, background: st.bg, padding: '2px 8px', borderRadius: 999 }}>
                            {st.label}
                          </span>
                        </td>
                        <td style={{ padding: '8px 6px', fontSize: 12, color: INK.muted }}>
                          {r.kinds.length > 0 ? r.kinds.join(', ') : '—'}
                          {r.interest_count > 0 ? ` (${r.interest_count} interests)` : ''}
                        </td>
                        <td style={{ textAlign: 'right', padding: '8px 6px', fontWeight: 600 }}>
                          {fmtThb(r.lifetime_spend, true)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p style={{ margin: 0, color: INK.muted, fontSize: 13 }}>
            No Meta targeting classification loaded in <code className="cc-mono">adset_audience</code> for this client yet (currently synced for Meta accounts accessible via MCP).
          </p>
        )}
      </section>
    </div>
  );
};
