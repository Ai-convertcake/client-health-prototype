import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api';
import { AudiencesProvincesPanel } from '../components/AudiencesProvincesPanel';
import { CampaignDrawer } from '../components/CampaignDrawer';
import { ComplaintCard } from '../components/ComplaintCard';
import { CreativesPanel } from '../components/CreativesPanel';
import { HeroKpiChart } from '../components/HeroKpiChart';
import { MessagesPanel } from '../components/MessagesPanel';
import { SpendBarChart } from '../components/SpendBarChart';
import {
  AlertHumanBadge,
  AvatarBadge,
  BrandMark,
  RiskBadge,
  SourceBadge,
} from '../components/StatusPill';
import { TriageModal, type TriageAction } from '../components/TriageModal';
import { getAlertRule } from '../config/alertRules';
import { BRAND, getPlatformMeta, INK, SURFACE } from '../config/theme';
import type { AlertRow, ClientDetailResponse } from '../types';
import { fmtKpiValue, fmtMonth, fmtNum, fmtShortDate, fmtThb } from '../utils/format';

interface ClientDetailViewProps {
  detail: ClientDetailResponse;
  actor: string;
  onBack: () => void;
  onRefresh: () => void;
}

type DetailTab = 'performance' | 'creatives' | 'audiences' | 'messages';

