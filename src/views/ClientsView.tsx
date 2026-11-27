import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import { Sparkline } from '../components/Sparkline';
import { RiskDotLabel, TargetProgressBar } from '../components/StatusPill';
import { getAlertRule } from '../config/alertRules';
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { ClientListItem } from '../types';
import { fmtKpiValue, fmtThb, isHigherBetter } from '../utils/format';

interface ClientsViewProps {
  clients: ClientListItem[];
  riskFilter: 'all' | 'red' | 'yellow' | 'green';
  onRiskFilterChange: (r: 'all' | 'red' | 'yellow' | 'green') => void;
  pmFilter: string;
  onPmFilterChange: (pm: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenClient: (client: string) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  riskFilter,
  onRiskFilterChange,
  pmFilter,
  onPmFilterChange,
  searchQuery,
  onSearchChange,
  onOpenClient,
}) => {
  const [paidOnly, setPaidOnly] = useState(false);
  const [first90Only, setFirst90Only] = useState(false);
  const [layout, setLayout] = useState<'table' | 'cards'>('table');
  const [limit, setLimit] = useState(30);

  const pms = useMemo(() => {
    const set = new Set<string>();
    for (const c of clients) set.add(c.pm?.trim() || 'ยังไม่ระบุ');
    return Array.from(set).sort();
  }, [clients]);

  const scoped = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clients.filter((c) => {
      if (pmFilter !== 'all' && (c.pm?.trim() || 'ยังไม่ระบุ') !== pmFilter) return false;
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
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Clean Page Title */}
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
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.2,
              color: INK.primary,
            }}
          >
            รายชื่อลูกค้าทั้งหมด
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13.5, color: INK.muted }}>
            ติดตาม Main KPI 30 วัน เทียบเป้าหมาย แนวโน้ม และสถานะความเสี่ยงของลูกค้าทุกราย
          </p>
        </div>

        <div className="cc-seg">
          <button
            type="button"
            data-active={layout === 'table'}
            onClick={() => setLayout('table')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <List size={14} strokeWidth={1.8} />
            ตาราง
          </button>
          <button
            type="button"
            data-active={layout === 'cards'}
            onClick={() => setLayout('cards')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <LayoutGrid size={14} strokeWidth={1.8} />
            การ์ด
          </button>
        </div>
      </div>

      {/* Filter Bar: Inline Underlined Status Tabs + Quiet Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div className="cc-inline-tabs">
          {(
            [
              ['all', `ทั้งหมด (${counts.all})`],
              ['red', `ต้องดูแลด่วน (${counts.red})`],
              ['yellow', `เฝ้าระวัง (${counts.yellow})`],
              ['green', `ปกติ (${counts.green})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-active={riskFilter === id}
              onClick={() => {
                onRiskFilterChange(id);
                setLimit(30);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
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
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setLimit(30);
              }}
              placeholder="กรองชื่อลูกค้า, PM, KPI…"
              className="cc-input"
              style={{ paddingLeft: 32, paddingRight: searchQuery ? 30 : 12, width: 210 }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="ล้างคำค้นหา"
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
            onChange={(e) => {
              onPmFilterChange(e.target.value);
              setLimit(30);
            }}
            className="cc-input"
            style={{ background: '#FFFFFF' }}
          >
            <option value="all">ผู้ดูแลทั้งหมด ({pms.length})</option>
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
            style={{ padding: '6px 13px', fontSize: 12.5 }}
          >
            Paid Media
          </button>

          <button
            type="button"
            className="cc-chip"
            data-active={first90Only}
            onClick={() => setFirst90Only((v) => !v)}
            style={{ padding: '6px 13px', fontSize: 12.5 }}
          >
            ลูกค้าใหม่ ≤90 วัน
          </button>
        </div>
      </div>

      {/* Table or Card View */}
      {layout === 'table' ? (
        <section className="cc-card" style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 880 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'minmax(200px, 1.55fr) minmax(118px, 0.9fr) minmax(145px, 1.1fr) 128px 104px minmax(155px, 1fr) 20px',
                gap: 16,
                padding: '13px 24px',
                fontSize: 12,
                fontWeight: 500,
                color: INK.subtle,
                borderBottom: `1px solid ${SURFACE.divider}`,
              }}
            >
              <span>ลูกค้า</span>
              <span>Main KPI (30 วัน)</span>
              <span>เทียบเป้าหมาย</span>
              <span>แนวโน้ม 30 วัน</span>
              <span style={{ textAlign: 'right' }}>งบ 30 วัน</span>
              <span>สถานะ</span>
              <span />
            </div>

            {visible.map((c) => {
              const st = STATUS_STYLE[c.risk_level];
              const hb = isHigherBetter(c.primary_metric_type);
              const deltaGood =
                c.primary_delta_pct == null ? true : hb ? c.primary_delta_pct >= 0 : c.primary_delta_pct <= 0;
              const worstRule = c.worst_alert_code ? getAlertRule(c.worst_alert_code) : null;

              return (
                <button
                  key={c.client}
                  type="button"
                  onClick={() => onOpenClient(c.client)}
                  className="cc-row-btn"
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'minmax(200px, 1.55fr) minmax(118px, 0.9fr) minmax(145px, 1.1fr) 128px 104px minmax(155px, 1fr) 20px',
                    gap: 16,
                    padding: '15px 24px',
                    alignItems: 'center',
                  }}
                >
                  {/* Client */}
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 650,
                        fontSize: 14.5,
                        color: INK.primary,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c.client}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: INK.muted,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      PM {c.pm || '—'} · {c.primary_kpi_metric || (c.is_paid_media ? 'ยังไม่ตั้ง KPI' : 'Non-Paid')}
                      {c.first_90_days ? ' · ≤90 วัน' : ''}
                    </div>
                  </div>

                  {/* Main KPI 30D */}
                  <div>
                    <div style={{ fontSize: 15.5, fontWeight: 700, letterSpacing: '-0.02em', color: INK.primary }}>
                      {fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)}
                    </div>
                    <div style={{ fontSize: 12, color: INK.muted }}>
                      {c.primary_target_30d != null
                        ? `เป้า ${fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}`
                        : c.primary_platform || '—'}
                    </div>
                  </div>

                  {/* Target Progress */}
                  <TargetProgressBar pacingPct={c.primary_pacing_pct} riskLevel={c.risk_level} />

                  {/* Sparkline + 14D Delta */}
                  <div style={{ display: 'grid', gap: 4 }}>
                    <Sparkline values={c.sparkline} color={st.color} width={114} height={24} />
                    {c.primary_delta_pct != null ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          fontWeight: 600,
                          fontSize: 11.5,
                          color: deltaGood ? '#1D7A4E' : '#C83A40',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {c.primary_delta_pct >= 0 ? (
                          <ArrowUpRight size={13} strokeWidth={2} />
                        ) : (
                          <ArrowDownRight size={13} strokeWidth={2} />
                        )}
                        {Math.abs(c.primary_delta_pct).toFixed(1)}% (14D)
                      </span>
                    ) : (
                      <span style={{ fontSize: 11.5, color: INK.subtle }}>
                        {c.spend_mom_pct != null
                          ? `${c.spend_mom_pct >= 0 ? '+' : ''}${c.spend_mom_pct.toFixed(0)}% งบ MoM`
                          : '—'}
                      </span>
                    )}
                  </div>

                  {/* 30D Spend */}
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 650, fontSize: 14, color: INK.primary }}>
                      {fmtThb(c.spend_30d_thb, true)}
                    </div>
                    <div style={{ fontSize: 11.5, color: INK.subtle }}>
                      {c.active_alert_count > 0 ? `${c.active_alert_count} เคส` : 'ไม่มีเคส'}
                    </div>
                  </div>

                  {/* Status + Plain Thai Reason (zero internal codes!) */}
                  <div style={{ display: 'grid', gap: 3, minWidth: 0 }}>
                    <RiskDotLabel level={c.risk_level} />
                    <span
                      style={{
                        fontSize: 11.5,
                        color: INK.muted,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {worstRule
                        ? `${worstRule.shortTh} · ${c.worst_alert_days_open} วัน`
                        : c.kpi_months_missed_3m > 0
                          ? `พลาด KPI ${c.kpi_months_missed_3m}/${c.kpi_months_checked_3m} เดือน`
                          : 'ผลงานปกติ'}
                    </span>
                  </div>

                  <ChevronRight size={15} strokeWidth={1.8} style={{ color: INK.subtle }} />
                </button>
              );
            })}

            {filtered.length === 0 && (
              <div style={{ padding: '40px 24px', textAlign: 'center', color: INK.muted }}>
                ไม่พบลูกค้าที่ตรงกับเงื่อนไขที่เลือก
              </div>
            )}
          </div>
        </section>
      ) : (
        /* Spacious Borderless Card Grid */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 18,
          }}
        >
          {visible.map((c) => {
            const worstRule = c.worst_alert_code ? getAlertRule(c.worst_alert_code) : null;
            return (
              <button
                key={c.client}
                type="button"
                onClick={() => onOpenClient(c.client)}
                className="cc-card cc-card-hover"
                style={{
                  textAlign: 'left',
                  padding: '22px 24px',
                  cursor: 'pointer',
                  display: 'grid',
                  gap: 16,
                  border: 0,
                  color: INK.primary,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 15.5,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c.client}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: INK.muted,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      PM {c.pm || '—'}
                      {c.industry ? ` · ${c.industry}` : ''}
                    </div>
                  </div>
                  <RiskDotLabel level={c.risk_level} />
                </div>

                <div>
                  <div style={{ fontSize: 12, color: INK.muted }}>
                    {c.primary_kpi_metric || 'Main KPI'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
                    <span style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.03em' }}>
                      {fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)}
                    </span>
                    {c.primary_target_30d != null && (
                      <span style={{ fontSize: 12.5, color: INK.muted }}>
                        เป้า {fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}
                      </span>
                    )}
                  </div>
                </div>

                <TargetProgressBar pacingPct={c.primary_pacing_pct} riskLevel={c.risk_level} />

                <div
                  style={{
                    paddingTop: 12,
                    borderTop: `1px solid ${SURFACE.divider}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 12,
                    color: INK.muted,
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {worstRule ? worstRule.shortTh : c.first_90_days ? 'ลูกค้าใหม่ ≤90 วัน' : 'ผลงานปกติ'}
                  </span>
                  <span style={{ fontWeight: 600, color: INK.primary, flexShrink: 0 }}>
                    {fmtThb(c.spend_30d_thb, true)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Clean Footer Pagination */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          fontSize: 12.5,
          color: INK.muted,
        }}
      >
        <span>
          แสดง {visible.length} จาก {filtered.length} ราย · ขีดตั้งบนแถบความคืบหน้า = เป้าหมาย 100%
        </span>
        {filtered.length > limit && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button type="button" className="cc-btn" onClick={() => setLimit((n) => n + 30)}>
              แสดงเพิ่ม 30 ราย
            </button>
            <button
              type="button"
              onClick={() => setLimit(filtered.length)}
              style={{
                border: 0,
                background: 'none',
                color: BRAND.primary,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              แสดงทั้งหมด ({filtered.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
