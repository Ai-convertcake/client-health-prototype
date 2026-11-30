import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search, X } from 'lucide-react';
import { BRAND, getPlatformMeta, INK, SURFACE } from '../config/theme';
import type { AdHierarchyRow, CampaignRow } from '../types';
import { fmtNum, fmtThb } from '../utils/format';

interface CampaignDrawerProps {
  clientName: string;
  platform: string;
  campaigns: CampaignRow[];
  adHierarchy: AdHierarchyRow[];
  initialCampaign?: string | null;
  onClose: () => void;
}

interface TreeAd {
  name: string;
  spend: number;
  impressions: number;
  clicks: number;
  results: number;
  revenue: number;
  active: boolean;
}

interface TreeSet {
  name: string;
  spend: number;
  impressions: number;
  clicks: number;
  results: number;
  revenue: number;
  active: boolean;
  ads: TreeAd[];
}

interface TreeCampaign {
  name: string;
  spend: number;
  impressions: number;
  clicks: number;
  results: number;
  revenue: number;
  active: boolean;
  sets: TreeSet[];
}

export const CampaignDrawer: React.FC<CampaignDrawerProps> = ({
  clientName,
  platform,
  campaigns,
  adHierarchy,
  initialCampaign,
  onClose,
}) => {
  const [q, setQ] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    initialCampaign ? { [`c:${initialCampaign}`]: true } : {},
  );

  const pm = getPlatformMeta(platform);

  const tree = useMemo<TreeCampaign[]>(() => {
    const platLc = platform.toLowerCase();
    const adRows = adHierarchy.filter((r) => r.platform.toLowerCase() === platLc);

    if (adRows.length > 0) {
      const campMap = new Map<string, Map<string, TreeAd[]>>();
      for (const r of adRows) {
        if (!campMap.has(r.campaign_name)) campMap.set(r.campaign_name, new Map());
        const setMap = campMap.get(r.campaign_name)!;
        if (!setMap.has(r.ad_set)) setMap.set(r.ad_set, []);
        const res = r.purchases + r.leads + r.messages + r.conversions;
        setMap.get(r.ad_set)!.push({
          name: r.ad_name,
          spend: r.spend,
          impressions: r.impressions,
          clicks: r.clicks,
          results: res,
          revenue: r.purchase_value,
          active: r.active_recent,
        });
      }

      const out: TreeCampaign[] = [];
      for (const [cname, setMap] of campMap.entries()) {
        const sets: TreeSet[] = [];
        for (const [sname, ads] of setMap.entries()) {
          ads.sort((a, b) => b.spend - a.spend);
          sets.push({
            name: sname,
            spend: ads.reduce((a, x) => a + x.spend, 0),
            impressions: ads.reduce((a, x) => a + x.impressions, 0),
            clicks: ads.reduce((a, x) => a + x.clicks, 0),
            results: ads.reduce((a, x) => a + x.results, 0),
            revenue: ads.reduce((a, x) => a + x.revenue, 0),
            active: ads.some((x) => x.active),
            ads,
          });
        }
        sets.sort((a, b) => b.spend - a.spend);
        out.push({
          name: cname,
          spend: sets.reduce((a, x) => a + x.spend, 0),
          impressions: sets.reduce((a, x) => a + x.impressions, 0),
          clicks: sets.reduce((a, x) => a + x.clicks, 0),
          results: sets.reduce((a, x) => a + x.results, 0),
          revenue: sets.reduce((a, x) => a + x.revenue, 0),
          active: sets.some((x) => x.active),
          sets,
        });
      }
      out.sort((a, b) => b.spend - a.spend);
      return out;
    }

    return campaigns
      .filter((c) => c.platform.toLowerCase() === platLc)
      .map((c) => ({
        name: c.campaign_name,
        spend: c.spend_thb,
        impressions: c.impressions,
        clicks: c.clicks,
        results: c.purchases + c.leads + c.messages + c.conversions,
        revenue: c.purchase_value,
        active: c.active_recent,
        sets: [],
      }));
  }, [platform, campaigns, adHierarchy]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return tree
      .filter((c) => !activeOnly || c.active)
      .map((c) => {
        if (!term) return c;
        const cHit = c.name.toLowerCase().includes(term);
        const sets = c.sets
          .map((s) => {
            const sHit = s.name.toLowerCase().includes(term);
            const ads = s.ads.filter(
              (a) => (!activeOnly || a.active) && (cHit || sHit || a.name.toLowerCase().includes(term)),
            );
            if (cHit || sHit || ads.length) return { ...s, ads };
            return null;
          })
          .filter(Boolean) as TreeSet[];
        if (cHit || sets.length) return { ...c, sets };
        return null;
      })
      .filter(Boolean) as TreeCampaign[];
  }, [tree, q, activeOnly]);

  const totals = useMemo(() => {
    const spend = tree.reduce((a, c) => a + c.spend, 0);
    const nSets = tree.reduce((a, c) => a + c.sets.length, 0);
    const nAds = tree.reduce((a, c) => a + c.sets.reduce((b, s) => b + s.ads.length, 0), 0);
    return { spend, nSets, nAds };
  }, [tree]);

  const hasDeepTree = totals.nAds > 0;
  const allExpanded = hasDeepTree && filtered.every((c) => expanded[`c:${c.name}`]);

  const toggleAll = () => {
    if (allExpanded) {
      setExpanded({});
    } else {
      const next: Record<string, boolean> = {};
      for (const c of filtered) {
        next[`c:${c.name}`] = true;
        for (const s of c.sets) next[`s:${c.name}::${s.name}`] = true;
      }
      setExpanded(next);
    }
  };

  const fmtEff = (spend: number, res: number, rev: number) => {
    if (rev > 0 && spend > 0) return `${(rev / spend).toFixed(2)}×`;
    if (res > 0) return fmtThb(spend / res);
    return '—';
  };

  const fmtCtr = (clk: number, imp: number) =>
    imp > 0 ? `${((clk / imp) * 100).toFixed(2)}%` : '—';

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.32)',
          backdropFilter: 'blur(3px)',
          zIndex: 60,
        }}
      />
      <aside
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(760px, 100%)',
          background: '#FFFFFF',
          zIndex: 61,
          boxShadow: '-16px 0 40px rgba(15, 23, 42, 0.14)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <header
          style={{
            padding: '20px 24px 16px',
            borderBottom: `1px solid ${SURFACE.divider}`,
            display: 'grid',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: pm.color }} />
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {pm.label} Hierarchy
                </h3>
              </div>
              <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 3 }}>
                {clientName} · Last 30 days · {tree.length} campaigns
                {hasDeepTree ? ` · ${totals.nSets} ${pm.level2}s · ${totals.nAds} ads` : ''} ·{' '}
                {fmtThb(totals.spend)} total spend
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              style={{
                width: 32,
                height: 32,
                border: 0,
                background: SURFACE.mutedBg,
                borderRadius: 8,
                cursor: 'pointer',
                color: INK.secondary,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search
                size={14}
                strokeWidth={1.9}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: INK.subtle,
                  pointerEvents: 'none',
                }}
              />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search campaign, ${pm.level2}, or ad…`}
                className="cc-input"
                style={{ width: '100%', paddingLeft: 32 }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="cc-chip"
                data-active={activeOnly}
                onClick={() => setActiveOnly((v) => !v)}
              >
                Active (3D)
              </button>
              {hasDeepTree && (
                <button type="button" className="cc-btn cc-btn-sm" onClick={toggleAll}>
                  {allExpanded ? 'Collapse All' : 'Expand All'}
                </button>
              )}
            </div>
          </div>
        </header>

        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(220px, 2fr) 92px 76px 84px 66px',
              gap: 12,
              padding: '8px 24px',
              fontSize: 11.5,
              fontWeight: 600,
              color: INK.subtle,
              borderBottom: `1px solid ${SURFACE.divider}`,
            }}
          >
            <span>Campaign / {pm.level2} / Ad</span>
            <span style={{ textAlign: 'right' }}>Spend</span>
            <span style={{ textAlign: 'right' }}>Results</span>
            <span style={{ textAlign: 'right' }}>ROAS / CPR</span>
            <span style={{ textAlign: 'right' }}>CTR</span>
          </div>

          {filtered.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: INK.muted, fontSize: 13.5 }}>
              No matching campaigns found.
            </div>
          ) : (
            filtered.map((c) => {
              const cKey = `c:${c.name}`;
              const cOpen = !!expanded[cKey];
              return (
                <div key={c.name} style={{ borderBottom: `1px solid ${SURFACE.divider}` }}>
                  <button
                    type="button"
                    onClick={() =>
                      c.sets.length > 0 && setExpanded((prev) => ({ ...prev, [cKey]: !prev[cKey] }))
                    }
                    className="cc-row-btn"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(220px, 2fr) 92px 76px 84px 66px',
                      gap: 12,
                      padding: '12px 24px',
                      alignItems: 'center',
                      borderBottom: 0,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      {c.sets.length > 0 ? (
                        cOpen ? <ChevronDown size={14} style={{ flexShrink: 0, color: INK.muted }} /> : <ChevronRight size={14} style={{ flexShrink: 0, color: INK.muted }} />
                      ) : (
                        <span style={{ width: 14, flexShrink: 0 }} />
                      )}
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: 13.5,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={c.name}
                      >
                        {c.name}
                      </span>
                    </span>
                    <span style={{ textAlign: 'right', fontWeight: 600, fontSize: 13 }}>{fmtThb(c.spend)}</span>
                    <span style={{ textAlign: 'right', fontSize: 13 }}>{fmtNum(Math.round(c.results))}</span>
                    <span style={{ textAlign: 'right', fontWeight: 600, fontSize: 13 }}>
                      {fmtEff(c.spend, c.results, c.revenue)}
                    </span>
                    <span style={{ textAlign: 'right', fontSize: 12.5, color: INK.muted }}>
                      {fmtCtr(c.clicks, c.impressions)}
                    </span>
                  </button>

                  {cOpen &&
                    c.sets.map((s) => {
                      const sKey = `s:${c.name}::${s.name}`;
                      const sOpen = !!expanded[sKey];
                      return (
                        <div key={s.name} style={{ background: SURFACE.subtleBg }}>
                          <button
                            type="button"
                            onClick={() => setExpanded((prev) => ({ ...prev, [sKey]: !prev[sKey] }))}
                            className="cc-row-btn"
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'minmax(220px, 2fr) 92px 76px 84px 66px',
                              gap: 12,
                              padding: '10px 24px 10px 44px',
                              alignItems: 'center',
                              borderTop: `1px solid ${SURFACE.divider}`,
                              borderBottom: 0,
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                              {sOpen ? <ChevronDown size={13} style={{ flexShrink: 0, color: BRAND.primary }} /> : <ChevronRight size={13} style={{ flexShrink: 0, color: INK.subtle }} />}
                              <span
                                style={{
                                  fontWeight: 500,
                                  fontSize: 13,
                                  color: INK.secondary,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                                title={s.name}
                              >
                                {s.name}
                              </span>
                            </span>
                            <span style={{ textAlign: 'right', fontSize: 12.5, fontWeight: 600 }}>{fmtThb(s.spend)}</span>
                            <span style={{ textAlign: 'right', fontSize: 12.5 }}>{fmtNum(Math.round(s.results))}</span>
                            <span style={{ textAlign: 'right', fontSize: 12.5, fontWeight: 600 }}>
                              {fmtEff(s.spend, s.results, s.revenue)}
                            </span>
                            <span style={{ textAlign: 'right', fontSize: 12, color: INK.muted }}>
                              {fmtCtr(s.clicks, s.impressions)}
                            </span>
                          </button>

                          {sOpen &&
                            s.ads.map((a) => (
                              <div
                                key={a.name}
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'minmax(220px, 2fr) 92px 76px 84px 66px',
                                  gap: 12,
                                  padding: '8px 24px 8px 66px',
                                  fontSize: 12.5,
                                  color: INK.muted,
                                  borderTop: `1px solid ${SURFACE.divider}`,
                                  background: '#FFFFFF',
                                }}
                              >
                                <span
                                  style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                  title={a.name}
                                >
                                  {a.name}
                                </span>
                                <span style={{ textAlign: 'right' }}>{fmtThb(a.spend)}</span>
                                <span style={{ textAlign: 'right' }}>{fmtNum(Math.round(a.results))}</span>
                                <span style={{ textAlign: 'right', fontWeight: 500, color: INK.primary }}>
                                  {fmtEff(a.spend, a.results, a.revenue)}
                                </span>
                                <span style={{ textAlign: 'right' }}>{fmtCtr(a.clicks, a.impressions)}</span>
                              </div>
                            ))}
                        </div>
                      );
                    })}
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
};
