import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { BRAND, getPlatformMeta, INK, SURFACE } from '../config/theme';
import type { ClientCreativesResponse, CreativeItemRow } from '../types';
import { fmtNum, fmtShortDate, fmtThb } from '../utils/format';

interface CreativesPanelProps {
  clientName: string;
}

const STAGES = ['unaware', 'problem_aware', 'solution_aware', 'product_aware', 'most_aware'] as const;
const STAGE_LABELS: Record<string, string> = {
  unaware: 'Unaware',
  problem_aware: 'Problem aware',
  solution_aware: 'Solution aware',
  product_aware: 'Product aware',
  most_aware: 'Most aware',
};

const PILLARS = ['educational', 'ugc', 'testimonial', 'product', 'promo'] as const;
const PILLAR_LABELS: Record<string, string> = {
  educational: 'Educational',
  ugc: 'UGC',
  testimonial: 'Testimonial',
  product: 'Product',
  promo: 'Promo',
};

const PILLAR_STYLE: Record<string, { fg: string; bg: string }> = {
  educational: { fg: '#1D48F3', bg: '#EFF3FE' },
  ugc: { fg: '#286343', bg: '#E6F1EA' },
  testimonial: { fg: '#286343', bg: '#E6F1EA' },
  product: { fg: '#454b46', bg: '#f2f3ef' },
  promo: { fg: '#A15C00', bg: '#FFF3DC' },
};

function resultsOf(c: CreativeItemRow): number {
  return c.purchases + c.leads + c.messages + c.conversions;
}

