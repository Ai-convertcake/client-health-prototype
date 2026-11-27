import React, { useMemo, useState } from 'react';
import { api } from '../api';
import { getAlertRule } from '../config/alertRules';
import { BRAND, getPlatformMeta, INK, SURFACE } from '../config/theme';
import type { ClientDetailResponse } from '../types';
import { fmtKpiValue, fmtMonth, fmtNum, fmtShortDate, fmtThb } from '../utils/format';
import { AudiencesProvincesPanel } from '../components/AudiencesProvincesPanel';
import { CampaignDrawer } from '../components/CampaignDrawer';
import { CreativesPanel } from '../components/CreativesPanel';
import { HeroKpiChart } from '../components/HeroKpiChart';
import { MessagesPanel } from '../components/MessagesPanel';
import { SpendBarChart } from '../components/SpendBarChart';
import { AlertCodeBadge, CategoryPill, RiskPill, SourceBadge } from '../components/StatusPill';
import { TriageModal, type TriageAction } from '../components/TriageModal';
import { ComplaintCard } from './ComplaintsView';
import type { AlertRow } from '../types';

interface ClientDetailViewProps {
  detail: ClientDetailResponse;
  actor: string;
  onBack: () => void;
  onRefresh: () => void;
}

export const ClientDetailView: React.FC<ClientDetailViewProps> = ({
  detail,
  actor,
  onBack,
  onRefresh,
}) => {
  const { health, roster, kpis, primary_kpi_series, primary_kpi_series_source, daily_spend, campaigns_30d, ad_hierarchy_30d, line_daily, kpi_history, lead_crm, alerts, complaints, kpi_comments } = detail;

  const [ctab, setCtab] = useState<'overview' | 'audiences' | 'creatives' | 'messages'>('overview');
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

  const handleReopen = async (code: string) => {
    setBusyKey(`${code}:reopen`);
    try {
      await api.reopenAlert(health.client, code);
      onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const confirmModal = async (note: string, snoozeDays: number) => {
    if (!modal) return;
    const { alert: a, action } = modal;
    if (action === 'ack') await api.ackAlert(health.client, a.code, actor, note);
    else if (action === 'snooze') await api.snoozeAlert(health.client, a.code, actor, snoozeDays, note);
    else await api.resolveAlert(health.client, a.code, actor, note);
    setModal(null);
    onRefresh();
  };

  const openAlerts = alerts.filter((a) => a.status === 'open' || a.status === 'acknowledged');
  const lineTotals = useMemo(() => {
    const client = line_daily.reduce((a, r) => a + r.client_messages, 0);
    const staff = line_daily.reduce((a, r) => a + r.staff_messages, 0);
    const maxSent = line_daily.reduce<number | null>(
      (acc, r) => (r.sentiment_max != null ? Math.max(acc ?? 0, r.sentiment_max) : acc),
      null,
    );
    return { client, staff, maxSent };
  }, [line_daily]);

  return (
    <div style={{ display: 'grid', gap: 24, maxWidth: 1120 }}>
      {/* Top Breadcrumb & Title */}
      <div>
        <button
          type="button"
          onClick={onBack}
          style={{
            border: 0,
            background: 'none',
            padding: 0,
            color: BRAND.primary,
            cursor: 'pointer',
            fontSize: 13,
            marginBottom: 10,
          }}
        >
          ← All clients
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
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 26, fontWeight: 620, letterSpacing: '-0.7px' }}>
                {health.client}
              </h2>
              {health.first_90_days && (
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: BRAND.primary,
                    background: BRAND.primarySoft,
                    padding: '2px 9px',
                    borderRadius: 999,
                  }}
                >
                  First 90 days ({health.months_billed ?? 1}m billed)
                </span>
              )}
            </div>
            <div style={{ color: INK.muted, marginTop: 3 }}>
              {health.industry || 'General'}
              {health.sub_industry ? ` (${health.sub_industry})` : ''} · PM {health.pm || 'Unassigned'} · Ad Op{' '}
              {[health.ad_op_1, health.ad_op_2].filter(Boolean).join(', ') || '—'}
              {roster?.effort ? ` · Tier ${roster.effort}` : ''} · Churn Risk Score{' '}
              <strong style={{ color: INK.primary }}>{health.churn_risk_score}/100</strong>
            </div>
          </div>
          <RiskPill level={health.risk_level} />
        </div>
      </div>

      {/* Convert Cake OS Client Detail Subtabs */}
      <div className="cc-subtabs" style={{ marginBottom: -4 }}>
        <button
          type="button"
          className="cc-subtab"
          data-active={ctab === 'overview'}
          onClick={() => setCtab('overview')}
        >
          Overview & KPIs
        </button>
        <button
          type="button"
          className="cc-subtab"
          data-active={ctab === 'audiences'}
          onClick={() => setCtab('audiences')}
        >
          Audiences & Provinces
        </button>
        <button
          type="button"
          className="cc-subtab"
          data-active={ctab === 'creatives'}
          onClick={() => setCtab('creatives')}
        >
          Creatives
        </button>
        <button
          type="button"
          className="cc-subtab"
          data-active={ctab === 'messages'}
          onClick={() => setCtab('messages')}
        >
          Messages & Leads
        </button>
      </div>

      {ctab === 'audiences' && <AudiencesProvincesPanel clientName={health.client} />}
      {ctab === 'creatives' && <CreativesPanel clientName={health.client} />}
      {ctab === 'messages' && <MessagesPanel clientName={health.client} />}

      {ctab === 'overview' && (
        <>
      {/* Active Alerts Banner / Triage Card */}
      {openAlerts.length > 0 && (
        <section className="cc-card">
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              padding: '14px 20px',
              borderBottom: `1px solid ${SURFACE.divider}`,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>
              Active Alerts ({openAlerts.length})
            </h3>
            <span style={{ fontSize: 12, color: INK.muted }}>
              Persisted to company_brain.public.alert_state
            </span>
          </header>
          {openAlerts.map((a) => {
            const rule = getAlertRule(a.code);
            return (
              <div
                key={a.code}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                  padding: '12px 20px',
                  borderBottom: `1px solid ${SURFACE.divider}`,
                  opacity: a.status === 'acknowledged' ? 0.72 : 1,
                }}
              >
                <div style={{ minWidth: 0, flex: '1 1 320px', display: 'grid', gap: 3 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <AlertCodeBadge code={a.code} severity={a.severity} />
                    <CategoryPill category={a.category} />
                    <strong style={{ fontSize: 13.5 }}>{rule.title}</strong>
                    <span style={{ fontSize: 12, color: INK.muted }}>
                      · {a.days_open}d open (since {fmtShortDate(a.first_seen_at)})
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: INK.secondary }}>{a.summary}</div>
                  {a.ack_by && (
                    <div style={{ fontSize: 12, color: '#286343' }}>
                      Acknowledged by {a.ack_by} {a.ack_at ? `on ${a.ack_at}` : ''}
                      {a.ack_note ? ` — “${a.ack_note}”` : ''}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
                        Edit note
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
        </section>
      )}

      {/* Recent Slack #team-updates Complaints & Team Replies */}
      {complaints.length > 0 && (
        <section style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              Complaints & Team Actions — Slack #team-updates ({complaints.length} in 30D)
            </h3>
            <span style={{ fontSize: 12, color: INK.muted }}>Nexus BOT Sentiment Watch + thread replies</span>
          </div>
          {complaints.map((c) => (
            <ComplaintCard key={`${c.post_ts}-${c.client_raw}-${c.source_type}`} item={c} compact />
          ))}
        </section>
      )}

      {/* Weekly KPI Team Notes (This Week / Last Week) */}
      {kpi_comments.length > 0 && (
        <section className="cc-card" style={{ padding: '16px 20px', display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>
              Weekly Team KPI Comments ({kpi_comments.length})
            </h3>
            <span style={{ fontSize: 12, color: INK.muted }}>From KPI Tracker (kpi_person_latest)</span>
          </div>
          {kpi_comments.map((n, idx) => (
            <div key={idx} style={{ display: 'grid', gap: 8, paddingTop: idx > 0 ? 10 : 0, borderTop: idx > 0 ? `1px solid ${SURFACE.divider}` : 0 }}>
              <div style={{ fontSize: 12.5, color: INK.muted }}>
                <strong style={{ color: INK.primary }}>{n.kpi_metric || 'KPI'}</strong>
                {n.platform ? ` (${n.platform})` : ''} · Ad Op: {n.ad_op || '—'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                {n.comment_this_week && (
                  <div style={{ padding: '9px 12px', borderRadius: 8, background: '#f5f8ff', border: '1px solid #dfe5fc', fontSize: 13, whiteSpace: 'pre-wrap' }}>
                    <div style={{ fontSize: 11, fontWeight: 650, color: BRAND.primary, marginBottom: 3 }}>This week</div>
                    {n.comment_this_week}
                  </div>
                )}
                {n.comment_last_week && (
                  <div style={{ padding: '9px 12px', borderRadius: 8, background: SURFACE.pageBg, border: `1px solid ${SURFACE.divider}`, fontSize: 13, color: INK.secondary, whiteSpace: 'pre-wrap' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: INK.muted, marginBottom: 3 }}>Last week</div>
                    {n.comment_last_week}
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Hero Main KPI Rolling Chart */}
      <HeroKpiChart
        health={health}
        series={primary_kpi_series}
        seriesSource={primary_kpi_series_source}
      />

      {/* Advertising Spend Stacked Bar Chart */}
      <SpendBarChart
        rows={daily_spend}
        onSelectPlatform={(pl) => {
          setDrawerPlatform(pl);
          setDrawerInitialCampaign(null);
        }}
      />

      {/* Campaign Breakdown Table (Convert Cake OS signature table) */}
      <section className="cc-card" style={{ borderRadius: 16 }}>
        <div style={{ padding: '22px 26px 14px', display: 'grid', gap: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 650, letterSpacing: '-0.4px' }}>
              Campaign breakdown
            </h3>
            <div style={{ fontSize: 13, color: INK.muted, marginTop: 2 }}>
              Last 30 days · {campaigns_30d.length} campaigns across {platforms.length} channels · click any row to inspect ad sets & ads
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="cc-chip"
              data-active={cbPlatform === 'all'}
              onClick={() => {
                setCbPlatform('all');
                setCbLimit(8);
              }}
              style={{ padding: '5px 12px' }}
            >
              All channels <span style={{ opacity: 0.65 }}>{campaigns_30d.length}</span>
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
                  style={{ padding: '5px 12px' }}
                >
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: pm.color }} />
                  {pm.label}
                  <span style={{ opacity: 0.65 }}>{cnt}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <input
              value={cbQuery}
              onChange={(e) => setCbQuery(e.target.value)}
              placeholder="Search campaigns…"
              className="cc-input"
              style={{ width: 260, maxWidth: '100%' }}
            />
            <button
              type="button"
              onClick={() => setCbActiveOnly((v) => !v)}
              style={{
                border: 0,
                background: 'none',
                padding: 0,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                color: INK.secondary,
              }}
            >
              <span
                style={{
                  width: 32,
                  height: 18,
                  borderRadius: 9,
                  background: cbActiveOnly ? BRAND.primary : '#cfd3ce',
                  padding: 2,
                  display: 'flex',
                  justifyContent: cbActiveOnly ? 'flex-end' : 'flex-start',
                }}
              >
                <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff' }} />
              </span>
              Active last 3d
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 740 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(220px, 2fr) minmax(130px, 1.2fr) repeat(3, minmax(80px, 1fr)) 84px',
                gap: 14,
                padding: '9px 26px',
                fontSize: 12,
                color: INK.muted,
                borderTop: `1px solid ${SURFACE.divider}`,
                borderBottom: `1px solid ${SURFACE.divider}`,
              }}
            >
              <span>Campaign</span>
              <span>Spend · share</span>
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
                    gridTemplateColumns: 'minmax(220px, 2fr) minmax(130px, 1.2fr) repeat(3, minmax(80px, 1fr)) 84px',
                    gap: 14,
                    padding: '12px 26px',
                    alignItems: 'center',
                    fontSize: 13.5,
                  }}
                >
                  <span style={{ minWidth: 0 }}>
                    <span
                      style={{
                        display: 'block',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={c.campaign_name}
                    >
                      {c.campaign_name}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: INK.muted }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: pm.color }} />
                      {pm.label} · last {fmtShortDate(c.last_day)}
                    </span>
                  </span>

                  <span style={{ display: 'grid', gap: 5 }}>
                    <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, whiteSpace: 'nowrap' }}>
                      <span style={{ fontWeight: 600 }}>{fmtThb(c.spend_thb)}</span>
                      <span style={{ fontSize: 12, color: INK.muted }}>{share.toFixed(0)}%</span>
                    </span>
                    <span style={{ display: 'block', height: 4, borderRadius: 2, background: SURFACE.divider }}>
                      <span
                        style={{
                          display: 'block',
                          height: 4,
                          borderRadius: 2,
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
                        fontSize: 12,
                        fontWeight: 600,
                        color: c.active_recent ? '#286343' : INK.muted,
                        background: c.active_recent ? '#E6F1EA' : SURFACE.trackBg,
                        padding: '2px 9px',
                        borderRadius: 999,
                      }}
                    >
                      {c.active_recent ? 'Active' : 'Idle'}
                    </span>
                  </span>
                </button>
              );
            })}

            {filteredCampaigns.length === 0 && (
              <p style={{ margin: 0, padding: '18px 26px', color: INK.muted, fontSize: 13 }}>
                No campaigns found for this client in the last 30 days.
              </p>
            )}
          </div>
        </div>

        {filteredCampaigns.length > cbLimit && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 26px', fontSize: 13 }}>
            <span style={{ color: INK.muted }}>
              Showing {Math.min(cbLimit, filteredCampaigns.length)} of {filteredCampaigns.length}
            </span>
            <button type="button" className="cc-btn cc-btn-sm" onClick={() => setCbLimit((n) => n + 15)}>
              Show more
            </button>
          </div>
        )}
      </section>

      {/* All Tracked KPIs Table (Main, Sub, Channel Breakdown) */}
      {kpis.length > 0 && (
        <section className="cc-card" style={{ overflowX: 'auto' }}>
          <div style={{ padding: '16px 20px', borderBottom: `1px solid ${SURFACE.border}` }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              All Tracked KPIs ({kpis.length})
            </h3>
            <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
              Evaluated from kpi_definition rules · shows exact source provenance per row
            </div>
          </div>
          <div style={{ minWidth: 820 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '110px minmax(160px, 1.4fr) 110px 100px 100px 100px 90px 140px',
                gap: 12,
                padding: '10px 20px',
                fontSize: 12,
                color: INK.muted,
                borderBottom: `1px solid ${SURFACE.border}`,
              }}
            >
              <span>Level</span>
              <span>KPI & Platform</span>
              <span style={{ textAlign: 'right' }}>30D Actual</span>
              <span style={{ textAlign: 'right' }}>14D Actual</span>
              <span style={{ textAlign: 'right' }}>Target</span>
              <span style={{ textAlign: 'right' }}>Pacing</span>
              <span style={{ textAlign: 'right' }}>30D Spend</span>
              <span>Data Source</span>
            </div>
            {kpis.map((k) => (
              <div
                key={k.tracker_row}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '110px minmax(160px, 1.4fr) 110px 100px 100px 100px 90px 140px',
                  gap: 12,
                  padding: '11px 20px',
                  borderBottom: `1px solid ${SURFACE.divider}`,
                  alignItems: 'center',
                  fontSize: 13,
                }}
              >
                <span style={{ fontWeight: k.kpi_level === 'Main KPI' ? 600 : 400, color: k.kpi_level === 'Main KPI' ? BRAND.primary : INK.muted }}>
                  {k.kpi_level || 'KPI'}
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600 }}>{k.kpi_metric || '—'}</span>
                  <span style={{ fontSize: 11.5, color: INK.muted }}>
                    {k.platform || '—'} · <span className="cc-mono">{k.tracker_row}</span>
                  </span>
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
                    fontWeight: 600,
                    color:
                      k.pacing_30d_pct == null
                        ? INK.faint
                        : k.pacing_30d_pct >= 100
                          ? '#286343'
                          : k.pacing_30d_pct >= 85
                            ? '#A15C00'
                            : '#B00000',
                  }}
                >
                  {k.pacing_30d_pct != null ? `${k.pacing_30d_pct.toFixed(0)}%` : '—'}
                </span>
                <span style={{ textAlign: 'right', color: INK.secondary }}>{fmtThb(k.spend_30d, true)}</span>
                <span>
                  <SourceBadge source={k.source_used} />
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom 2-Column Signals: LINE Activity & Sentiment + Monthly History / Team / LeadCRM */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
          alignItems: 'start',
        }}
      >
        {/* LINE Communication Signals */}
        <section className="cc-card" style={{ padding: '18px 20px', display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>LINE Group Signals (30D)</h3>
            <span style={{ fontSize: 12, color: INK.muted }}>PII-free counts only</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: INK.muted }}>Client msgs</div>
              <div style={{ fontSize: 22, fontWeight: 650 }}>{fmtNum(lineTotals.client)}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: INK.muted }}>Staff msgs</div>
              <div style={{ fontSize: 22, fontWeight: 650 }}>{fmtNum(lineTotals.staff)}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: INK.muted }}>Max sentiment</div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 650,
                  color:
                    lineTotals.maxSent != null && lineTotals.maxSent >= 3
                      ? '#B00000'
                      : lineTotals.maxSent != null && lineTotals.maxSent >= 2.5
                        ? '#A15C00'
                        : '#286343',
                }}
              >
                {lineTotals.maxSent != null ? lineTotals.maxSent.toFixed(1) : '—'}
              </div>
            </div>
          </div>
          <div style={{ fontSize: 12.5, color: INK.muted, borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 10, display: 'grid', gap: 4 }}>
            <div>Last client message: <strong style={{ color: INK.primary }}>{fmtShortDate(health.last_client_line_day)}</strong></div>
            <div>Last staff message: <strong style={{ color: INK.primary }}>{fmtShortDate(health.last_staff_line_day)}</strong></div>
            <div>Last 14d split: <strong style={{ color: INK.primary }}>{health.client_msgs_14d} client / {health.staff_msgs_14d} staff</strong></div>
          </div>
        </section>

        {/* Monthly KPI History + LeadCRM */}
        <section className="cc-card" style={{ padding: '18px 20px', display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Monthly KPI Track Record</h3>
            <span style={{ fontSize: 12, color: INK.muted }}>kpi_met_month</span>
          </div>
          {kpi_history.length > 0 ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {kpi_history.slice(0, 12).map((m, idx) => (
                <span
                  key={`${m.month}-${idx}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 10px',
                    borderRadius: 8,
                    fontSize: 12.5,
                    fontWeight: 600,
                    background: m.kpi_met ? '#E6F1EA' : '#FDECEC',
                    color: m.kpi_met ? '#286343' : '#B00000',
                  }}
                >
                  {fmtMonth(m.month)} · {m.kpi_met ? 'Met' : 'Missed'}
                </span>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: 13, color: INK.muted }}>No closed monthly KPI rows recorded yet.</p>
          )}

          {lead_crm.length > 0 && (
            <div style={{ borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 12, display: 'grid', gap: 6 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>LeadCRM Conversations (30D / 7D)</div>
              {lead_crm.slice(0, 6).map((l) => (
                <div
                  key={`${l.dimension}-${l.label}`}
                  style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}
                >
                  <span style={{ color: INK.secondary }}>
                    <span style={{ color: INK.muted }}>{l.dimension}:</span> {l.label}
                  </span>
                  <span style={{ fontWeight: 600 }}>
                    {fmtNum(l.conversations_30d)} <span style={{ color: INK.muted, fontWeight: 400 }}>/ {fmtNum(l.conversations_7d)}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
        </>
      )}

      {/* Slide-Over Campaign › Ad Set › Ad Drawer */}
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
