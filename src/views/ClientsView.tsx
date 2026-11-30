import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Kanban,
  List,
  Search,
  Users,
  X,
} from 'lucide-react';
import { Sparkline } from '../components/Sparkline';
import {
  AvatarBadge,
  BrandMark,
  TargetProgressBar,
} from '../components/StatusPill';
import { getAlertRule } from '../config/alertRules';
import { BRAND, INK, STATUS_STYLE, SURFACE, type RiskKey } from '../config/theme';
import type { ClientListItem, ComplaintsFeedResponse } from '../types';
import { fmtKpiValue, fmtShortDate, fmtThb, isHigherBetter } from '../utils/format';

interface ClientsViewProps {
  clients: ClientListItem[];
  complaints?: ComplaintsFeedResponse | null;
  asOfDate?: string;
  riskFilter: 'all' | RiskKey;
  onRiskFilterChange: (r: 'all' | RiskKey) => void;
  pmFilter: string;
  onPmFilterChange: (pm: string) => void;
  first90Only: boolean;
  onFirst90Change: (v: boolean) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenClient: (client: string) => void;
}

type LayoutMode = 'table' | 'board' | 'pm';
type SortKey = 'risk' | 'spend' | 'pacing';

const LANES: { key: RiskKey; title: string; subtitle: string }[] = [
  { key: 'red', title: 'Critical', subtitle: 'ต้องรีบจัดการทันที' },
  { key: 'yellow', title: 'Watch', subtitle: 'มีสัญญาณเตือน ควรติดตาม' },
  { key: 'green', title: 'On Track', subtitle: 'ผลงานและภาพรวมปกติ' },
];

