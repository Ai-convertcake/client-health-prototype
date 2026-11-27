import React, { useMemo, useState } from 'react';
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { ClientListItem } from '../types';
import { fmtKpiValue, fmtThb, isHigherBetter } from '../utils/format';
import { Sparkline } from '../components/Sparkline';
import { RiskPill, SourceBadge, TargetProgressBar } from '../components/StatusPill';

interface ClientsViewProps {
  clients: ClientListItem[];
  riskFilter: 'all' | 'red' | 'yellow' | 'green';
  onRiskFilterChange: (r: 'all' | 'red' | 'yellow' | 'green') => void;
  pmFilter: string;
  onPmFilterChange: (pm: string) => void;
  searchQuery: string;
  onOpenClient: (client: string) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  riskFilter,
  onRiskFilterChange,
  pmFilter,
  onPmFilterChange,
  searchQuery,
  onOpenClient,
}) => {
  const [paidOnly, setPaidOnly] = useState(false);
  const [first90Only, setFirst90Only] = useState(false);
  const [layout, setLayout] = useState<'table' | 'cards'>('table');
  const [limit, setLimit] = useState(30);

  const pms = useMemo(() => {
    const set = new Set<string>();
    for (const c of clients) set.add(c.pm?.trim() || 'Unassigned');
    return Array.from(set).sort();
  }, [clients]);

  const scoped = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clients.filter((c) => {
      if (pmFilter !== 'all' && (c.pm?.trim() || 'Unassigned') !== pmFilter) return false;
      if (paidOnly && !c.is_paid_media) return false;
      if (first90Only && !c.first_90_days) return false;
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
  }, [clients, pmFilter, paidOnly, first90Only, searchQuery]);

  const counts = useMemo(
    () => ({
      all: scoped.length,
      red: scoped.filter((c) => c.risk_level === 'red').length,
      yellow: scoped.filter((c) => c.risk_level === 'yellow').length,
      green: scoped.filter((c) => c.risk_level === 'green').length,
    }),
    [scoped],
  );

  const filtered = useMemo(
    () => scoped.filter((c) => riskFilter === 'all' || c.risk_level === riskFilter),
    [scoped, riskFilter],
  );

  const visible = filtered.slice(0, limit);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Shared Toolbar matching Convert Cake OS */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(
            [
              ['all', 'All', '#9aa19b'],
              ['red', 'Critical', STATUS_STYLE.red.dot],
              ['yellow', 'Needs attention', STATUS_STYLE.yellow.dot],
              ['green', 'On track', STATUS_STYLE.green.dot],
            ] as const
          ).map(([id, label, dot]) => (
            <button
              key={id}
              type="button"
              className="cc-chip"
              data-active={riskFilter === id}
              onClick={() => {
                onRiskFilterChange(id);
                setLimit(30);
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: dot }} />
              {label}
              <strong style={{ fontWeight: 650 }}>{counts[id]}</strong>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={pmFilter}
            onChange={(e) => {
              onPmFilterChange(e.target.value);
              setLimit(30);
            }}
            className="cc-input"
            style={{ background: '#fff' }}
          >
            <option value="all">All PMs ({pms.length})</option>
            {pms.map((p) => (
              <option key={p} value={p}>
                PM: {p}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="cc-chip"
            data-active={paidOnly}
            onClick={() => setPaidOnly((v) => !v)}
            style={{ padding: '5px 12px', fontSize: 12.5 }}
          >
            Paid Media only
          </button>

          <button
            type="button"
            className="cc-chip"
            data-active={first90Only}
            onClick={() => setFirst90Only((v) => !v)}
            style={{ padding: '5px 12px', fontSize: 12.5 }}
          >
            First 90 days
          </button>

          <div className="cc-seg">
            <button type="button" data-active={layout === 'table'} onClick={() => setLayout('table')}>
              KPI Table
            </button>
            <button type="button" data-active={layout === 'cards'} onClick={() => setLayout('cards')}>
              Cards
            </button>
          </div>
        </div>
      </div>

      {/* KPI Table Layout (Convert Cake OS signature table with target tick & sparkline) */}
      {layout === 'table' ? (
        <section className="cc-card" style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 880 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'minmax(190px, 1.6fr) minmax(115px, 0.9fr) minmax(135px, 1.1fr) 128px 104px minmax(150px, auto)',
                gap: 18,
                padding: '12px 20px',
                fontSize: 12,
                color: INK.muted,
                borderBottom: `1px solid ${SURFACE.border}`,
              }}
            >
              <span>Client</span>
              <span>Main KPI (30D)</span>
              <span>Progress to target</span>
              <span>30D Spend trend</span>
              <span style={{ textAlign: 'right' }}>30D Spend</span>
              <span>Status & Alerts</span>
            </div>

            {visible.map((c) => {
              const st = STATUS_STYLE[c.risk_level];
              const hb = isHigherBetter(c.primary_metric_type);
              const deltaGood =
                c.primary_delta_pct == null ? true : hb ? c.primary_delta_pct >= 0 : c.primary_delta_pct <= 0;
              return (
                <button
                  key={c.client}
                  type="button"
                  onClick={() => onOpenClient(c.client)}
                  className="cc-row-btn"
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'minmax(190px, 1.6fr) minmax(115px, 0.9fr) minmax(135px, 1.1fr) 128px 104px minmax(150px, auto)',
                    gap: 18,
                    padding: '14px 20px',
                    alignItems: 'center',
                  }}
                >
                  {/* Client */}
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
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
                            padding: '0 5px',
                            borderRadius: 4,
                            flex: 'none',
                          }}
                        >
                          ≤90d
                        </span>
                      )}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 12,
                        color: INK.muted,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      PM {c.pm || '—'} · {c.primary_kpi_metric || (c.is_paid_media ? 'No Main KPI' : 'Non-Paid Media')}
                    </span>
                  </span>

                  {/* Main KPI 30D */}
                  <span>
                    <span style={{ display: 'block', fontSize: 16, fontWeight: 600, letterSpacing: '-0.3px' }}>
                      {fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)}
                    </span>
                    <span style={{ display: 'block', fontSize: 12, color: INK.muted }}>
                      {c.primary_target_30d != null
                        ? `Target ${fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}`
                        : c.primary_platform || '—'}
                    </span>
                  </span>

                  {/* Progress to target */}
                  <TargetProgressBar pacingPct={c.primary_pacing_pct} riskLevel={c.risk_level} />

                  {/* Sparkline + 14D delta */}
                  <span style={{ display: 'grid', gap: 3 }}>
                    <Sparkline values={c.sparkline} color={st.dot} width={116} height={26} />
                    {c.primary_delta_pct != null ? (
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: 11.5,
                          color: deltaGood ? '#286343' : '#B00000',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {c.primary_delta_pct >= 0 ? '↑ ' : '↓ '}
                        {Math.abs(c.primary_delta_pct).toFixed(1)}% 14d vs 28d
                      </span>
                    ) : (
                      <span style={{ fontSize: 11.5, color: INK.muted }}>
                        {c.spend_mom_pct != null
                          ? `${c.spend_mom_pct >= 0 ? '↑ ' : '↓ '}${Math.abs(c.spend_mom_pct).toFixed(0)}% spend MoM`
                          : '—'}
                      </span>
                    )}
                  </span>

                  {/* 30D Spend */}
                  <span style={{ textAlign: 'right' }}>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: 13.5 }}>
                      {fmtThb(c.spend_30d_thb, true)}
                    </span>
                    <span style={{ display: 'block', fontSize: 11.5, color: INK.muted }}>
                      {c.active_alert_count > 0 ? `${c.active_alert_count} alerts` : 'No alerts'}
                    </span>
                  </span>

                  {/* Status + Worst alert */}
                  <span style={{ display: 'grid', gap: 4, justifyItems: 'start' }}>
                    <RiskPill level={c.risk_level} compact />
                    <span style={{ fontSize: 11.5, color: INK.muted, whiteSpace: 'nowrap' }}>
                      {c.worst_alert_code
                        ? `${c.worst_alert_code} · ${c.worst_alert_days_open}d`
                        : c.kpi_months_missed_3m > 0
                          ? `Missed ${c.kpi_months_missed_3m}/${c.kpi_months_checked_3m}m`
                          : 'Healthy'}
                    </span>
                  </span>
                </button>
              );
            })}

            {filtered.length === 0 && (
              <p style={{ margin: 0, padding: '24px 20px', color: INK.muted }}>
                No active clients match your current filters.
              </p>
            )}
          </div>
        </section>
      ) : (
        /* Card Grid Layout (Convert Cake OS Client List cards) */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(275px, 1fr))',
            gap: 16,
          }}
        >
          {visible.map((c) => (
            <button
              key={c.client}
              type="button"
              onClick={() => onOpenClient(c.client)}
              className="cc-card cc-card-hover"
              style={{
                textAlign: 'left',
                padding: 18,
                cursor: 'pointer',
                display: 'grid',
                gap: 14,
                color: INK.primary,
              }}
            >
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{c.client}</span>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 12,
                      color: INK.muted,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {c.industry || 'General'} · PM {c.pm || '—'}
                  </span>
                </span>
                <RiskPill level={c.risk_level} compact />
              </span>

              <span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: INK.muted }}>
                  <span>{c.primary_kpi_metric || 'Main KPI'}</span>
                  <SourceBadge source={c.primary_source_used} />
                </span>
                <span style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
                  <span style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-0.6px' }}>
                    {fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)}
                  </span>
                  {c.primary_target_30d != null && (
                    <span style={{ fontSize: 13, color: INK.muted }}>
                      Target {fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}
                    </span>
                  )}
                </span>
              </span>

              <TargetProgressBar pacingPct={c.primary_pacing_pct} riskLevel={c.risk_level} />

              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12, color: INK.muted }}>
                <span>Risk score {c.churn_risk_score}</span>
                <span>Spend {fmtThb(c.spend_30d_thb, true)}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Footer Pagination */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          fontSize: 13,
        }}
      >
        <span style={{ color: INK.muted }}>
          Showing {visible.length} of {filtered.length} active clients · Black tick on progress bar = 100% target.
        </span>
        {filtered.length > limit && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="cc-btn" onClick={() => setLimit((n) => n + 30)}>
              Show 30 more
            </button>
            <button
              type="button"
              onClick={() => setLimit(filtered.length)}
              style={{ border: 0, background: 'none', color: BRAND.primary, cursor: 'pointer', fontSize: 13 }}
            >
              Show all ({filtered.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