export const CreativesPanel: React.FC<CreativesPanelProps> = ({ clientName }) => {
  const [days, setDays] = useState<number>(30);
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [pillarFilter, setPillarFilter] = useState<string>('all');
  const [activeOnly, setActiveOnly] = useState(false);
  const [q, setQ] = useState('');
  const [view, setView] = useState<'gallery' | 'table'>('gallery');
  const [expandedAd, setExpandedAd] = useState<string | null>(null);

  const [data, setData] = useState<ClientCreativesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api
      .getClientCreatives(clientName, days)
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

  // Stage x Pillar coverage matrix
  const matrix = useMemo(() => {
    const items = data?.items ?? [];
    const cell = new Map<string, { count: number; spend: number }>();
    let maxSpend = 1;
    for (const c of items) {
      if (!c.stage || !c.pillar) continue;
      const key = `${c.stage}|${c.pillar}`;
      const cur = cell.get(key) ?? { count: 0, spend: 0 };
      cur.count += 1;
      cur.spend += c.spend;
      cell.set(key, cur);
      if (cur.spend > maxSpend) maxSpend = cur.spend;
    }
    return { cell, maxSpend };
  }, [data]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.items ?? []).filter((c) => {
      if (activeOnly && !c.active_recent) return false;
      if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
      if (pillarFilter !== 'all' && c.pillar !== pillarFilter) return false;
      if (
        term &&
        !c.ad_name.toLowerCase().includes(term) &&
        !c.campaign_name.toLowerCase().includes(term) &&
        !(c.copy_body || '').toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [data, activeOnly, stageFilter, pillarFilter, q]);

  if (loading && !data) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="cc-skeleton" style={{ height: 220 }} />
        <div className="cc-skeleton" style={{ height: 340 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 16, borderRadius: 10, background: '#FDECEC', color: '#B00000' }}>
        Failed to load creative data: {error}
      </div>
    );
  }

  const totalSpend = data?.total_spend || 0;

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Controls Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="cc-seg">
            {[7, 14, 30, 90].map((d) => (
              <button key={d} type="button" data-active={days === d} onClick={() => setDays(d)}>
                {d}D
              </button>
            ))}
          </div>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search ad name, campaign, or copy…"
            className="cc-input"
            style={{ width: 240 }}
          />

          <button
            type="button"
            className="cc-chip"
            data-active={activeOnly}
            onClick={() => setActiveOnly((v) => !v)}
            style={{ padding: '5px 12px', fontSize: 12.5 }}
          >
            Active last 3d
          </button>

          {(stageFilter !== 'all' || pillarFilter !== 'all') && (
            <button
              type="button"
              className="cc-btn cc-btn-sm"
              onClick={() => {
                setStageFilter('all');
                setPillarFilter('all');
              }}
            >
              Clear matrix filter ×
            </button>
          )}
        </div>

        <div className="cc-seg">
          <button type="button" data-active={view === 'gallery'} onClick={() => setView('gallery')}>
            Creative Cards
          </button>
          <button type="button" data-active={view === 'table'} onClick={() => setView('table')}>
            Table
          </button>
        </div>
      </div>

      {/* Stage × Pillar Coverage Matrix (when AI tags exist) */}
      {(data?.tagged_ads ?? 0) > 0 && (
        <section className="cc-hero-card" style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 650, letterSpacing: '-0.3px' }}>
                Creative Coverage Matrix (Awareness Stage × Pillar)
              </h3>
              <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                {data?.tagged_ads} of {data?.total_ads} ads AI-tagged · click any cell to filter creatives · Source:{' '}
                <code className="cc-mono">creative_tag</code>
              </div>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 640, borderCollapse: 'separate', borderSpacing: 6, fontSize: 12.5 }}>
              <thead>
                <tr style={{ color: INK.muted }}>
                  <th style={{ textAlign: 'left', padding: '4px 6px', fontWeight: 500 }}>Buyer Stage</th>
                  {PILLARS.map((p) => (
                    <th key={p} style={{ textAlign: 'center', padding: '4px 6px', fontWeight: 600 }}>
                      {PILLAR_LABELS[p]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {STAGES.map((st) => (
                  <tr key={st}>
                    <td style={{ padding: '6px', fontWeight: 600, color: INK.secondary, whiteSpace: 'nowrap' }}>
                      {STAGE_LABELS[st]}
                    </td>
                    {PILLARS.map((pl) => {
                      const c = matrix.cell.get(`${st}|${pl}`);
                      const selected = stageFilter === st && pillarFilter === pl;
                      const intensity = c ? Math.min(1, c.spend / matrix.maxSpend) : 0;
                      return (
                        <td key={pl} style={{ padding: 0 }}>
                          <button
                            type="button"
                            onClick={() => {
                              if (selected) {
                                setStageFilter('all');
                                setPillarFilter('all');
                              } else {
                                setStageFilter(st);
                                setPillarFilter(pl);
                              }
                            }}
                            style={{
                              width: '100%',
                              padding: '8px 6px',
                              borderRadius: 8,
                              cursor: 'pointer',
                              border: selected
                                ? `1.5px solid ${BRAND.primary}`
                                : `1px solid ${SURFACE.divider}`,
                              background: c
                                ? `rgba(29, 72, 243, ${(0.06 + intensity * 0.2).toFixed(2)})`
                                : SURFACE.pageBg,
                              color: c ? INK.primary : INK.faint,
                              display: 'grid',
                              gap: 1,
                              textAlign: 'center',
                            }}
                          >
                            <span style={{ fontWeight: c ? 650 : 400 }}>
                              {c ? `${c.count} ${c.count === 1 ? 'ad' : 'ads'}` : '0'}
                            </span>
                            <span style={{ fontSize: 11, color: c ? INK.secondary : INK.faint }}>
                              {c ? fmtThb(c.spend, true) : 'Gap'}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Summary Strip */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: INK.muted, flexWrap: 'wrap', gap: 8 }}>
        <span>
          Showing <strong style={{ color: INK.primary }}>{filtered.length}</strong> of {data?.total_ads ?? 0} creatives ·{' '}
          {data?.thumb_ads ?? 0} thumbnails (<code className="cc-mono">ad_thumb</code>) ·{' '}
          {data?.tagged_ads ?? 0} AI-tagged (<code className="cc-mono">creative_tag</code>)
        </span>
        <span>Total creative spend ({days}D): <strong style={{ color: INK.primary }}>{fmtThb(totalSpend)}</strong></span>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <section className="cc-card" style={{ padding: 24, color: INK.muted, fontSize: 13.5 }}>
          No creatives found in <code className="cc-mono">ad_daily_ad</code> for this filter / timeframe.
        </section>
      ) : view === 'gallery' ? (
        /* Creative Cards Gallery */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: 16,
          }}
        >
          {filtered.map((c) => {
            const pm = getPlatformMeta(c.platform);
            const res = resultsOf(c);
            const share = totalSpend > 0 ? (c.spend / totalSpend) * 100 : 0;
            const ctr = c.impressions > 0 ? (c.clicks / c.impressions) * 100 : null;
            const hook = c.impressions > 0 && c.video_3s > 0 ? (c.video_3s / c.impressions) * 100 : null;
            const hold = c.video_3s > 0 && c.thruplays > 0 ? (c.thruplays / c.video_3s) * 100 : null;
            const eff =
              c.purchase_value > 0 && c.spend > 0
                ? `${(c.purchase_value / c.spend).toFixed(2)}× ROAS`
                : res > 0
                  ? `${fmtThb(c.spend / res)} / res`
                  : '—';
            const pillarSt = c.pillar ? PILLAR_STYLE[c.pillar] ?? PILLAR_STYLE.product : null;
            const key = `${c.platform}|${c.ad_name}`;
            const isExpanded = expandedAd === key;

            return (
              <article
                key={key}
                className="cc-card"
                style={{ display: 'flex', flexDirection: 'column' }}
              >
                {/* Top media + header */}
                <div style={{ display: 'flex', gap: 14, padding: 16, alignItems: 'flex-start' }}>
                  {c.thumb ? (
                    <img
                      src={c.thumb.startsWith('data:') || c.thumb.startsWith('http') ? c.thumb : `data:image/jpeg;base64,${c.thumb}`}
                      alt={c.ad_name}
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 9,
                        objectFit: 'cover',
                        flex: 'none',
                        border: `1px solid ${SURFACE.border}`,
                        background: SURFACE.trackBg,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 9,
                        flex: 'none',
                        background: SURFACE.trackBg,
                        border: `1px solid ${SURFACE.divider}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: INK.subtle,
                        fontSize: 11,
                        fontWeight: 600,
                        textAlign: 'center',
                        padding: 6,
                      }}
                    >
                      {pm.label}
                    </div>
                  )}

                  <div style={{ minWidth: 0, flex: 1, display: 'grid', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'flex-start' }}>
                      <strong
                        title={c.ad_name}
                        style={{
                          fontSize: 13.5,
                          fontWeight: 600,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: 1.35,
                        }}
                      >
                        {c.ad_name}
                      </strong>
                      <span
                        style={{
                          flex: 'none',
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '1px 7px',
                          borderRadius: 999,
                          background: c.active_recent ? '#E6F1EA' : SURFACE.trackBg,
                          color: c.active_recent ? '#286343' : INK.muted,
                        }}
                      >
                        {c.active_recent ? 'Live' : 'Idle'}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: 11.5,
                        color: INK.muted,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={c.campaign_name}
                    >
                      {c.campaign_name}
                    </div>

                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 2 }}>
                      {c.pillar && pillarSt && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '1px 7px',
                            borderRadius: 5,
                            color: pillarSt.fg,
                            background: pillarSt.bg,
                          }}
                        >
                          {PILLAR_LABELS[c.pillar] || c.pillar}
                        </span>
                      )}
                      {c.stage && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 500,
                            padding: '1px 7px',
                            borderRadius: 5,
                            color: INK.secondary,
                            background: SURFACE.trackBg,
                          }}
                        >
                          {STAGE_LABELS[c.stage] || c.stage}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Metrics Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '10px 8px',
                    padding: '12px 16px',
                    borderTop: `1px solid ${SURFACE.divider}`,
                    background: SURFACE.nestedBg,
                    fontSize: 12.5,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, color: INK.muted }}>Spend ({share.toFixed(0)}%)</div>
                    <div style={{ fontWeight: 650 }}>{fmtThb(c.spend, true)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: INK.muted }}>Results</div>
                    <div style={{ fontWeight: 650 }}>{fmtNum(Math.round(res))}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: INK.muted }}>Efficiency</div>
                    <div style={{ fontWeight: 650 }}>{eff}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: INK.muted }}>CTR</div>
                    <div style={{ fontWeight: 600 }}>{ctr != null ? `${ctr.toFixed(2)}%` : '—'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: INK.muted }}>Hook / Hold</div>
                    <div style={{ fontWeight: 600 }}>
                      {hook != null ? `${hook.toFixed(0)}%` : '—'} / {hold != null ? `${hold.toFixed(0)}%` : '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: INK.muted }}>Active days</div>
                    <div style={{ fontWeight: 600 }}>
                      {c.active_days}d <span style={{ fontSize: 11, color: INK.muted, fontWeight: 400 }}>({fmtShortDate(c.last_day)})</span>
                    </div>
                  </div>
                </div>

                {/* Traits & Copy expandable footer */}
                {(c.traits.length > 0 || c.why || c.copy_body || c.copy_title) && (
                  <div style={{ padding: '10px 16px', borderTop: `1px solid ${SURFACE.divider}`, display: 'grid', gap: 6 }}>
                    {c.traits.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {c.traits.slice(0, 4).map((t) => (
                          <span
                            key={t}
                            style={{
                              fontSize: 11,
                              color: INK.muted,
                              background: SURFACE.pageBg,
                              border: `1px solid ${SURFACE.divider}`,
                              padding: '1px 6px',
                              borderRadius: 5,
                            }}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {(c.why || c.copy_body || c.copy_title) && (
                      <>
                        <button
                          type="button"
                          onClick={() => setExpandedAd(isExpanded ? null : key)}
                          style={{
                            border: 0,
                            background: 'none',
                            padding: 0,
                            color: BRAND.primary,
                            fontSize: 12,
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          {isExpanded ? 'Hide copy & AI notes ⌃' : 'Show ad copy & AI notes ⌄'}
                        </button>
                        {isExpanded && (
                          <div style={{ fontSize: 12, color: INK.secondary, display: 'grid', gap: 6, marginTop: 2 }}>
                            {c.why && (
                              <div style={{ padding: '6px 8px', borderRadius: 6, background: BRAND.primarySoft, color: INK.primary }}>
                                <strong>AI tag reason:</strong> {c.why}
                              </div>
                            )}
                            {c.copy_title && (
                              <div>
                                <strong>Headline:</strong> {c.copy_title} {c.copy_cta ? `· [${c.copy_cta}]` : ''}
                              </div>
                            )}
                            {c.copy_body && (
                              <div style={{ whiteSpace: 'pre-wrap', maxHeight: 140, overflow: 'auto', color: INK.muted }}>
                                {c.copy_body}
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        /* Dense Table View */
        <section className="cc-card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 860, borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${SURFACE.border}`, color: INK.muted, fontSize: 12 }}>
                <th style={{ textAlign: 'left', padding: '10px 16px', fontWeight: 500 }}>Creative</th>
                <th style={{ textAlign: 'left', padding: '10px 8px', fontWeight: 500 }}>Stage / Pillar</th>
                <th style={{ textAlign: 'right', padding: '10px 8px', fontWeight: 500 }}>Spend</th>
                <th style={{ textAlign: 'right', padding: '10px 8px', fontWeight: 500 }}>Results</th>
                <th style={{ textAlign: 'right', padding: '10px 8px', fontWeight: 500 }}>CTR</th>
                <th style={{ textAlign: 'right', padding: '10px 8px', fontWeight: 500 }}>Hook 3s</th>
                <th style={{ textAlign: 'right', padding: '10px 8px', fontWeight: 500 }}>Hold</th>
                <th style={{ textAlign: 'right', padding: '10px 16px', fontWeight: 500 }}>Days live</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const res = resultsOf(c);
                const ctr = c.impressions > 0 ? `${((c.clicks / c.impressions) * 100).toFixed(2)}%` : '—';
                const hook = c.impressions > 0 && c.video_3s > 0 ? `${((c.video_3s / c.impressions) * 100).toFixed(1)}%` : '—';
                const hold = c.video_3s > 0 && c.thruplays > 0 ? `${((c.thruplays / c.video_3s) * 100).toFixed(1)}%` : '—';
                return (
                  <tr key={`${c.platform}|${c.ad_name}`} style={{ borderBottom: `1px solid ${SURFACE.divider}` }}>
                    <td style={{ padding: '10px 16px', maxWidth: 280 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {c.thumb && (
                          <img
                            src={c.thumb.startsWith('data:') || c.thumb.startsWith('http') ? c.thumb : `data:image/jpeg;base64,${c.thumb}`}
                            alt=""
                            style={{ width: 34, height: 34, borderRadius: 6, objectFit: 'cover', flex: 'none' }}
                          />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.ad_name}>
                            {c.ad_name}
                          </div>
                          <div style={{ fontSize: 11.5, color: INK.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {c.campaign_name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '10px 8px', fontSize: 12 }}>
                      {c.pillar ? PILLAR_LABELS[c.pillar] || c.pillar : '—'}
                      {c.stage ? <span style={{ color: INK.muted }}> · {STAGE_LABELS[c.stage] || c.stage}</span> : ''}
                    </td>
                    <td style={{ textAlign: 'right', padding: '10px 8px', fontWeight: 600 }}>{fmtThb(c.spend)}</td>
                    <td style={{ textAlign: 'right', padding: '10px 8px' }}>{fmtNum(Math.round(res))}</td>
                    <td style={{ textAlign: 'right', padding: '10px 8px', color: INK.secondary }}>{ctr}</td>
                    <td style={{ textAlign: 'right', padding: '10px 8px', color: INK.secondary }}>{hook}</td>
                    <td style={{ textAlign: 'right', padding: '10px 8px', color: INK.secondary }}>{hold}</td>
                    <td style={{ textAlign: 'right', padding: '10px 16px', color: INK.muted }}>{c.active_days}d</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};
