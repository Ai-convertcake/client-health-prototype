import React, { useState } from 'react';
import { api } from '../api';
import { getAlertRule } from '../config/alertRules';
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { OverviewResponse } from '../types';
import { fmtKpiValue, fmtNum, fmtShortDate, fmtThb } from '../utils/format';
import { buildSlackDigest } from '../utils/slackDigest';
import { AlertCodeBadge, RiskPill } from '../components/StatusPill';

interface OverviewViewProps {
  data: OverviewResponse;
  onOpenClient: (client: string) => void;
  onFilterByPm: (pm: string) => void;
  onFilterByRisk: (risk: 'all' | 'red' | 'yellow' | 'green') => void;
  onGoAlerts: (category?: string) => void;
  onGoDirectory: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  data,
  onOpenClient,
  onFilterByPm,
  onFilterByRisk,
  onGoAlerts,
  onGoDirectory,
}) => {
  const [copiedDigest, setCopiedDigest] = useState(false);
  const redPct = data.total_active ? ((data.red_count / data.total_active) * 100).toFixed(0) : '0';

  const handleCopyDigest = async () => {
    try {
      const openAlerts = await api.listAlerts({ status: 'open', severity: 'red' });
      const text = buildSlackDigest(data, openAlerts);
      await navigator.clipboard?.writeText(text);
    } catch {
      const text = buildSlackDigest(data);
      await navigator.clipboard?.writeText(text).catch(() => {});
    }
    setCopiedDigest(true);
    setTimeout(() => setCopiedDigest(false), 2200);
  };

  const actionQueue = [
    {
      count: data.red_count,
      pillFg: STATUS_STYLE.red.fg,
      pillBg: STATUS_STYLE.red.bg,
      label: 'Critical clients needing immediate review',
      hint: `${redPct}% of ${data.total_active} active clients · sorted by churn risk score & ad spend`,
      go: () => onFilterByRisk('red'),
    },
    {
      count: data.first_90_at_risk,
      pillFg: STATUS_STYLE.red.fg,
      pillBg: STATUS_STYLE.red.bg,
      label: 'First-90-days clients at risk',
      hint: `${data.first_90_total} total onboarding clients (Months 1–3 account for 45% of historical churn)`,
      go: () => onGoAlerts('churn'),
    },
    {
      count: data.repeat_miss_count,
      pillFg: STATUS_STYLE.yellow.fg,
      pillBg: STATUS_STYLE.yellow.bg,
      label: 'Clients with 2+ missed KPI months in last 3 months',
      hint: 'Historical back-test: 3.4× churn rate vs clients hitting target',
      go: () => onGoAlerts('churn'),
    },
    {
      count: data.total_unacked_alerts,
      pillFg: BRAND.primary,
      pillBg: BRAND.primarySoft,
      label: 'Unacknowledged open alerts',
      hint: `${data.total_red_alerts} red alerts across ${data.total_open_alerts} active items · claim or snooze to track follow-through`,
      go: () => onGoAlerts(),
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Executive Greeting / Subtitle */}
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
          <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px' }}>
            Executive Health Radar
          </div>
          <div style={{ color: INK.muted, marginTop: 2 }}>
            {data.total_active} active clients ({data.paid_media_count} Paid Media) · 30D managed spend{' '}
            <strong style={{ color: INK.primary, fontWeight: 600 }}>
              {fmtThb(data.total_spend_30d_thb)}
            </strong>{' '}
            · Snapshot {fmtShortDate(data.as_of_date)}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cc-btn" onClick={handleCopyDigest}>
            {copiedDigest ? 'Copied Slack digest ✓' : 'Copy Slack digest'}
          </button>
          <button type="button" className="cc-btn" onClick={onGoDirectory}>
            Data Directory
          </button>
          <button type="button" className="cc-btn cc-btn-primary" onClick={() => onGoAlerts()}>
            Triage {data.total_unacked_alerts} alerts
          </button>
        </div>
      </div>

      {/* 4 Clean Summary Tiles */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 16,
        }}
      >
        {[
          {
            label: 'Critical clients',
            value: String(data.red_count),
            sub: `${redPct}% of active roster`,
            color: STATUS_STYLE.red.fg,
            onClick: () => onFilterByRisk('red'),
          },
          {
            label: 'Needs attention',
            value: String(data.yellow_count),
            sub: 'Yellow watch · early warning',
            color: STATUS_STYLE.yellow.fg,
            onClick: () => onFilterByRisk('yellow'),
          },
          {
            label: 'On track',
            value: String(data.green_count),
            sub: 'Healthy KPI & comms',
            color: STATUS_STYLE.green.fg,
            onClick: () => onFilterByRisk('green'),
          },
          {
            label: '30D Ad Spend',
            value: fmtThb(data.total_spend_30d_thb, true),
            sub: `${data.paid_media_count} active Paid Media clients`,
            color: INK.primary,
            onClick: () => onFilterByRisk('all'),
          },
        ].map((tile) => (
          <button
            key={tile.label}
            type="button"
            onClick={tile.onClick}
            className="cc-card cc-card-hover"
            style={{
              padding: '18px 20px',
              textAlign: 'left',
              cursor: 'pointer',
              display: 'grid',
              gap: 4,
            }}
          >
            <span style={{ fontSize: 12.5, color: INK.muted }}>{tile.label}</span>
            <span
              style={{
                fontSize: 32,
                fontWeight: 650,
                letterSpacing: '-1px',
                lineHeight: 1.15,
                color: tile.color,
              }}
            >
              {tile.value}
            </span>
            <span style={{ fontSize: 12, color: INK.muted }}>{tile.sub}</span>
          </button>
        ))}
      </div>

      {/* Needs Action Queue (Convert Cake OS signature list) */}
      <section className="cc-card">
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '16px 20px 12px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Needs action</h2>
          <span style={{ fontSize: 12, color: INK.muted }}>
            Live from company_brain.public.client_health_latest
          </span>
        </header>
        {actionQueue.map((w) => (
          <button
            key={w.label}
            type="button"
            onClick={w.go}
            className="cc-row-btn"
            style={{
              display: 'grid',
              gridTemplateColumns: '52px minmax(0, 1fr) auto',
              gap: 12,
              alignItems: 'center',
              padding: '12px 20px',
              borderTop: `1px solid ${SURFACE.divider}`,
              borderBottom: 0,
            }}
          >
            <span
              style={{
                justifySelf: 'start',
                fontSize: 12,
                fontWeight: 600,
                color: w.pillFg,
                background: w.pillBg,
                padding: '2px 9px',
                borderRadius: 999,
              }}
            >
              {w.count}
            </span>
            <span style={{ display: 'grid', minWidth: 0 }}>
              <span style={{ fontWeight: 500 }}>{w.label}</span>
              <span style={{ fontSize: 12, color: INK.muted }}>{w.hint}</span>
            </span>
            <span style={{ color: BRAND.primary, fontSize: 13 }}>View →</span>
          </button>
        ))}
      </section>

      {/* Two-Column Priority Cards: Top Risks + Open Alerts */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 20,
          alignItems: 'start',
        }}
      >
        <section className="cc-card">
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              padding: '16px 20px 12px',
            }}
          >
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Highest churn-risk clients</h2>
            <button
              type="button"
              onClick={() => onFilterByRisk('red')}
              style={{ border: 0, background: 'none', color: BRAND.primary, cursor: 'pointer', fontSize: 13, padding: 0 }}
            >
              All clients →
            </button>
          </header>
          {data.top_risks.slice(0, 8).map((c) => {
            const st = STATUS_STYLE[c.risk_level];
            return (
              <button
                key={c.client}
                type="button"
                onClick={() => onOpenClient(c.client)}
                className="cc-row-btn"
                style={{
                  padding: '13px 20px',
                  borderTop: `1px solid ${SURFACE.divider}`,
                  borderBottom: 0,
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) auto',
                  gap: '3px 12px',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: st.dot, flex: 'none' }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.client}
                  </span>
                  {c.first_90_days && (
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 600,
                        color: BRAND.primary,
                        background: BRAND.primarySoft,
                        padding: '0 6px',
                        borderRadius: 4,
                        flex: 'none',
                      }}
                    >
                      ≤90d
                    </span>
                  )}
                </span>
                <span style={{ fontWeight: 600, fontSize: 14, textAlign: 'right', whiteSpace: 'nowrap' }}>
                  {c.primary_perf_30d != null
                    ? fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)
                    : `Score ${c.churn_risk_score}`}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    color: INK.muted,
                    paddingLeft: 16,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  PM {c.pm || 'Unassigned'} · {c.risk_reasons[0] || c.primary_kpi_metric || 'Risk flagged'}
                </span>
                <span style={{ fontSize: 12, color: INK.muted, textAlign: 'right', whiteSpace: 'nowrap' }}>
                  {c.primary_target_30d != null
                    ? `Target ${fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}`
                    : fmtThb(c.spend_30d_thb, true)}
                </span>
              </button>
            );
          })}
        </section>

        <section className="cc-card">
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              padding: '16px 20px 12px',
            }}
          >
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Priority open alerts</h2>
            <button
              type="button"
              onClick={() => onGoAlerts()}
              style={{ border: 0, background: 'none', color: BRAND.primary, cursor: 'pointer', fontSize: 13, padding: 0 }}
            >
              All alerts →
            </button>
          </header>
          {data.recent_alerts.slice(0, 8).map((a) => (
            <button
              key={`${a.client}-${a.code}`}
              type="button"
              onClick={() => onOpenClient(a.client)}
              className="cc-row-btn"
              style={{
                padding: '12px 20px',
                borderTop: `1px solid ${SURFACE.divider}`,
                borderBottom: 0,
                display: 'grid',
                gap: 3,
              }}
            >
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', minWidth: 0 }}>
                  <AlertCodeBadge code={a.code} severity={a.severity} />
                  <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {a.client}
                  </span>
                </div>
                <span style={{ fontSize: 11.5, color: INK.muted, whiteSpace: 'nowrap' }}>
                  {a.days_open}d open · {a.owner || a.pm || 'Unassigned'}
                </span>
              </div>
              <div style={{ fontSize: 13, color: INK.secondary }}>{a.summary}</div>
            </button>
          ))}
        </section>
      </div>

      {/* PM Portfolio Scorecard */}
      <section className="cc-card" style={{ overflowX: 'auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '16px 20px',
            borderBottom: `1px solid ${SURFACE.border}`,
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>PM Portfolio Scorecard</h2>
          <span style={{ fontSize: 12.5, color: INK.muted }}>
            Click any PM to filter their portfolio · individual client GP intentionally omitted
          </span>
        </div>
        <div style={{ minWidth: 780 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(160px, 1.4fr) 76px 90px 96px 84px 80px 96px 120px',
              gap: 12,
              padding: '10px 20px',
              fontSize: 12,
              color: INK.muted,
              borderBottom: `1px solid ${SURFACE.border}`,
            }}
          >
            <span>Project Manager</span>
            <span style={{ textAlign: 'right' }}>Clients</span>
            <span style={{ textAlign: 'right' }}>Critical</span>
            <span style={{ textAlign: 'right' }}>Attention</span>
            <span style={{ textAlign: 'right' }}>On track</span>
            <span style={{ textAlign: 'right' }}>≤90d</span>
            <span style={{ textAlign: 'right' }}>Unacked</span>
            <span style={{ textAlign: 'right' }}>30D Spend</span>
          </div>
          {data.pm_scorecard.map((row) => (
            <button
              key={row.pm}
              type="button"
              onClick={() => onFilterByPm(row.pm)}
              className="cc-row-btn"
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(160px, 1.4fr) 76px 90px 96px 84px 80px 96px 120px',
                gap: 12,
                padding: '12px 20px',
                alignItems: 'center',
                fontSize: 13.5,
              }}
            >
              <span style={{ fontWeight: 600 }}>{row.pm}</span>
              <span style={{ textAlign: 'right', color: INK.secondary }}>{row.total_clients}</span>
              <span
                style={{
                  textAlign: 'right',
                  fontWeight: row.red_count > 0 ? 600 : 400,
                  color: row.red_count > 0 ? '#B00000' : INK.faint,
                }}
              >
                {row.red_count}
              </span>
              <span
                style={{
                  textAlign: 'right',
                  fontWeight: row.yellow_count > 0 ? 600 : 400,
                  color: row.yellow_count > 0 ? '#A15C00' : INK.faint,
                }}
              >
                {row.yellow_count}
              </span>
              <span style={{ textAlign: 'right', color: '#286343' }}>{row.green_count}</span>
              <span style={{ textAlign: 'right', color: INK.muted }}>{row.first_90_count}</span>
              <span
                style={{
                  textAlign: 'right',
                  fontWeight: row.unacked_alerts > 0 ? 600 : 400,
                  color: row.unacked_alerts > 0 ? BRAND.primary : INK.faint,
                }}
              >
                {row.unacked_alerts}
              </span>
              <span style={{ textAlign: 'right', fontWeight: 600 }}>
                {fmtThb(row.spend_30d_thb, true)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Alert Mix Breakdown Strip */}
      <section className="cc-card" style={{ padding: '18px 20px', display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Active Alert Breakdown by Rule</h2>
          <span style={{ fontSize: 12.5, color: INK.muted }}>
            {fmtNum(data.total_open_alerts)} active alerts ({data.total_unacked_alerts} unacknowledged)
          </span>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 10,
          }}
        >
          {data.alert_breakdown.map((b) => {
            const rule = getAlertRule(b.code);
            return (
              <button
                key={`${b.code}-${b.severity}`}
                type="button"
                onClick={() => onGoAlerts(b.category)}
                className="cc-card-hover"
                style={{
                  border: `1px solid ${SURFACE.divider}`,
                  background: '#fff',
                  borderRadius: 10,
                  padding: '10px 12px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'grid',
                  gap: 4,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <AlertCodeBadge code={b.code} severity={b.severity} />
                  <strong style={{ fontSize: 16, fontWeight: 650 }}>
                    {b.open_count + b.acked_count}
                  </strong>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: INK.primary }}>{rule.title}</div>
                <div style={{ fontSize: 11.5, color: INK.muted }}>
                  {b.open_count} open · {b.acked_count} acked
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
