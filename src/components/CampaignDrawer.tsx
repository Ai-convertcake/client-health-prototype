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
    const imp = tree.reduce((a, c) => a + c.impressions, 0);
    const clk = tree.reduce((a, c) => a + c.clicks, 0);
    const res = tree.reduce((a, c) => a + c.results, 0);
    const rev = tree.reduce((a, c) => a + c.revenue, 0);
    const nSets = tree.reduce((a, c) => a + c.sets.length, 0);
    const nAds = tree.reduce((a, c) => a + c.sets.reduce((b, s) => b + s.ads.length, 0), 0);
    return { spend, imp, clk, res, rev, nSets, nAds };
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
          background: 'rgba(17, 24, 39, 0.3)',
          backdropFilter: 'blur(2px)',
          zIndex: 40,
        }}
      />
      <aside
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(740px, 100%)',
          background: '#FFFFFF',
          zIndex: 41,
          boxShadow: '-16px 0 40px rgba(15, 23, 42, 0.14)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <header
          style={{
            padding: '22px 26px 18px',
            borderBottom: `1px solid ${SURFACE.divider}`,
            display: 'grid',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: pm.color }} />
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {pm.label}
                </h3>
              </div>
              <div style={{ fontSize: 13, color: INK.muted, marginTop: 3 }}>
                {clientName} · ย้อนหลัง 30 วัน · {tree.length} แคมเปญ
                {hasDeepTree ? ` · ${totals.nSets} ${pm.level2} · ${totals.nAds} ชิ้นงาน` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              style={{
                width: 34,
                height: 34,
                flex: 'none',
                border: 0,
                background: SURFACE.subtleBg,
                borderRadius: 10,
                cursor: 'pointer',
                color: INK.secondary,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={17} strokeWidth={2} />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search
                size={14}
                strokeWidth={1.8}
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
                placeholder={`ค้นหา Campaign, ${pm.level2}, หรือชื่อ Ad…`}
                className="cc-input"
                style={{ width: '100%', paddingLeft: 32 }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button
                type="button"
                onClick={() => setActiveOnly((v) => !v)}
                style={{
                  border: 0,
                  background: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  color: INK.secondary,
                }}
              >
                <span
                  style={{
                    width: 32,
                    height: 18,
                    borderRadius: 9,
                    background: activeOnly ? BRAND.primary : '#D1D5DB',
                    padding: 2,
                    display: 'flex',
                    justifyContent: activeOnly ? 'flex-end' : 'flex-start',
                    transition: 'background-color 150ms ease-out',
                  }}
                >
                  <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#FFFFFF' }} />
                </span>
                เฉพาะที่รันอยู่ (3 วัน)
              </button>

              {hasDeepTree && (
                <button
                  type="button"
                  onClick={toggleAll}
                  style={{
                    border: 0,
                    background: 'none',
                    color: BRAND.primary,
                    cursor: 'pointer',
                    fontSize: 12.5,
                    fontWeight: 600,
                    padding: 0,
                  }}
                >
                  {allExpanded ? 'พับทั้งหมด' : 'ขยายทั้งหมด'}
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: INK.muted }}>งบ 30 วัน</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{fmtThb(totals.spend)}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: INK.muted }}>ผลลัพธ์</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{fmtNum(Math.round(totals.res))}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: INK.muted }}>{totals.rev > 0 ? 'ROAS' : 'Cost / Result'}</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{fmtEff(totals.spend, totals.res, totals.rev)}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: INK.muted }}>CTR</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{fmtCtr(totals.clk, totals.imp)}</div>
            </div>
          </div>
        </header>

        <div style={{ flex: 1, overflow: 'auto' }}>
          <div style={{ minWidth: 580 }}>
            <div
              style={{
                position: 'sticky',
                top: 0,
                background: '#FFFFFF',
                zIndex: 1,
                display: 'grid',
                gridTemplateColumns: 'minmax(220px, 2.2fr) repeat(4, minmax(72px, 1fr))',
                gap: 12,
                padding: '10px 26px',
                fontSize: 12,
                fontWeight: 500,
                color: INK.subtle,
                borderBottom: `1px solid ${SURFACE.divider}`,
              }}
            >
              <span>Campaign / {pm.level2} / Ad</span>
              <span style={{ textAlign: 'right' }}>งบ</span>
              <span style={{ textAlign: 'right' }}>ผลลัพธ์</span>
              <span style={{ textAlign: 'right' }}>{totals.rev > 0 ? 'ROAS' : 'Cost/Res'}</span>
              <span style={{ textAlign: 'right' }}>CTR</span>
            </div>

            {filtered.map((c) => {
              const cKey = `c:${c.name}`;
              const cOpen = !!q.trim() || !!expanded[cKey];
              return (
                <React.Fragment key={cKey}>
                  <div
                    onClick={() =>
                      c.sets.length > 0 &&
                      setExpanded((prev) => ({ ...prev, [cKey]: !prev[cKey] }))
                    }
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(220px, 2.2fr) repeat(4, minmax(72px, 1fr))',
                      gap: 12,
                      padding: '12px 26px',
                      borderBottom: `1px solid ${SURFACE.divider}`,
                      alignItems: 'center',
                      cursor: c.sets.length > 0 ? 'pointer' : 'default',
                      background: '#FFFFFF',
                      fontSize: 13.5,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <span style={{ width: 16, flex: 'none', color: INK.muted, display: 'inline-flex', justifyContent: 'center' }}>
                        {c.sets.length > 0 ? (
                          cOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />
                        ) : null}
                      </span>
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          flex: 'none',
                          borderRadius: '50%',
                          background: c.active ? '#22A565' : '#C2C8D0',
                        }}
                      />
                      <span style={{ minWidth: 0 }}>
                        <span
                          style={{
                            display: 'block',
                            fontWeight: 650,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={c.name}
                        >
                          {c.name}
                        </span>
                        <span style={{ display: 'block', fontSize: 11.5, color: INK.subtle }}>
                          Campaign · {c.active ? 'รันอยู่' : 'หยุดพัก'}
                        </span>
                      </span>
                    </span>
                    <span style={{ textAlign: 'right', fontWeight: 650 }}>{fmtThb(c.spend)}</span>
                    <span style={{ textAlign: 'right' }}>{fmtNum(Math.round(c.results))}</span>
                    <span style={{ textAlign: 'right', fontWeight: 650 }}>{fmtEff(c.spend, c.results, c.revenue)}</span>
                    <span style={{ textAlign: 'right', color: INK.secondary }}>{fmtCtr(c.clicks, c.impressions)}</span>
                  </div>

                  {cOpen &&
                    c.sets.map((s) => {
                      const sKey = `s:${c.name}::${s.name}`;
                      const sOpen = !!q.trim() || !!expanded[sKey];
                      return (
                        <React.Fragment key={sKey}>
                          <div
                            onClick={() =>
                              setExpanded((prev) => ({ ...prev, [sKey]: !prev[sKey] }))
                            }
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'minmax(220px, 2.2fr) repeat(4, minmax(72px, 1fr))',
                              gap: 12,
                              padding: '10px 26px',
                              borderBottom: `1px solid ${SURFACE.divider}`,
                              alignItems: 'center',
                              cursor: 'pointer',
                              background: SURFACE.subtleBg,
                              fontSize: 13,
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, paddingLeft: 20 }}>
                              <span style={{ width: 16, flex: 'none', color: INK.muted, display: 'inline-flex', justifyContent: 'center' }}>
                                {sOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              </span>
                              <span
                                style={{
                                  width: 6,
                                  height: 6,
                                  flex: 'none',
                                  borderRadius: '50%',
                                  background: s.active ? '#22A565' : '#C2C8D0',
                                }}
                              />
                              <span style={{ minWidth: 0 }}>
                                <span
                                  style={{
                                    display: 'block',
                                    fontWeight: 500,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                  title={s.name}
                                >
                                  {s.name}
                                </span>
                                <span style={{ display: 'block', fontSize: 11, color: INK.subtle }}>
                                  {pm.level2} · {s.ads.length} ads
                                </span>
                              </span>
                            </span>
                            <span style={{ textAlign: 'right', fontWeight: 500 }}>{fmtThb(s.spend)}</span>
                            <span style={{ textAlign: 'right' }}>{fmtNum(Math.round(s.results))}</span>
                            <span style={{ textAlign: 'right', fontWeight: 600 }}>{fmtEff(s.spend, s.results, s.revenue)}</span>
                            <span style={{ textAlign: 'right', color: INK.secondary }}>{fmtCtr(s.clicks, s.impressions)}</span>
                          </div>

                          {sOpen &&
                            s.ads.map((a, idx) => (
                              <div
                                key={`${sKey}::${idx}`}
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'minmax(220px, 2.2fr) repeat(4, minmax(72px, 1fr))',
                                  gap: 12,
                                  padding: '9px 26px',
                                  borderBottom: `1px solid ${SURFACE.divider}`,
                                  alignItems: 'center',
                                  background: SURFACE.pageBg,
                                  fontSize: 12.5,
                                }}
                              >
                                <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, paddingLeft: 42 }}>
                                  <span
                                    style={{
                                      width: 5,
                                      height: 5,
                                      flex: 'none',
                                      borderRadius: '50%',
                                      background: a.active ? '#22A565' : '#C2C8D0',
                                    }}
                                  />
                                  <span style={{ minWidth: 0 }}>
                                    <span
                                      style={{
                                        display: 'block',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                      title={a.name}
                                    >
                                      {a.name}
                                    </span>
                                    <span style={{ display: 'block', fontSize: 11, color: INK.subtle }}>
                                      Ad · {a.active ? 'รันอยู่' : 'หยุดพัก'}
                                    </span>
                                  </span>
                                </span>
                                <span style={{ textAlign: 'right' }}>{fmtThb(a.spend)}</span>
                                <span style={{ textAlign: 'right' }}>{fmtNum(Math.round(a.results))}</span>
                                <span style={{ textAlign: 'right', fontWeight: 600 }}>{fmtEff(a.spend, a.results, a.revenue)}</span>
                                <span style={{ textAlign: 'right', color: INK.secondary }}>{fmtCtr(a.clicks, a.impressions)}</span>
                              </div>
                            ))}
                        </React.Fragment>
                      );
                    })}
                </React.Fragment>
              );
            })}

            {filtered.length === 0 && (
              <p style={{ margin: 0, padding: '24px 26px', color: INK.muted, fontSize: 13 }}>
                ไม่พบแคมเปญที่ตรงกับคำค้นหา
              </p>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