function prettyIndustry(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  complaints,
  asOfDate,
  riskFilter,
  onRiskFilterChange,
  pmFilter,
  onPmFilterChange,
  first90Only,
  onFirst90Change,
  searchQuery,
  onSearchChange,
  onOpenClient,
}) => {
  const [spendPositiveOnly, setSpendPositiveOnly] = useState(true);
  const [paidOnly, setPaidOnly] = useState(false);
  const [slackAwaitingOnly, setSlackAwaitingOnly] = useState(false);
  const [layout, setLayout] = useState<LayoutMode>('table');
  const [sortBy, setSortBy] = useState<SortKey>('risk');
  const [collapseOnTrack, setCollapseOnTrack] = useState(false);
  const [laneLimits, setLaneLimits] = useState<Record<RiskKey, number>>({
    red: 15,
    yellow: 15,
    green: 12,
  });

  const complaintsByClient = useMemo(() => {
    const map = new Map<string, { awaiting: number; replied: number }>();
    for (const item of complaints?.items ?? []) {
      const key = (item.client || item.client_raw || '').trim().toLowerCase();
      if (!key) continue;
      const prev = map.get(key) ?? { awaiting: 0, replied: 0 };
      if (item.team_replied) prev.replied += 1;
      else prev.awaiting += 1;
      map.set(key, prev);
    }
    return map;
  }, [complaints]);

  const pms = useMemo(() => {
    const set = new Set<string>();
    for (const c of clients) set.add(c.pm?.trim() || 'Unassigned');
    return Array.from(set).sort();
  }, [clients]);

  const scoped = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clients.filter((c) => {
      if (spendPositiveOnly && (c.spend_30d_thb ?? 0) <= 0) return false;
      if (pmFilter !== 'all' && (c.pm?.trim() || 'Unassigned') !== pmFilter) return false;
      if (paidOnly && !c.is_paid_media) return false;
      if (first90Only && !c.first_90_days) return false;
      if (slackAwaitingOnly) {
        const cs = complaintsByClient.get(c.client.trim().toLowerCase());
        if (!cs || cs.awaiting === 0) return false;
      }
      if (
        q &&
        !c.client.toLowerCase().includes(q) &&
        !(c.industry || '').toLowerCase().includes(q) &&
        !(c.pm || '').toLowerCase().includes(q) &&
        !(c.primary_kpi_metric || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    clients,
    spendPositiveOnly,
    pmFilter,
    paidOnly,
    first90Only,
    slackAwaitingOnly,
    complaintsByClient,
    searchQuery,
  ]);

  const awaitingClientsCount = useMemo(
    () =>
      clients.filter(
        (c) =>
          (!spendPositiveOnly || (c.spend_30d_thb ?? 0) > 0) &&
          (complaintsByClient.get(c.client.trim().toLowerCase())?.awaiting ?? 0) > 0,
      ).length,
    [clients, spendPositiveOnly, complaintsByClient],
  );

  const counts = useMemo(
    () => ({
      all: scoped.length,
      red: scoped.filter((c) => c.risk_level === 'red').length,
      yellow: scoped.filter((c) => c.risk_level === 'yellow').length,
      green: scoped.filter((c) => c.risk_level === 'green').length,
    }),
    [scoped],
  );

  const filtered = useMemo(() => {
    const list = scoped.filter((c) => riskFilter === 'all' || c.risk_level === riskFilter);
    if (sortBy === 'spend') {
      return [...list].sort((a, b) => (b.spend_30d_thb ?? 0) - (a.spend_30d_thb ?? 0));
    }
    if (sortBy === 'pacing') {
      return [...list].sort((a, b) => (a.primary_pacing_pct ?? 999) - (b.primary_pacing_pct ?? 999));
    }
    return list;
  }, [scoped, riskFilter, sortBy]);

  const byPmGroups = useMemo(() => {
    const map = new Map<string, ClientListItem[]>();
    for (const c of filtered) {
      const k = c.pm?.trim() || 'Unassigned';
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(c);
    }
    return Array.from(map.entries()).sort((a, b) => {
      const aRed = a[1].filter((x) => x.risk_level === 'red').length;
      const bRed = b[1].filter((x) => x.risk_level === 'red').length;
      if (bRed !== aRed) return bRed - aRed;
      return b[1].length - a[1].length;
    });
  }, [filtered]);

  const hasActiveFilters =
    riskFilter !== 'all' ||
    pmFilter !== 'all' ||
    !spendPositiveOnly ||
    paidOnly ||
    first90Only ||
    slackAwaitingOnly ||
    searchQuery.trim() !== '';

  const clearFilters = () => {
    onRiskFilterChange('all');
    onPmFilterChange('all');
    setSpendPositiveOnly(true);
    setPaidOnly(false);
    setSlackAwaitingOnly(false);
    onFirst90Change(false);
    onSearchChange('');
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Header + View Switcher (List first as CEO Home Screen) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 25,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.2,
              color: INK.primary,
            }}
          >
            Clients
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 13.5, color: INK.muted }}>
            แสดง {filtered.length} จาก {clients.length} ราย · เรียงตามความเสี่ยงจากวิกฤตไปปกติ
            {asOfDate ? ` · อัปเดต ${fmtShortDate(asOfDate)}` : ''}
          </p>
        </div>

        <div className="cc-seg" role="tablist" aria-label="Client view mode">
          <button
            type="button"
            role="tab"
            aria-selected={layout === 'table'}
            data-active={layout === 'table'}
            onClick={() => setLayout('table')}
          >
            <List size={14} strokeWidth={1.9} />
            List
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={layout === 'board'}
            data-active={layout === 'board'}
            onClick={() => setLayout('board')}
          >
            <Kanban size={14} strokeWidth={1.9} />
            Board
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={layout === 'pm'}
            data-active={layout === 'pm'}
            onClick={() => setLayout('pm')}
          >
            <Users size={14} strokeWidth={1.9} />
            By PM
          </button>
        </div>
      </div>

      {/* Compact Filter Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div className="cc-inline-tabs">
          {(
            [
              ['all', `All (${counts.all})`, null],
              ['red', `Critical (${counts.red})`, STATUS_STYLE.red.dot],
              ['yellow', `Watch (${counts.yellow})`, STATUS_STYLE.yellow.dot],
              ['green', `On Track (${counts.green})`, STATUS_STYLE.green.dot],
            ] as const
          ).map(([id, label, dot]) => (
            <button
              key={id}
              type="button"
              data-active={riskFilter === id}
              onClick={() => onRiskFilterChange(id)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              {dot && (
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: dot,
                    flexShrink: 0,
                  }}
                />
              )}
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              strokeWidth={1.9}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: INK.subtle,
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter client, PM…"
              className="cc-input"
              style={{ paddingLeft: 30, paddingRight: searchQuery ? 26 : 10, width: 146 }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: 7,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 0,
                  background: 'none',
                  cursor: 'pointer',
                  color: INK.subtle,
                  display: 'inline-flex',
                  padding: 2,
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={pmFilter}
            onChange={(e) => onPmFilterChange(e.target.value)}
            className="cc-input"
            aria-label="Filter by PM"
            style={{ padding: '0 10px' }}
          >
            <option value="all">All PMs ({pms.length})</option>
            {pms.map((p) => (
              <option key={p} value={p}>
                PM: {p}
              </option>
            ))}
          </select>

          {awaitingClientsCount > 0 && (
            <button
              type="button"
              className="cc-chip"
              data-active={slackAwaitingOnly}
              onClick={() => setSlackAwaitingOnly((v) => !v)}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: slackAwaitingOnly ? '#FFFFFF' : '#E5484D',
                }}
              />
              Slack ({awaitingClientsCount})
            </button>
          )}

          <button
            type="button"
            className="cc-chip"
            data-active={spendPositiveOnly}
            onClick={() => setSpendPositiveOnly((v) => !v)}
            title="แสดงเฉพาะลูกค้าที่มีงบโฆษณา 30 วันมากกว่า ฿0 (คลิกเพื่อดูทั้งหมด)"
          >
            Spend &gt; 0
          </button>

          <button
            type="button"
            className="cc-chip"
            data-active={paidOnly}
            onClick={() => setPaidOnly((v) => !v)}
          >
            Paid Media
          </button>

          <button
            type="button"
            className="cc-chip"
            data-active={first90Only}
            onClick={() => onFirst90Change(!first90Only)}
          >
            First 90D
          </button>

          {layout === 'table' && (
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="cc-input"
              aria-label="Sort clients"
              style={{ padding: '0 10px' }}
            >
              <option value="risk">Sort: Risk</option>
              <option value="spend">Sort: Spend</option>
              <option value="pacing">Sort: Pacing</option>
            </select>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              style={{
                border: 0,
                background: 'none',
                color: BRAND.primary,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                padding: '0 4px',
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* VIEW 1: STATUS BOARD (Noteflow-inspired crisp columns & cards) */}
      {layout === 'board' && (
        <div className="grid-board-3">
          {LANES.filter((l) => riskFilter === 'all' || riskFilter === l.key).map((lane) => {
            const st = STATUS_STYLE[lane.key];
            const laneItems = scoped.filter((c) => c.risk_level === lane.key);
            const shown = laneItems.slice(0, laneLimits[lane.key]);
            return (
              <div key={lane.key} style={{ display: 'grid', gap: 12 }}>
                {/* Lane Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 4px 2px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 7,
                        fontSize: 13.5,
                        fontWeight: 650,
                        letterSpacing: '-0.01em',
                        color: INK.primary,
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: st.dot,
                          flexShrink: 0,
                        }}
                      />
                      {lane.title}
                    </span>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: INK.muted,
                        background: '#ECEFF4',
                        padding: '1px 7px',
                        borderRadius: 999,
                      }}
                    >
                      {laneItems.length}
                    </span>
                  </div>
                  <span style={{ fontSize: 12, color: INK.subtle }}>{lane.subtitle}</span>
                </div>

                {/* Lane Cards */}
                {shown.length === 0 ? (
                  <div
                    className="cc-panel"
                    style={{ padding: 24, textAlign: 'center', fontSize: 13, color: INK.subtle }}
                  >
                    ไม่พบลูกค้าในกลุ่ม {lane.title} ตามตัวกรองนี้
                  </div>
                ) : (
                  shown.map((c) => {
                    const rule = c.worst_alert_code ? getAlertRule(c.worst_alert_code) : null;
                    const teamNames = [c.pm, c.ad_op_1, c.ad_op_2].filter(Boolean) as string[];
                    const pacing = c.primary_pacing_pct;
                    const hasPacing = pacing != null && Number.isFinite(pacing);
                    const clampedPct = hasPacing ? Math.max(4, Math.min(100, pacing)) : 0;
                    const pctLabel = hasPacing ? (pacing > 999 ? '999%+' : `${Math.round(pacing)}%`) : null;
                    const barColor = !hasPacing
                      ? SURFACE.trackBg
                      : pacing >= 100
                        ? '#10B981'
                        : c.risk_level === 'red' || pacing < 75
                          ? '#E5484D'
                          : '#F59E0B';
                    const pctColor = !hasPacing
                      ? INK.subtle
                      : pacing >= 100
                        ? INK.primary
                        : INK.secondary;
                    const ind = prettyIndustry(c.industry);

                    return (
                      <button
                        key={c.client}
                        type="button"
                        onClick={() => onOpenClient(c.client)}
                        className="cc-card-interactive"
                        style={{
                          border: '1px solid rgba(15, 23, 42, 0.05)',
                          borderRadius: 14,
                          padding: '13px 15px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'grid',
                          gap: 10,
                          color: INK.primary,
                        }}
                      >
                        {/* Row 1: Brand Mark + Client Name + 30D Spend */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                          <BrandMark name={c.client} hasLogo={c.has_logo} size={34} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 8,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 14,
                                  fontWeight: 650,
                                  letterSpacing: '-0.01em',
                                  color: INK.primary,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                                title={c.client}
                              >
                                {c.client}
                              </span>
                              <span
                                style={{
                                  fontSize: 12.5,
                                  fontWeight: 600,
                                  color: INK.primary,
                                  whiteSpace: 'nowrap',
                                  flexShrink: 0,
                                }}
                              >
                                {fmtThb(c.spend_30d_thb, true)}
                              </span>
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                marginTop: 1,
                                fontSize: 12,
                                color: INK.muted,
                                overflow: 'hidden',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {c.primary_kpi_metric || (c.is_paid_media ? 'No Main KPI' : 'Non-Paid')}
                                {ind ? ` · ${ind}` : ''}
                              </span>
                              {c.first_90_days && (
                                <span
                                  style={{
                                    fontSize: 10.5,
                                    fontWeight: 600,
                                    color: INK.secondary,
                                    background: '#F4F6F8',
                                    border: `1px solid ${SURFACE.border}`,
                                    padding: '0 6px',
                                    lineHeight: '16px',
                                    borderRadius: 999,
                                    flexShrink: 0,
                                  }}
                                >
                                  90D
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Row 2: Compact Inline KPI Value / Target + Slim Neutral Progress Bar */}
                        <div style={{ display: 'grid', gap: 5 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'baseline',
                              gap: 8,
                              fontSize: 12.5,
                            }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 5, minWidth: 0 }}>
                              <strong style={{ fontWeight: 700, color: INK.primary }}>
                                {fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)}
                              </strong>
                              <span style={{ fontSize: 11.5, color: INK.subtle }}>
                                {c.primary_target_30d != null
                                  ? `/ ${fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}`
                                  : 'ยังไม่ตั้งเป้า'}
                              </span>
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 600, color: pctColor }}>
                              {pctLabel ?? '—'}
                            </span>
                          </div>
                          <div
                            style={{
                              height: 4,
                              borderRadius: 999,
                              background: SURFACE.trackBg,
                              overflow: 'hidden',
                            }}
                          >
                            {hasPacing && (
                              <div
                                style={{
                                  height: '100%',
                                  width: `${clampedPct}%`,
                                  borderRadius: 999,
                                  background: barColor,
                                }}
                              />
                            )}
                          </div>
                        </div>

                        {/* Row 3: Compact Footer — Quiet Status Reason + Neutral Team Avatars */}
                        <div
                          style={{
                            paddingTop: 8,
                            borderTop: `1px solid ${SURFACE.divider}`,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: 11.5,
                              fontWeight: 500,
                              color: rule ? INK.secondary : INK.subtle,
                              overflow: 'hidden',
                              minWidth: 0,
                            }}
                          >
                            {rule && (
                              <span
                                style={{
                                  width: 5,
                                  height: 5,
                                  borderRadius: '50%',
                                  background: st.dot,
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <span
                              style={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {rule ? rule.shortLabel : 'ทำผลงานได้ตามแผน'}
                            </span>
                          </span>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            {c.active_alert_count > 0 && (
                              <span
                                title={`${c.active_alert_count} active alerts`}
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: INK.secondary,
                                  background: '#F4F6F8',
                                  border: `1px solid ${SURFACE.border}`,
                                  padding: '0px 6px',
                                  lineHeight: '18px',
                                  borderRadius: 999,
                                }}
                              >
                                {c.active_alert_count}
                              </span>
                            )}
                            <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                              {teamNames.slice(0, 3).map((n, i) => (
                                <span key={`${n}-${i}`} style={{ marginLeft: i === 0 ? 0 : -6 }}>
                                  <AvatarBadge name={n} size={22} quiet />
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}

                {laneItems.length > laneLimits[lane.key] && (
                  <button
                    type="button"
                    className="cc-btn"
                    style={{ width: '100%' }}
                    onClick={() =>
                      setLaneLimits((prev) => ({ ...prev, [lane.key]: prev[lane.key] + 20 }))
                    }
                  >
                    แสดงเพิ่มเติม (เหลืออีก {laneItems.length - laneLimits[lane.key]} ราย)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: FULL-WIDTH RANKED ALL-CLIENTS TABLE (Default CEO Home Screen) */}
      {layout === 'table' && (
        <section className="cc-card" style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 1020 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'minmax(205px, 1.4fr) minmax(185px, 1.25fr) minmax(118px, 0.85fr) minmax(124px, 0.9fr) 110px 96px 86px 18px',
                gap: 14,
                padding: '11px 22px',
                fontSize: 12,
                fontWeight: 600,
                color: INK.subtle,
                borderBottom: `1px solid ${SURFACE.divider}`,
              }}
            >
              <span>Client</span>
              <span>Status &amp; What&apos;s Wrong</span>
              <span>Main KPI (30D)</span>
              <span>Target Pacing</span>
              <span>KPI Trend (30D)</span>
              <span style={{ textAlign: 'right' }}>30D Spend</span>
              <span>Team</span>
              <span />
            </div>

            {filtered.length === 0 ? (
              <div style={{ padding: '44px 24px', textAlign: 'center', color: INK.muted }}>
                ไม่พบลูกค้าที่ตรงกับเงื่อนไขการค้นหา
              </div>
            ) : (
              (() => {
                const useRiskGroups = sortBy === 'risk' && riskFilter === 'all';
                const sections: { lane: (typeof LANES)[number] | null; items: ClientListItem[] }[] =
                  useRiskGroups
                    ? LANES.map((lane) => ({
                        lane,
                        items: filtered.filter((c) => c.risk_level === lane.key),
                      })).filter((g) => g.items.length > 0)
                    : [{ lane: null, items: filtered }];

                return sections.map((sec, sIdx) => {
                  const isCollapsed = sec.lane?.key === 'green' && collapseOnTrack;
                  return (
                    <React.Fragment key={sec.lane ? sec.lane.key : 'all'}>
                      {sec.lane && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '9px 22px',
                            background: '#F8FAFC',
                            borderTop: sIdx > 0 ? `1px solid ${SURFACE.border}` : 0,
                            borderBottom: `1px solid ${SURFACE.divider}`,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              style={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                background: STATUS_STYLE[sec.lane.key].dot,
                                flexShrink: 0,
                              }}
                            />
                            <span
                              style={{
                                fontSize: 12.5,
                                fontWeight: 700,
                                color: INK.primary,
                                letterSpacing: '-0.01em',
                              }}
                            >
                              {sec.lane.title}
                            </span>
                            <span
                              style={{
                                fontSize: 11.5,
                                fontWeight: 600,
                                color: INK.muted,
                                background: '#ECEFF4',
                                padding: '0 7px',
                                lineHeight: '18px',
                                borderRadius: 999,
                              }}
                            >
                              {sec.items.length}
                            </span>
                            <span style={{ fontSize: 12, color: INK.subtle }}>
                              · {sec.lane.subtitle}
                            </span>
                          </div>
                          {sec.lane.key === 'green' && (
                            <button
                              type="button"
                              onClick={() => setCollapseOnTrack((v) => !v)}
                              style={{
                                border: 0,
                                background: 'none',
                                color: INK.muted,
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                                padding: '2px 4px',
                              }}
                            >
                              {collapseOnTrack ? `แสดงทั้งหมด (${sec.items.length})` : 'ซ่อนกลุ่มปกติ'}
                            </button>
                          )}
                        </div>
                      )}

                      {!isCollapsed &&
                        sec.items.map((c) => {
                          const hb = isHigherBetter(c.primary_metric_type);
                          const deltaGood =
                            c.primary_delta_pct == null
                              ? true
                              : hb
                                ? c.primary_delta_pct >= 0
                                : c.primary_delta_pct <= 0;
                          const rule = c.worst_alert_code ? getAlertRule(c.worst_alert_code) : null;
                          const ind = prettyIndustry(c.industry);
                          const teamNames = [c.pm, c.ad_op_1, c.ad_op_2].filter(Boolean) as string[];
                          const slackState = complaintsByClient.get(c.client.trim().toLowerCase());

                          return (
                            <button
                              key={c.client}
                              type="button"
                              onClick={() => onOpenClient(c.client)}
                              className="cc-row-btn"
                              style={{
                                display: 'grid',
                                gridTemplateColumns:
                                  'minmax(205px, 1.4fr) minmax(185px, 1.25fr) minmax(118px, 0.85fr) minmax(124px, 0.9fr) 110px 96px 86px 18px',
                                gap: 14,
                                padding: '11px 22px',
                                alignItems: 'center',
                              }}
                            >
                              {/* 1. Client + Logo + 90D */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                                <BrandMark name={c.client} hasLogo={c.has_logo} size={30} />
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                                    <span
                                      style={{
                                        fontWeight: 650,
                                        fontSize: 13.5,
                                        color: INK.primary,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                      title={c.client}
                                    >
                                      {c.client}
                                    </span>
                                    {c.first_90_days && (
                                      <span
                                        style={{
                                          fontSize: 10,
                                          fontWeight: 600,
                                          color: INK.secondary,
                                          background: '#F4F6F8',
                                          border: `1px solid ${SURFACE.border}`,
                                          padding: '0 5px',
                                          lineHeight: '16px',
                                          borderRadius: 999,
                                          flexShrink: 0,
                                        }}
                                      >
                                        90D
                                      </span>
                                    )}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 11.5,
                                      color: INK.muted,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {c.pm || 'Unassigned'}
                                    {ind ? ` · ${ind}` : c.is_paid_media ? '' : ' · Non-Paid'}
                                  </div>
                                </div>
                              </div>

                              {/* 2. Status & What's Wrong (Thai reason + Slack complaint status) */}
                              <div style={{ display: 'grid', gap: 3, minWidth: 0 }}>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    minWidth: 0,
                                    fontSize: 12.5,
                                    fontWeight: rule ? 550 : 400,
                                    color: rule ? INK.primary : INK.subtle,
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 6,
                                      height: 6,
                                      borderRadius: '50%',
                                      background: STATUS_STYLE[c.risk_level].dot,
                                      flexShrink: 0,
                                    }}
                                  />
                                  <span
                                    style={{
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {rule
                                      ? rule.shortLabel
                                      : c.kpi_months_missed_3m > 0
                                        ? `พลาดเป้า ${c.kpi_months_missed_3m}/${c.kpi_months_checked_3m} เดือน`
                                        : 'ทำผลงานได้ตามแผน'}
                                  </span>
                                  {rule && c.worst_alert_days_open != null && (
                                    <span style={{ fontSize: 11, color: INK.subtle, flexShrink: 0 }}>
                                      · {c.worst_alert_days_open}d
                                    </span>
                                  )}
                                </div>

                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    fontSize: 11,
                                    color: INK.subtle,
                                  }}
                                >
                                  {slackState && slackState.awaiting > 0 ? (
                                    <span
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        color: '#C42B30',
                                        fontWeight: 600,
                                      }}
                                    >
                                      <Clock size={11} strokeWidth={2.2} />
                                      รอทีมตอบใน Slack ({slackState.awaiting})
                                    </span>
                                  ) : slackState && slackState.replied > 0 ? (
                                    <span
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        color: '#047857',
                                        fontWeight: 500,
                                      }}
                                    >
                                      <CheckCircle2 size={11} strokeWidth={2.2} />
                                      ทีมตอบใน Slack แล้ว
                                    </span>
                                  ) : c.active_alert_count > 1 ? (
                                    <span>ทั้งหมด {c.active_alert_count} แจ้งเตือน</span>
                                  ) : null}
                                </div>
                              </div>

                              {/* 3. Main KPI (30D) */}
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 13.5, fontWeight: 700, color: INK.primary }}>
                                  {fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11.5,
                                    color: INK.muted,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {c.primary_kpi_metric || (c.is_paid_media ? 'No KPI' : 'Non-Paid')}
                                  {c.primary_target_30d != null
                                    ? ` · เป้า ${fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}`
                                    : ''}
                                </div>
                              </div>

                              {/* 4. Target Pacing (4px Red/Yellow/Green Progress Bar) */}
                              <TargetProgressBar
                                pacingPct={c.primary_pacing_pct}
                                riskLevel={c.risk_level}
                                compact
                                quiet
                              />

                              {/* 5. Main KPI 30D Rolling Trend Line Chart + Dashed Target + 14D Delta */}
                              <div
                                style={{ display: 'grid', gap: 3 }}
                                title={
                                  c.primary_kpi_metric
                                    ? `แนวโน้ม ${c.primary_kpi_metric} เฉลี่ย 7 วันย้อนหลัง 30 วัน (เส้นประ = เป้าหมาย)`
                                    : undefined
                                }
                              >
                                <Sparkline
                                  values={c.kpi_sparkline ?? []}
                                  target={c.primary_target_30d}
                                  color={
                                    c.primary_pacing_pct == null
                                      ? '#64748B'
                                      : c.primary_pacing_pct >= 100
                                        ? '#10B981'
                                        : c.risk_level === 'red' || c.primary_pacing_pct < 75
                                          ? '#E5484D'
                                          : '#F59E0B'
                                  }
                                  width={102}
                                  height={26}
                                  fill
                                />
                                {c.primary_delta_pct != null ? (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 2,
                                      fontSize: 11,
                                      fontWeight: 600,
                                      color: deltaGood ? '#047857' : '#C42B30',
                                    }}
                                  >
                                    {c.primary_delta_pct >= 0 ? (
                                      <ArrowUpRight size={11} />
                                    ) : (
                                      <ArrowDownRight size={11} />
                                    )}
                                    {Math.abs(c.primary_delta_pct).toFixed(0)}% (14D)
                                  </span>
                                ) : (
                                  <span style={{ fontSize: 11, color: INK.subtle }}>
                                    {(c.kpi_sparkline?.length ?? 0) >= 2 ? '30D rolling' : 'ไม่มีข้อมูลรายวัน'}
                                  </span>
                                )}
                              </div>

                              {/* 6. 30D Spend */}
                              <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: 13.5, fontWeight: 600, color: INK.primary }}>
                                  {fmtThb(c.spend_30d_thb, true)}
                                </div>
                                <div style={{ fontSize: 11, color: INK.subtle }}>
                                  {c.spend_mom_pct != null
                                    ? `${c.spend_mom_pct >= 0 ? '+' : ''}${c.spend_mom_pct.toFixed(0)}% MoM`
                                    : c.active_alert_count > 0
                                      ? `${c.active_alert_count} แจ้งเตือน`
                                      : 'ปกติ'}
                                </div>
                              </div>

                              {/* 7. Team Avatars */}
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                {teamNames.slice(0, 3).map((n, i) => (
                                  <AvatarBadge key={`${n}-${i}`} name={n} size={24} quiet />
                                ))}
                              </div>

                              <ChevronRight size={15} strokeWidth={1.8} style={{ color: INK.subtle }} />
                            </button>
                          );
                        })}
                    </React.Fragment>
                  );
                });
              })()
            )}
          </div>
        </section>
      )}

      {/* VIEW 3: GROUPED BY PM */}
      {layout === 'pm' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {byPmGroups.map(([pmName, list]) => {
            const red = list.filter((c) => c.risk_level === 'red').length;
            const yellow = list.filter((c) => c.risk_level === 'yellow').length;
            const spend = list.reduce((a, c) => a + (c.spend_30d_thb ?? 0), 0);
            return (
              <section key={pmName} className="cc-card">
                <header
                  style={{
                    padding: '16px 24px',
                    borderBottom: `1px solid ${SURFACE.divider}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <AvatarBadge name={pmName} size={30} quiet />
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: INK.primary }}>{pmName}</div>
                      <div style={{ fontSize: 12, color: INK.muted }}>
                        {list.length} ราย · งบ 30 วัน {fmtThb(spend, true)}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    {red > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: INK.primary }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: STATUS_STYLE.red.dot }} />
                        {red} Critical
                      </span>
                    )}
                    {yellow > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 500, color: INK.secondary }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: STATUS_STYLE.yellow.dot }} />
                        {yellow} Watch
                      </span>
                    )}
                  </div>
                </header>
                <div>
                  {list.map((c) => {
                    const rule = c.worst_alert_code ? getAlertRule(c.worst_alert_code) : null;
                    return (
                      <button
                        key={c.client}
                        type="button"
                        onClick={() => onOpenClient(c.client)}
                        className="cc-row-btn"
                        style={{
                          padding: '12px 24px',
                          display: 'grid',
                          gridTemplateColumns: 'minmax(180px, 1.3fr) minmax(130px, 1fr) 120px 100px 18px',
                          gap: 14,
                          alignItems: 'center',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <BrandMark name={c.client} hasLogo={c.has_logo} size={28} />
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: STATUS_STYLE[c.risk_level].dot,
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: 13.5,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {c.client}
                          </span>
                        </div>
                        <span style={{ fontSize: 12.5, color: INK.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {rule ? rule.shortLabel : c.primary_kpi_metric || 'ทำผลงานได้ตามแผน'}
                        </span>
                        <TargetProgressBar pacingPct={c.primary_pacing_pct} riskLevel={c.risk_level} compact quiet />
                        <span style={{ textAlign: 'right', fontSize: 13, fontWeight: 600 }}>
                          {fmtThb(c.spend_30d_thb, true)}
                        </span>
                        <ChevronRight size={14} style={{ color: INK.subtle }} />
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
