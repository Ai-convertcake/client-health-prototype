import React, { useMemo, useState } from 'react';
import { ALERT_RULES } from '../config/alertRules';
import { DATA_CATALOG, PIPELINE_STAGES, type DataLayer } from '../config/dataCatalog';
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { CoverageResponse, DataDirectoryResponse } from '../types';
import { fmtNum, fmtShortDate } from '../utils/format';
import { AlertCodeBadge, CategoryPill, SourceBadge } from '../components/StatusPill';

interface DataDirectoryViewProps {
  directory: DataDirectoryResponse | null;
  coverage: CoverageResponse | null;
}

type SubTab = 'tables' | 'flow' | 'rules' | 'coverage';

const LAYERS: ('All' | DataLayer)[] = [
  'All',
  'Health & Alerts',
  'KPI & Outcomes',
  'Paid Media & Marketplace',
  'Client Signals',
  'Master Directory',
];

export const DataDirectoryView: React.FC<DataDirectoryViewProps> = ({
  directory,
  coverage,
}) => {
  const [tab, setTab] = useState<SubTab>('tables');
  const [layer, setLayer] = useState<'All' | DataLayer>('All');
  const [q, setQ] = useState('');
  const [expandedTable, setExpandedTable] = useState<string | null>('client_health_latest');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const freshnessMap = useMemo(() => {
    const m = new Map<string, { max_day: string | null; row_count: number }>();
    for (const f of directory?.freshness ?? []) {
      m.set(f.source, { max_day: f.max_day, row_count: f.row_count });
    }
    return m;
  }, [directory]);

  const columnsByTable = useMemo(() => {
    const m = new Map<string, { column_name: string; data_type: string; is_nullable: string }[]>();
    for (const c of directory?.columns ?? []) {
      if (!m.has(c.table_name)) m.set(c.table_name, []);
      m.get(c.table_name)!.push(c);
    }
    return m;
  }, [directory]);

  const filteredTables = useMemo(() => {
    const term = q.trim().toLowerCase();
    return DATA_CATALOG.filter((t) => {
      if (layer !== 'All' && t.layer !== layer) return false;
      if (
        term &&
        !t.table.toLowerCase().includes(term) &&
        !t.title.toLowerCase().includes(term) &&
        !t.upstreamSource.toLowerCase().includes(term) &&
        !t.howToUse.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [layer, q]);

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  const unsharedSheets = useMemo(() => {
    const issues = coverage?.outcome_issues ?? [];
    const bySheet = new Map<string, { sheetId: string; clients: Set<string>; metrics: Set<string>; status: string; detail: string }>();
    for (const row of issues) {
      if (row.status !== 'no_access' || !row.source_sheet_id) continue;
      if (!bySheet.has(row.source_sheet_id)) {
        bySheet.set(row.source_sheet_id, {
          sheetId: row.source_sheet_id,
          clients: new Set(),
          metrics: new Set(),
          status: row.status,
          detail: row.detail || 'HTTP 403',
        });
      }
      const entry = bySheet.get(row.source_sheet_id)!;
      if (row.client) entry.clients.add(row.client);
      if (row.kpi_metric) entry.metrics.add(row.kpi_metric);
    }
    return Array.from(bySheet.values());
  }, [coverage]);

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Intro Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.5px' }}>
            Data Directory & Customization Guide
          </div>
          <div style={{ color: INK.muted, marginTop: 2 }}>
            Live schema catalog for{' '}
            <code className="cc-mono" style={{ color: INK.primary }}>
              {directory?.database || 'company_brain'}.{directory?.schema || 'public'}
            </code>{' '}
            — shows where every metric comes from, how it is computed, and how your team can customize it.
          </div>
        </div>
      </div>

      {/* Subtabs */}
      <div className="cc-subtabs" style={{ marginBottom: 4 }}>
        <button type="button" className="cc-subtab" data-active={tab === 'tables'} onClick={() => setTab('tables')}>
          Tables & Sources
          <span className="cc-subtab-count">{DATA_CATALOG.length}</span>
        </button>
        <button type="button" className="cc-subtab" data-active={tab === 'flow'} onClick={() => setTab('flow')}>
          How Data Flows & Customizing
        </button>
        <button type="button" className="cc-subtab" data-active={tab === 'rules'} onClick={() => setTab('rules')}>
          Alert Rules & Formulas
          <span className="cc-subtab-count">{Object.keys(ALERT_RULES).length}</span>
        </button>
        <button type="button" className="cc-subtab" data-active={tab === 'coverage'} onClick={() => setTab('coverage')}>
          Coverage & Sheet Access
          {unsharedSheets.length > 0 && <span className="cc-subtab-count">{unsharedSheets.length}</span>}
        </button>
      </div>

      {/* TAB 1: TABLES & SOURCES */}
      {tab === 'tables' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {LAYERS.map((l) => (
                <button
                  key={l}
                  type="button"
                  className="cc-chip"
                  data-active={layer === l}
                  onClick={() => setLayer(l)}
                  style={{ padding: '5px 12px', fontSize: 12.5 }}
                >
                  {l}
                </button>
              ))}
            </div>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search table, source, or usage…"
              className="cc-input"
              style={{ width: 260, maxWidth: '100%' }}
            />
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {filteredTables.map((t) => {
              const live = freshnessMap.get(t.table);
              const cols = columnsByTable.get(t.table) ?? [];
              const isOpen = expandedTable === t.table;

              return (
                <section key={t.table} className="cc-card">
                  <button
                    type="button"
                    onClick={() => setExpandedTable(isOpen ? null : t.table)}
                    className="cc-row-btn"
                    style={{
                      padding: '16px 20px',
                      display: 'grid',
                      gridTemplateColumns: 'minmax(220px, 1.4fr) minmax(200px, 1.4fr) 110px 110px 24px',
                      gap: 14,
                      alignItems: 'center',
                      borderBottom: isOpen ? `1px solid ${SURFACE.divider}` : 0,
                    }}
                  >
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <code className="cc-mono" style={{ fontWeight: 600, fontSize: 13.5, color: BRAND.primary }}>
                          {t.table}
                        </code>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '1px 7px',
                            borderRadius: 5,
                            background: SURFACE.trackBg,
                            color: INK.secondary,
                          }}
                        >
                          {t.layer}
                        </span>
                      </span>
                      <span style={{ display: 'block', fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                        {t.title}
                      </span>
                    </span>

                    <span style={{ fontSize: 12.5, color: INK.secondary }}>{t.upstreamSource}</span>

                    <span style={{ textAlign: 'right' }}>
                      <span style={{ display: 'block', fontWeight: 600, fontSize: 13.5 }}>
                        {live ? fmtNum(live.row_count) : '—'}
                      </span>
                      <span style={{ fontSize: 11.5, color: INK.muted }}>rows</span>
                    </span>

                    <span style={{ textAlign: 'right' }}>
                      <span style={{ display: 'block', fontWeight: 500, fontSize: 13 }}>
                        {fmtShortDate(live?.max_day)}
                      </span>
                      <span style={{ fontSize: 11.5, color: INK.muted }}>latest date</span>
                    </span>

                    <span style={{ textAlign: 'right', color: INK.muted, fontSize: 16 }}>
                      {isOpen ? '⌄' : '›'}
                    </span>
                  </button>

                  {isOpen && (
                    <div style={{ padding: '16px 20px 20px', background: SURFACE.nestedBg, display: 'grid', gap: 16 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, fontSize: 13 }}>
                        <div>
                          <div style={{ fontSize: 11.5, color: INK.muted, marginBottom: 2 }}>Upstream Source</div>
                          <div style={{ fontWeight: 500 }}>{t.upstreamSource}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11.5, color: INK.muted, marginBottom: 2 }}>Sync Script</div>
                          <code className="cc-mono" style={{ fontSize: 12 }}>{t.syncScript}</code>
                        </div>
                        <div>
                          <div style={{ fontSize: 11.5, color: INK.muted, marginBottom: 2 }}>Refresh Cadence & Key</div>
                          <div>{t.refreshCadence} · <code className="cc-mono" style={{ fontSize: 12 }}>{t.primaryKey}</code></div>
                        </div>
                      </div>

                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: INK.secondary, marginBottom: 4 }}>
                          How to use it
                        </div>
                        <p style={{ margin: 0, fontSize: 13.5, color: INK.primary }}>{t.howToUse}</p>
                      </div>

                      {t.caveats.length > 0 && (
                        <div
                          style={{
                            padding: '10px 14px',
                            borderRadius: 9,
                            background: '#FFF3DC',
                            color: '#A15C00',
                            fontSize: 12.5,
                            display: 'grid',
                            gap: 4,
                          }}
                        >
                          <strong style={{ fontWeight: 600 }}>Important rules & caveats</strong>
                          {t.caveats.map((c, i) => (
                            <div key={i}>• {c}</div>
                          ))}
                        </div>
                      )}

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: INK.secondary }}>
                            Example SQL query
                          </span>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            onClick={() => copyText(`sql:${t.table}`, t.exampleSql)}
                          >
                            {copiedId === `sql:${t.table}` ? 'Copied ✓' : 'Copy SQL'}
                          </button>
                        </div>
                        <pre className="cc-code-block">{t.exampleSql}</pre>
                      </div>

                      {cols.length > 0 && (
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: INK.secondary, marginBottom: 6 }}>
                            Live Postgres Columns ({cols.length})
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {cols.map((col) => (
                              <span
                                key={col.column_name}
                                className="cc-mono"
                                style={{
                                  fontSize: 11.5,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  background: '#fff',
                                  border: `1px solid ${SURFACE.border}`,
                                  color: INK.primary,
                                }}
                              >
                                {col.column_name}
                                <span style={{ color: INK.muted }}>:{col.data_type}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: HOW DATA FLOWS & CUSTOMIZATION MAP */}
      {tab === 'flow' && (
        <div style={{ display: 'grid', gap: 20 }}>
          {/* 4-Stage Pipeline Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {PIPELINE_STAGES.map((st) => (
              <section key={st.step} className="cc-card" style={{ padding: 20, display: 'grid', gap: 10, alignContent: 'start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 7,
                      background: BRAND.primarySoft,
                      color: BRAND.primary,
                      fontWeight: 700,
                      fontSize: 12,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {st.step}
                  </span>
                  <div>
                    <div style={{ fontWeight: 650, fontSize: 15 }}>{st.title}</div>
                    <div style={{ fontSize: 12, color: INK.muted }}>{st.subtitle}</div>
                  </div>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6, fontSize: 13, color: INK.secondary }}>
                  {st.items.map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* Customization Cheat Sheet for Teammates */}
          <section className="cc-card" style={{ padding: 22, display: 'grid', gap: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              Where to Customize What (Team Playbook)
            </h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {[
                {
                  task: 'Change brand colors, status badges, or platform accents',
                  file: 'client-health-v2/frontend/src/config/theme.ts + index.css',
                  detail: 'Single source of truth for Convert Cake OS colors, status pills, and platform brand dots.',
                },
                {
                  task: 'Edit alert descriptions, playbooks, or categories shown in UI',
                  file: 'client-health-v2/frontend/src/config/alertRules.ts',
                  detail: 'Update titles, "why it matters", and recommended actions for each alert code.',
                },
                {
                  task: 'Change alert trigger thresholds or churn risk score weights',
                  file: 'company-brain/tools/compute_client_health.py',
                  detail: 'Runs every 6h in ad-sync and writes client_health_daily + alert_state.',
                },
                {
                  task: 'Document a new Postgres table in this Data Directory',
                  file: 'client-health-v2/frontend/src/config/dataCatalog.ts + backend/src/handlers.rs',
                  detail: 'Add one entry to DATA_CATALOG and the tracked list in get_data_directory().',
                },
                {
                  task: 'Add a new API endpoint or SQL metric',
                  file: 'client-health-v2/backend/src/handlers.rs + models.rs + main.rs',
                  detail: 'Clean Rust Axum handlers using runtime sqlx::query_as against company_brain.',
                },
                {
                  task: 'Unlock missing off-platform client KPIs (HTTP 403 sheets)',
                  file: 'Google Sheets Viewer sharing (see Coverage tab)',
                  detail: 'Share the client Datalink sheet with the service account — no code change needed.',
                },
              ].map((item) => (
                <div
                  key={item.task}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(220px, 1.1fr) minmax(240px, 1.1fr) minmax(220px, 1.3fr)',
                    gap: 14,
                    padding: '10px 14px',
                    borderRadius: 9,
                    background: SURFACE.pageBg,
                    border: `1px solid ${SURFACE.divider}`,
                    fontSize: 13,
                    alignItems: 'center',
                  }}
                >
                  <strong style={{ fontWeight: 600 }}>{item.task}</strong>
                  <code className="cc-mono" style={{ fontSize: 12, color: BRAND.primary }}>{item.file}</code>
                  <span style={{ color: INK.secondary }}>{item.detail}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: ALERT RULES & FORMULAS */}
      {tab === 'rules' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {Object.values(ALERT_RULES).map((r) => (
            <section key={r.code} className="cc-card" style={{ padding: '16px 20px', display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <AlertCodeBadge code={r.code} severity={r.defaultSeverity} />
                  <CategoryPill category={r.category} />
                  <strong style={{ fontSize: 15 }}>{r.title}</strong>
                </div>
                <code className="cc-mono" style={{ fontSize: 11.5, color: INK.muted }}>{r.sourceFile}</code>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, fontSize: 13 }}>
                <div>
                  <div style={{ fontSize: 11.5, color: INK.muted, marginBottom: 2 }}>Trigger Rule</div>
                  <div style={{ color: INK.primary }}>{r.triggerRule}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: INK.muted, marginBottom: 2 }}>Why It Matters</div>
                  <div style={{ color: INK.secondary }}>{r.whyItMatters}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: INK.muted, marginBottom: 2 }}>Recommended Action</div>
                  <div style={{ color: INK.primary }}>{r.recommendedAction}</div>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 4: COVERAGE & UNSHARED SHEETS */}
      {tab === 'coverage' && coverage && (
        <div style={{ display: 'grid', gap: 20 }}>
          {/* Primary KPI Source Breakdown */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            <section className="cc-card" style={{ padding: 20, display: 'grid', gap: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                Primary KPI Source Mix (Paid Media)
              </h3>
              {coverage.primary_kpi_sources.map((s) => (
                <div
                  key={s.source_used}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}
                >
                  <SourceBadge source={s.source_used} />
                  <strong>{s.count} clients</strong>
                </div>
              ))}
            </section>

            <section className="cc-card" style={{ padding: 20, display: 'grid', gap: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                Off-Platform Outcome Sheet Sync
              </h3>
              {coverage.outcome_status_counts.map((s) => (
                <div
                  key={s.source_used}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}
                >
                  <code className="cc-mono" style={{ fontSize: 12.5 }}>{s.source_used}</code>
                  <strong>{s.count} KPI rows</strong>
                </div>
              ))}
            </section>
          </div>

          {/* Unshared Google Sheets Action Checklist */}
          <section className="cc-card" style={{ padding: 20, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                  Unshared Client Outcome Sheets ({unsharedSheets.length} sheets need Viewer access)
                </h3>
                <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                  Share these Google Sheets as <strong>Viewer</strong> with the service account below to unlock live daily off-platform KPIs:
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="cc-btn"
                  onClick={() =>
                    copyText(
                      'all-sheets',
                      unsharedSheets
                        .map(
                          (sh) =>
                            `${Array.from(sh.clients).join(', ')}: https://docs.google.com/spreadsheets/d/${sh.sheetId}/edit`,
                        )
                        .join('\n'),
                    )
                  }
                >
                  {copiedId === 'all-sheets' ? 'Copied all links ✓' : 'Copy all sheet links'}
                </button>
                <button
                  type="button"
                  className="cc-btn cc-btn-primary"
                  onClick={() => copyText('sa-email', coverage.service_account_email)}
                >
                  {copiedId === 'sa-email' ? 'Copied email ✓' : 'Copy service account email'}
                </button>
              </div>
            </div>

            <div className="cc-code-block">{coverage.service_account_email}</div>

            {unsharedSheets.length > 0 && (
              <div style={{ display: 'grid', gap: 8 }}>
                {unsharedSheets.map((sh) => {
                  const url = `https://docs.google.com/spreadsheets/d/${sh.sheetId}/edit`;
                  return (
                    <div
                      key={sh.sheetId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                        padding: '10px 14px',
                        borderRadius: 9,
                        background: SURFACE.pageBg,
                        border: `1px solid ${SURFACE.divider}`,
                        fontSize: 13,
                      }}
                    >
                      <div style={{ minWidth: 0, flex: '1 1 300px' }}>
                        <strong>{Array.from(sh.clients).join(', ') || sh.sheetId}</strong>
                        <div style={{ fontSize: 12, color: INK.muted }}>
                          KPI: {Array.from(sh.metrics).join(', ')} ·{' '}
                          <span style={{ color: STATUS_STYLE.red.fg }}>HTTP 403 no_access</span>
                        </div>
                        <div
                          className="cc-mono"
                          style={{
                            fontSize: 11,
                            color: INK.subtle,
                            marginTop: 2,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {url}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flex: 'none' }}>
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          onClick={() => copyText(`sheet:${sh.sheetId}`, url)}
                        >
                          {copiedId === `sheet:${sh.sheetId}` ? 'Copied ✓' : 'Copy URL'}
                        </button>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="cc-btn cc-btn-sm"
                          onClick={(e) => {
                            const win = window.open(url, '_blank');
                            if (!win) {
                              e.preventDefault();
                              window.location.href = url;
                            }
                          }}
                        >
                          Open Sheet ↗
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