export const ClientDetailView: React.FC<ClientDetailViewProps> = ({
  detail,
  actor,
  onBack,
  onRefresh,
}) => {
  const {
    health,
    roster,
    kpis,
    primary_kpi_series,
    primary_kpi_series_source,
    daily_spend,
    campaigns_30d,
    ad_hierarchy_30d,
    line_daily,
    kpi_history,
    alerts,
    complaints,
    kpi_comments,
  } = detail;

  const [ctab, setCtab] = useState<DetailTab>('performance');
  const [drawerPlatform, setDrawerPlatform] = useState<string | null>(null);
  const [drawerInitialCampaign, setDrawerInitialCampaign] = useState<string | null>(null);
  const [cbPlatform, setCbPlatform] = useState<string>('all');
  const [cbQuery, setCbQuery] = useState('');
  const [cbActiveOnly, setCbActiveOnly] = useState(false);
  const [cbLimit, setCbLimit] = useState(8);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [modal, setModal] = useState<{ alert: AlertRow; action: TriageAction } | null>(null);

  const platforms = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of campaigns_30d) {
      map.set(c.platform, (map.get(c.platform) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [campaigns_30d]);

  const totalCampSpend = useMemo(
    () => campaigns_30d.reduce((a, c) => a + c.spend_thb, 0),
    [campaigns_30d],
  );
  const maxCampSpend = useMemo(
    () => Math.max(...campaigns_30d.map((c) => c.spend_thb), 1),
    [campaigns_30d],
  );

  const filteredCampaigns = useMemo(() => {
    const q = cbQuery.trim().toLowerCase();
    return campaigns_30d.filter((c) => {
      if (cbPlatform !== 'all' && c.platform !== cbPlatform) return false;
      if (cbActiveOnly && !c.active_recent) return false;
      if (q && !c.campaign_name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [campaigns_30d, cbPlatform, cbActiveOnly, cbQuery]);

  const openAlerts = alerts.filter((a) => a.status === 'open' || a.status === 'acknowledged');
  const otherAlerts = alerts.filter((a) => a.status === 'snoozed' || a.status === 'resolved');

  const lineTotals = useMemo(() => {
    const client = line_daily.reduce((a, r) => a + r.client_messages, 0);
    const staff = line_daily.reduce((a, r) => a + r.staff_messages, 0);
    const maxSent = line_daily.reduce<number | null>(
      (acc, r) => (r.sentiment_max != null ? Math.max(acc ?? 0, r.sentiment_max) : acc),
      null,
    );
    return { client, staff, maxSent };
  }, [line_daily]);

  const teamMembers = useMemo(() => {
    const raw: [string, string | null | undefined][] = [
      ['PM', roster?.pm || health.pm],
      ['Ad Op', roster?.ad_op_1 || health.ad_op_1],
      ['Ad Op 2', roster?.ad_op_2 || health.ad_op_2],
      ['PL / AO', roster?.pl1_ao],
      ['PL / AE', roster?.pl2_ae],
      ['Creative', roster?.creative_1],
      ['Graphic', roster?.graphic_1],
      ['Copywriter', roster?.copy_1],
      ['SEO', roster?.seo_1],
    ];
    return raw.filter(([, name]) => Boolean(name && name.trim())) as [string, string][];
  }, [roster, health]);

  const handleReopen = async (code: string) => {
    setBusyKey(`${code}:reopen`);
    try {
      await api.reopenAlert(health.client, code);
      toast.success('Alert reopened');
      onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const confirmModal = async (note: string, snoozeDays: number) => {
    if (!modal) return;
    const { alert: a, action } = modal;
    if (action === 'ack') {
      await api.ackAlert(health.client, a.code, actor, note);
      toast.success('Alert acknowledged');
    } else if (action === 'snooze') {
      await api.snoozeAlert(health.client, a.code, actor, snoozeDays, note);
      toast.success(`Snoozed for ${snoozeDays} days`);
    } else {
      await api.resolveAlert(health.client, a.code, actor, note);
      toast.success('Alert resolved');
    }
    setModal(null);
    onRefresh();
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Client Header */}
      <div>
        <button
          type="button"
          onClick={onBack}
          style={{
            border: 0,
            background: 'none',
            padding: 0,
            color: INK.muted,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 500,
            marginBottom: 10,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <ArrowLeft size={14} strokeWidth={2} />
          Back to Clients
        </button>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <BrandMark name={health.client} hasLogo={health.has_logo} size={44} />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1
                  style={{
                    margin: 0,
                    fontSize: 28,
                    fontWeight: 700,
                    letterSpacing: '-0.03em',
                    lineHeight: 1.15,
                    color: INK.primary,
                  }}
                >
                  {health.client}
                </h1>
                <RiskBadge level={health.risk_level} />
                {health.first_90_days && (
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: BRAND.primary,
                      background: BRAND.primarySoft,
                      padding: '3px 10px',
                      borderRadius: 999,
                    }}
                  >
                    First 90 Days (Month {health.months_billed ?? 1})
                  </span>
                )}
              </div>
              <div style={{ color: INK.muted, marginTop: 4, fontSize: 13.5 }}>
                {health.industry || 'General'}
                {health.sub_industry ? ` · ${health.sub_industry}` : ''} · PM {health.pm || 'Unassigned'} ·
                Ad Op {[health.ad_op_1, health.ad_op_2].filter(Boolean).join(', ') || '—'}
                {roster?.effort ? ` · Tier ${roster.effort}` : ''}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: INK.muted }}>30D Ad Spend</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: INK.primary }}>
                {fmtThb(health.spend_30d_thb, true)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Executive Dossier: Left = Analytics & Deep Dives · Right = Sticky Action & Voice Rail */}
      <div className="grid-dossier">
        {/* LEFT COLUMN (65%): Analytics & Tabbed Deep-Dives */}
        <div style={{ display: 'grid', gap: 20, minWidth: 0 }}>
          <div className="cc-subtabs">
            {(
              [
                ['performance', 'Performance & Campaigns'],
                ['creatives', 'Creatives'],
                ['audiences', 'Audiences & Regions'],
                ['messages', 'Messages & CRM'],
              ] as [DetailTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="cc-subtab"
                data-active={ctab === id}
                onClick={() => setCtab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {ctab === 'creatives' && <CreativesPanel clientName={health.client} />}
          {ctab === 'audiences' && <AudiencesProvincesPanel clientName={health.client} />}
          {ctab === 'messages' && <MessagesPanel clientName={health.client} />}

          {ctab === 'performance' && (
            <div style={{ display: 'grid', gap: 20 }}>
              <HeroKpiChart
                health={health}
                series={primary_kpi_series}
                seriesSource={primary_kpi_series_source}
              />

              <SpendBarChart
                rows={daily_spend}
                onSelectPlatform={(pl) => {
                  setDrawerPlatform(pl);
                  setDrawerInitialCampaign(null);
                }}
              />

              {/* Campaign Breakdown */}
              <section className="cc-card">
                <div style={{ padding: '20px 24px 14px', display: 'grid', gap: 12 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Campaign Breakdown</h3>
                      <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                        30 วันล่าสุด · {campaigns_30d.length} แคมเปญ · คลิกแถวเพื่อเจาะลึก Ad set และโฆษณา
                      </div>
                    </div>

                    <button
                      type="button"
                      className="cc-chip"
                      data-active={cbActiveOnly}
                      onClick={() => setCbActiveOnly((v) => !v)}
                    >
                      Active last 3D
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="cc-chip"
                        data-active={cbPlatform === 'all'}
                        onClick={() => {
                          setCbPlatform('all');
                          setCbLimit(8);
                        }}
                      >
                        All ({campaigns_30d.length})
                      </button>
                      {platforms.map(([pl, cnt]) => {
                        const pm = getPlatformMeta(pl);
                        return (
                          <button
                            key={pl}
                            type="button"
                            className="cc-chip"
                            data-active={cbPlatform === pl}
                            onClick={() => {
                              setCbPlatform(pl);
                              setCbLimit(8);
                            }}
                          >
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: pm.color }} />
                            {pm.label} ({cnt})
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ position: 'relative' }}>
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
                        value={cbQuery}
                        onChange={(e) => setCbQuery(e.target.value)}
                        placeholder="Filter campaign…"
                        className="cc-input"
                        style={{ width: 195, paddingLeft: 32 }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <div style={{ minWidth: 660 }}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(200px, 2fr) minmax(125px, 1.15fr) 76px 86px 66px 76px',
                        gap: 12,
                        padding: '10px 24px',
                        fontSize: 12,
                        fontWeight: 600,
                        color: INK.subtle,
                        borderTop: `1px solid ${SURFACE.divider}`,
                        borderBottom: `1px solid ${SURFACE.divider}`,
                      }}
                    >
                      <span>Campaign</span>
                      <span>Spend · Share</span>
                      <span style={{ textAlign: 'right' }}>Results</span>
                      <span style={{ textAlign: 'right' }}>ROAS / CPR</span>
                      <span style={{ textAlign: 'right' }}>CTR</span>
                      <span>Status</span>
                    </div>

                    {filteredCampaigns.slice(0, cbLimit).map((c) => {
                      const pm = getPlatformMeta(c.platform);
                      const res = c.purchases + c.leads + c.messages + c.conversions;
                      const share = totalCampSpend > 0 ? (c.spend_thb / totalCampSpend) * 100 : 0;
                      const barW = (c.spend_thb / maxCampSpend) * 100;
                      const eff =
                        c.purchase_value > 0 && c.spend_thb > 0
                          ? `${(c.purchase_value / c.spend_thb).toFixed(2)}×`
                          : res > 0
                            ? fmtThb(c.spend_thb / res)
                            : '—';
                      const ctr = c.impressions > 0 ? `${((c.clicks / c.impressions) * 100).toFixed(2)}%` : '—';
                      return (
                        <button
                          key={`${c.platform}-${c.campaign_name}`}
                          type="button"
                          onClick={() => {
                            setDrawerPlatform(c.platform);
                            setDrawerInitialCampaign(c.campaign_name);
                          }}
                          className="cc-row-btn"
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'minmax(200px, 2fr) minmax(125px, 1.15fr) 76px 86px 66px 76px',
                            gap: 12,
                            padding: '12px 24px',
                            alignItems: 'center',
                            fontSize: 13,
                          }}
                        >
                          <span style={{ minWidth: 0 }}>
                            <span
                              style={{
                                display: 'block',
                                fontWeight: 600,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={c.campaign_name}
                            >
                              {c.campaign_name}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: INK.muted }}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: pm.color }} />
                              {pm.label} · Last {fmtShortDate(c.last_day)}
                            </span>
                          </span>

                          <span style={{ display: 'grid', gap: 5 }}>
                            <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                              <strong>{fmtThb(c.spend_thb, true)}</strong>
                              <span style={{ color: INK.subtle }}>{share.toFixed(0)}%</span>
                            </span>
                            <span style={{ display: 'block', height: 5, borderRadius: 999, background: SURFACE.trackBg }}>
                              <span
                                style={{
                                  display: 'block',
                                  height: 5,
                                  borderRadius: 999,
                                  width: `${barW.toFixed(1)}%`,
                                  background: pm.color,
                                }}
                              />
                            </span>
                          </span>

                          <span style={{ textAlign: 'right' }}>{fmtNum(Math.round(res))}</span>
                          <span style={{ textAlign: 'right', fontWeight: 600 }}>{eff}</span>
                          <span style={{ textAlign: 'right', color: INK.secondary }}>{ctr}</span>
                          <span>
                            <span
                              style={{
                                fontSize: 11.5,
                                fontWeight: 600,
                                color: c.active_recent ? '#047857' : INK.muted,
                                background: c.active_recent ? '#ECFDF5' : SURFACE.mutedBg,
                                padding: '2px 8px',
                                borderRadius: 999,
                              }}
                            >
                              {c.active_recent ? 'Active' : 'Paused'}
                            </span>
                          </span>
                        </button>
                      );
                    })}

                    {filteredCampaigns.length === 0 && (
                      <p style={{ margin: 0, padding: '24px', color: INK.muted, fontSize: 13 }}>
                        ไม่พบแคมเปญในช่วง 30 วันที่ผ่านมา
                      </p>
                    )}
                  </div>
                </div>

                {filteredCampaigns.length > cbLimit && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 24px',
                      borderTop: `1px solid ${SURFACE.divider}`,
                      fontSize: 12.5,
                    }}
                  >
                    <span style={{ color: INK.muted }}>
                      Showing {Math.min(cbLimit, filteredCampaigns.length)} of {filteredCampaigns.length} campaigns
                    </span>
                    <button type="button" className="cc-btn cc-btn-sm" onClick={() => setCbLimit((n) => n + 15)}>
                      Show more
                    </button>
                  </div>
                )}
              </section>

              {/* All Tracked KPIs */}
              {kpis.length > 0 && (
                <section className="cc-card" style={{ overflowX: 'auto' }}>
                  <div style={{ padding: '20px 24px 14px', borderBottom: `1px solid ${SURFACE.divider}` }}>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                      All Tracked KPIs ({kpis.length})
                    </h3>
                    <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                      เทียบผลงานจริง 30 วันและ 14 วันกับเป้าหมายที่ตั้งไว้
                    </div>
                  </div>
                  <div style={{ minWidth: 700 }}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '94px minmax(150px, 1.4fr) 92px 88px 88px 80px 88px 124px',
                        gap: 10,
                        padding: '10px 24px',
                        fontSize: 12,
                        fontWeight: 600,
                        color: INK.subtle,
                        borderBottom: `1px solid ${SURFACE.divider}`,
                      }}
                    >
                      <span>Level</span>
                      <span>Metric &amp; Channel</span>
                      <span style={{ textAlign: 'right' }}>30D Actual</span>
                      <span style={{ textAlign: 'right' }}>14D Actual</span>
                      <span style={{ textAlign: 'right' }}>Target</span>
                      <span style={{ textAlign: 'right' }}>Pacing</span>
                      <span style={{ textAlign: 'right' }}>30D Spend</span>
                      <span>Source</span>
                    </div>
                    {kpis.map((k) => (
                      <div
                        key={k.tracker_row}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '94px minmax(150px, 1.4fr) 92px 88px 88px 80px 88px 124px',
                          gap: 10,
                          padding: '12px 24px',
                          borderBottom: `1px solid ${SURFACE.divider}`,
                          alignItems: 'center',
                          fontSize: 13,
                        }}
                      >
                        <span
                          style={{
                            fontWeight: k.kpi_level === 'Main KPI' ? 700 : 500,
                            color: k.kpi_level === 'Main KPI' ? BRAND.primary : INK.muted,
                          }}
                        >
                          {k.kpi_level || 'KPI'}
                        </span>
                        <span style={{ minWidth: 0 }}>
                          <span style={{ display: 'block', fontWeight: 600 }}>{k.kpi_metric || '—'}</span>
                          <span style={{ fontSize: 11.5, color: INK.muted }}>{k.platform || '—'}</span>
                        </span>
                        <span style={{ textAlign: 'right', fontWeight: 600 }}>
                          {fmtKpiValue(k.perf_30d, k.metric_type, k.kpi_metric)}
                        </span>
                        <span style={{ textAlign: 'right' }}>
                          {fmtKpiValue(k.perf_14d, k.metric_type, k.kpi_metric)}
                        </span>
                        <span style={{ textAlign: 'right', color: INK.muted }}>
                          {fmtKpiValue(k.target_30d, k.metric_type, k.kpi_metric)}
                        </span>
                        <span
                          style={{
                            textAlign: 'right',
                            fontWeight: 700,
                            color:
                              k.pacing_30d_pct == null
                                ? INK.faint
                                : k.pacing_30d_pct >= 100
                                  ? '#047857'
                                  : k.pacing_30d_pct >= 85
                                    ? '#B45309'
                                    : '#C42B30',
                          }}
                        >
                          {k.pacing_30d_pct != null ? `${k.pacing_30d_pct.toFixed(0)}%` : '—'}
                        </span>
                        <span style={{ textAlign: 'right', color: INK.secondary }}>
                          {fmtThb(k.spend_30d, true)}
                        </span>
                        <span>
                          <SourceBadge source={k.source_used} />
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Bottom 2-Column Signals: LINE Activity + 12M KPI Track Record */}
              <div className="grid-2">
                <section className="cc-panel" style={{ display: 'grid', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>LINE Activity (30D)</h3>
                    <span style={{ fontSize: 12, color: INK.subtle }}>นับเฉพาะจำนวนข้อความ · ไม่เก็บข้อมูลส่วนบุคคล</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 12, color: INK.muted }}>Client Msgs</div>
                      <div style={{ fontSize: 22, fontWeight: 700 }}>{fmtNum(lineTotals.client)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: INK.muted }}>Team Replies</div>
                      <div style={{ fontSize: 22, fontWeight: 700 }}>{fmtNum(lineTotals.staff)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: INK.muted }}>Max Sentiment</div>
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 700,
                          color:
                            lineTotals.maxSent != null && lineTotals.maxSent >= 3
                              ? '#C42B30'
                              : lineTotals.maxSent != null && lineTotals.maxSent >= 2.5
                                ? '#B45309'
                                : '#047857',
                        }}
                      >
                        {lineTotals.maxSent != null ? lineTotals.maxSent.toFixed(1) : '—'}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: INK.muted,
                      borderTop: `1px solid ${SURFACE.divider}`,
                      paddingTop: 10,
                      display: 'grid',
                      gap: 4,
                    }}
                  >
                    <div>
                      ข้อความลูกค้าล่าสุด: <strong style={{ color: INK.primary }}>{fmtShortDate(health.last_client_line_day)}</strong>
                    </div>
                    <div>
                      ทีมตอบล่าสุด: <strong style={{ color: INK.primary }}>{fmtShortDate(health.last_staff_line_day)}</strong>
                    </div>
                  </div>
                </section>

                <section className="cc-panel" style={{ display: 'grid', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Monthly KPI Track Record</h3>
                    <span style={{ fontSize: 12, color: INK.subtle }}>ย้อนหลังสูงสุด 12 เดือน</span>
                  </div>
                  {kpi_history.length > 0 ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {kpi_history.slice(0, 12).map((m, idx) => (
                        <span
                          key={`${m.month}-${idx}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 600,
                            background: m.kpi_met ? '#ECFDF5' : '#FEF2F2',
                            color: m.kpi_met ? '#047857' : '#C42B30',
                          }}
                        >
                          {fmtMonth(m.month)} · {m.kpi_met ? 'ถึงเป้า' : 'ไม่ถึงเป้า'}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: 13, color: INK.muted }}>
                      ยังไม่มีประวัติผล KPI รายเดือนที่ปิดรอบแล้ว
                    </p>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT STICKY ACTION & VOICE RAIL (35%): Always visible beside charts! */}
        <aside style={{ display: 'grid', gap: 18, position: 'sticky', top: 76 }}>
          {/* 1. Client Complaints & Team Replies */}
          <section style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                Client Complaints ({complaints.length})
              </h2>
              <span style={{ fontSize: 12, color: INK.subtle }}>Slack #team-updates</span>
            </div>

            {complaints.length === 0 ? (
              <div className="cc-panel" style={{ padding: '16px 18px', fontSize: 13, color: INK.muted }}>
                ไม่มีเคสร้องเรียนจาก LINE หรือประชุมในช่วง 30 วันที่ผ่านมา
              </div>
            ) : (
              complaints.map((c) => (
                <ComplaintCard
                  key={`${c.post_ts}-${c.client_raw}-${c.source_type}`}
                  item={c}
                  compact
                />
              ))
            )}
          </section>

          {/* 2. Open Alerts & Quick Triage */}
          <section className="cc-card">
            <header
              style={{
                padding: '16px 18px 12px',
                borderBottom: `1px solid ${SURFACE.divider}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                Active Alerts ({openAlerts.length})
              </h2>
              {otherAlerts.length > 0 && (
                <span style={{ fontSize: 11.5, color: INK.subtle }}>{otherAlerts.length} archived</span>
              )}
            </header>

            {openAlerts.length === 0 ? (
              <div
                style={{
                  padding: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: '#047857',
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                <CheckCircle2 size={16} />
                ไม่มีแจ้งเตือนค้างสำหรับลูกค้ารายนี้
              </div>
            ) : (
              <div>
                {openAlerts.map((a) => {
                  const rule = getAlertRule(a.code);
                  return (
                    <div
                      key={a.code}
                      style={{
                        padding: '14px 18px',
                        borderBottom: `1px solid ${SURFACE.divider}`,
                        display: 'grid',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <AlertHumanBadge code={a.code} severity={a.severity} />
                        <span style={{ fontSize: 11.5, color: INK.subtle }}>Open {a.days_open}d</span>
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: INK.primary }}>
                        {rule.title}
                      </div>
                      <div style={{ fontSize: 12.5, color: INK.secondary, lineHeight: 1.5 }}>
                        {a.summary}
                      </div>
                      {a.ack_by && (
                        <div style={{ fontSize: 12, color: '#047857', fontWeight: 500 }}>
                          รับทราบแล้วโดย {a.ack_by}
                          {a.ack_note ? `: “${a.ack_note}”` : ''}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                        {a.status === 'open' ? (
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm cc-btn-primary"
                            disabled={busyKey !== null}
                            onClick={() => setModal({ alert: a, action: 'ack' })}
                          >
                            Acknowledge
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="cc-btn cc-btn-sm"
                              disabled={busyKey !== null}
                              onClick={() => setModal({ alert: a, action: 'ack' })}
                            >
                              Edit Note
                            </button>
                            <button
                              type="button"
                              className="cc-btn cc-btn-sm"
                              disabled={busyKey !== null}
                              onClick={() => handleReopen(a.code)}
                            >
                              Reopen
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          disabled={busyKey !== null}
                          onClick={() => setModal({ alert: a, action: 'snooze' })}
                        >
                          Snooze
                        </button>
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          disabled={busyKey !== null}
                          onClick={() => setModal({ alert: a, action: 'resolve' })}
                        >
                          Resolve
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. Weekly Ad Op KPI Notes */}
          {kpi_comments.length > 0 && (
            <section className="cc-panel" style={{ padding: '16px 18px', display: 'grid', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                Weekly Ad Op Notes ({kpi_comments.length})
              </h2>
              {kpi_comments.map((n, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gap: 8,
                    paddingTop: idx > 0 ? 12 : 0,
                    borderTop: idx > 0 ? `1px solid ${SURFACE.divider}` : 0,
                  }}
                >
                  <div style={{ fontSize: 12, color: INK.muted }}>
                    <strong style={{ color: INK.primary }}>{n.kpi_metric || 'KPI'}</strong> ·{' '}
                    {n.ad_op || 'Ad Op'}
                  </div>
                  {n.comment_this_week && (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: BRAND.primarySoft,
                        fontSize: 13,
                        lineHeight: 1.55,
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: BRAND.primary, marginBottom: 3 }}>
                        This Week
                      </div>
                      {n.comment_this_week}
                    </div>
                  )}
                  {n.comment_last_week && (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: SURFACE.subtleBg,
                        fontSize: 12.5,
                        color: INK.secondary,
                        lineHeight: 1.55,
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 600, color: INK.muted, marginBottom: 3 }}>
                        Last Week
                      </div>
                      {n.comment_last_week}
                    </div>
                  )}
                </div>
              ))}
            </section>
          )}

          {/* 4. Account Team Roster */}
          {teamMembers.length > 0 && (
            <section className="cc-panel" style={{ padding: '16px 18px', display: 'grid', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Account Team</h2>
              <div style={{ display: 'grid', gap: 8 }}>
                {teamMembers.map(([role, name]) => (
                  <div
                    key={`${role}-${name}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      fontSize: 13,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <AvatarBadge name={name} size={24} />
                      <span style={{ fontWeight: 600, color: INK.primary }}>{name}</span>
                    </span>
                    <span style={{ fontSize: 12, color: INK.subtle }}>{role}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

      {drawerPlatform && (
        <CampaignDrawer
          clientName={health.client}
          platform={drawerPlatform}
          campaigns={campaigns_30d}
          adHierarchy={ad_hierarchy_30d}
          initialCampaign={drawerInitialCampaign}
          onClose={() => setDrawerPlatform(null)}
        />
      )}

      {modal && (
        <TriageModal
          alert={modal.alert}
          action={modal.action}
          actor={actor}
          onCancel={() => setModal(null)}
          onConfirm={confirmModal}
        />
      )}
    </div>
  );
};
