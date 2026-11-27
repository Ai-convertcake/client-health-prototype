import React, { useMemo, useState } from 'react';
import NumberFlow from '@number-flow/react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { toast } from 'sonner';
import { api } from '../api';
import { MiniRing } from '../components/StatusPill';
import { getAlertRule } from '../config/alertRules';
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { ClientListItem, OverviewResponse } from '../types';
import { fmtKpiValue, fmtShortDate, fmtThb } from '../utils/format';
import { buildSlackDigest } from '../utils/slackDigest';

interface OverviewViewProps {
  data: OverviewResponse;
  clients: ClientListItem[] | null;
  onOpenClient: (client: string) => void;
  onFilterByPm: (pm: string) => void;
  onFilterByRisk: (risk: 'all' | 'red' | 'yellow' | 'green') => void;
  onGoCases: (subtab?: 'complaints' | 'alerts', category?: string) => void;
}

interface DonutDatum {
  key: 'green' | 'red' | 'yellow';
  name: string;
  value: number;
  pct: number;
  color: string;
}

const RADIAN = Math.PI / 180;

function renderFloatingPctBubble(props: {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  percent?: number;
}) {
  const { cx = 0, cy = 0, midAngle = 0, outerRadius = 80, percent = 0 } = props;
  if (percent < 0.04) return null;
  const radius = outerRadius - 2;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  const label = `${Math.round(percent * 100)}%`;

  return (
    <g filter="url(#cc-bubble-shadow)" style={{ pointerEvents: 'none' }}>
      <circle cx={x} cy={y} r={20} fill="#FFFFFF" />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#111827"
        fontSize={12}
        fontWeight={700}
      >
        {label}
      </text>
    </g>
  );
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  data,
  clients,
  onOpenClient,
  onFilterByPm,
  onFilterByRisk,
  onGoCases,
}) => {
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [portfolioScope, setPortfolioScope] = useState<'all' | 'paid'>('all');

  const scopedCounts = useMemo(() => {
    if (portfolioScope === 'paid' && clients && clients.length > 0) {
      const paid = clients.filter((c) => c.is_paid_media);
      const red = paid.filter((c) => c.risk_level === 'red').length;
      const yellow = paid.filter((c) => c.risk_level === 'yellow').length;
      const green = paid.filter((c) => c.risk_level === 'green').length;
      return { total: paid.length, red, yellow, green };
    }
    return {
      total: data.total_active,
      red: data.red_count,
      yellow: data.yellow_count,
      green: data.green_count,
    };
  }, [portfolioScope, clients, data]);

  const donutData: DonutDatum[] = useMemo(() => {
    const t = Math.max(1, scopedCounts.total);
    const raw: DonutDatum[] = [
      {
        key: 'green',
        name: 'ปกติ (On Track)',
        value: scopedCounts.green,
        pct: Math.round((scopedCounts.green / t) * 100),
        color: '#1677E5',
      },
      {
        key: 'yellow',
        name: 'เฝ้าระวัง (Watch)',
        value: scopedCounts.yellow,
        pct: Math.round((scopedCounts.yellow / t) * 100),
        color: '#F2994A',
      },
      {
        key: 'red',
        name: 'ต้องดูแลด่วน (Critical)',
        value: scopedCounts.red,
        pct: Math.round((scopedCounts.red / t) * 100),
        color: '#EB6367',
      },
    ];
    return raw.filter((d) => d.value > 0);
  }, [scopedCounts]);

  const spendComparison = useMemo(() => {
    const current = data.total_spend_30d_thb;
    let prev = 0;
    if (clients && clients.length > 0) {
      for (const c of clients) {
        if (c.spend_prev30d_thb && c.spend_prev30d_thb > 0) prev += c.spend_prev30d_thb;
      }
    }
    const hasPrev = prev > 0;
    const deltaPct = hasPrev ? ((current - prev) / prev) * 100 : null;
    const maxBar = Math.max(current, prev, 1);
    return {
      current,
      prev,
      hasPrev,
      deltaPct,
      currentPct: Math.max(8, Math.round((current / maxBar) * 100)),
      prevPct: hasPrev ? Math.max(8, Math.round((prev / maxBar) * 100)) : 0,
    };
  }, [clients, data.total_spend_30d_thb]);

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
    toast.success('คัดลอกสรุปรายวันสำหรับ Slack แล้ว');
    setTimeout(() => setCopiedDigest(false), 2200);
  };

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Clean Executive Header */}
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
            ภาพรวมสุขภาพลูกค้า
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13.5, color: INK.muted }}>
            ลูกค้าที่ดูแลทั้งหมด {data.total_active} ราย ({data.paid_media_count} Paid Media) · อัปเดตข้อมูลล่าสุด{' '}
            {fmtShortDate(data.as_of_date)}
          </p>
        </div>

        <button type="button" className="cc-btn" onClick={handleCopyDigest}>
          {copiedDigest ? (
            <>
              <Check size={15} strokeWidth={2} style={{ color: '#22A565' }} />
              คัดลอกแล้ว
            </>
          ) : (
            <>
              <Copy size={14} strokeWidth={1.8} />
              คัดลอกสรุป Slack
            </>
          )}
        </button>
      </div>

      {/* Reference-inspired Asymmetric Bento Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 20,
          alignItems: 'stretch',
        }}
      >
        {/* Card 1 (Left): Portfolio Health Donut + MiniRing Breakdown (Approval Ratio motif) */}
        <section
          className="cc-hero-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, letterSpacing: '-0.01em' }}>
                สัดส่วนสุขภาพลูกค้า
              </h2>
              <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                Portfolio Health · คลิกแต่ละกลุ่มเพื่อดูรายชื่อ
              </div>
            </div>
            <div className="cc-inline-tabs">
              <button
                type="button"
                data-active={portfolioScope === 'all'}
                onClick={() => setPortfolioScope('all')}
              >
                ทั้งหมด ({data.total_active})
              </button>
              <button
                type="button"
                data-active={portfolioScope === 'paid'}
                onClick={() => setPortfolioScope('paid')}
              >
                Paid Media ({data.paid_media_count})
              </button>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: 'minmax(220px, 1.05fr) minmax(200px, 0.95fr)',
              gap: 20,
              alignItems: 'center',
            }}
          >
            {/* Donut Chart with Floating White % Bubbles */}
            <div style={{ width: '100%', height: 256, position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <defs>
                    <filter id="cc-bubble-shadow" x="-40%" y="-40%" width="180%" height="180%">
                      <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.12" />
                    </filter>
                  </defs>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={94}
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={1.5}
                    stroke="none"
                    label={renderFloatingPctBubble}
                    labelLine={false}
                    isAnimationActive={false}
                  >
                    {donutData.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={entry.color}
                        style={{ cursor: 'pointer', outline: 'none' }}
                        onClick={() => onFilterByRisk(entry.key)}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number, name: string) => [`${val} ราย`, name]}
                    contentStyle={{
                      background: '#FFFFFF',
                      border: 'none',
                      borderRadius: 12,
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                      fontSize: 12.5,
                      padding: '8px 12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', color: INK.primary }}>
                  <NumberFlow value={scopedCounts.total} />
                </span>
                <span style={{ fontSize: 11.5, color: INK.muted }}>ลูกค้าทั้งหมด</span>
              </div>
            </div>

            {/* Right-side Circular MiniRing Rows */}
            <div style={{ display: 'grid', gap: 14 }}>
              {(
                [
                  {
                    key: 'red' as const,
                    title: 'ต้องดูแลด่วน',
                    sub: 'KPI ต่ำเป้า / เสี่ยงหลุด',
                    count: scopedCounts.red,
                    color: '#EB6367',
                  },
                  {
                    key: 'green' as const,
                    title: 'ปกติ (On Track)',
                    sub: 'ผลงานและแชทอยู่ในเกณฑ์ดี',
                    count: scopedCounts.green,
                    color: '#1677E5',
                  },
                  {
                    key: 'yellow' as const,
                    title: 'เฝ้าระวัง',
                    sub: 'มีสัญญาณเตือนล่วงหน้า',
                    count: scopedCounts.yellow,
                    color: '#F2994A',
                  },
                ]
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onFilterByRisk(item.key)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    padding: '6px 8px',
                    margin: '-6px -8px',
                    borderRadius: 12,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    textAlign: 'left',
                    transition: 'background-color 140ms ease-out',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = SURFACE.hoverBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 650, color: INK.primary }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 12, color: INK.muted }}>{item.sub}</div>
                  </div>
                  <MiniRing value={item.count} max={Math.max(1, scopedCounts.total)} color={item.color} size={46} />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: Two Stacked Reference Cards */}
        <div style={{ display: 'grid', gap: 20, gridTemplateRows: '1fr 1fr' }}>
          {/* Card 2 (Top Right): 30D Ad Spend Comparison (Sick Leave motif) */}
          <section
            className="cc-hero-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, letterSpacing: '-0.01em' }}>
                งบโฆษณารวม 30 วัน
              </h2>
              <span style={{ fontSize: 12.5, color: INK.muted }}>30D Managed Spend</span>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              {spendComparison.hasPrev && (
                <div style={{ display: 'grid', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: 12.5, color: INK.muted }}>30 วันก่อนหน้า</span>
                    <span style={{ fontSize: 15, fontWeight: 650, color: INK.secondary }}>
                      {fmtThb(spendComparison.prev, true)}
                    </span>
                  </div>
                  <div style={{ height: 7, borderRadius: 999, background: SURFACE.trackBg }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${spendComparison.prevPct}%`,
                        borderRadius: 999,
                        background: '#EB6367',
                        opacity: 0.72,
                        transition: 'width 400ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: 12.5, color: INK.muted }}>30 วันล่าสุด</span>
                  <span style={{ fontSize: 18, fontWeight: 700, color: INK.primary }}>
                    {fmtThb(spendComparison.current, true)}
                  </span>
                </div>
                <div style={{ height: 7, borderRadius: 999, background: SURFACE.trackBg }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${spendComparison.currentPct}%`,
                      borderRadius: 999,
                      background: BRAND.primary,
                      transition: 'width 400ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                paddingTop: 12,
                borderTop: `1px solid ${SURFACE.divider}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                fontSize: 12.5,
              }}
            >
              {spendComparison.deltaPct != null ? (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 600,
                    color: spendComparison.deltaPct >= 0 ? '#1D7A4E' : '#C83A40',
                  }}
                >
                  {spendComparison.deltaPct >= 0 ? (
                    <TrendingUp size={15} strokeWidth={2} />
                  ) : (
                    <TrendingDown size={15} strokeWidth={2} />
                  )}
                  {spendComparison.deltaPct >= 0 ? '+' : ''}
                  {spendComparison.deltaPct.toFixed(1)}% เทียบ 30 วันก่อนหน้า
                </span>
              ) : (
                <span style={{ color: INK.muted }}>ยอดรวมจากลูกค้า Paid Media {data.paid_media_count} ราย</span>
              )}
              <span style={{ color: INK.subtle }}>{fmtThb(spendComparison.current)}</span>
            </div>
          </section>

          {/* Card 3 (Bottom Right): First-90-Day & Unacked Action Card (End-Contract Soon motif) */}
          <section
            className="cc-hero-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, letterSpacing: '-0.01em' }}>
                  ลูกค้าใหม่ ≤90 วันที่มีความเสี่ยง
                </h2>
                <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                  ช่วง 3 เดือนแรกเป็นช่วงที่ลูกค้ามีโอกาสหลุดสูงสุด (จากทั้งหมด {data.first_90_total} ราย)
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
              <span
                style={{
                  fontSize: 40,
                  fontWeight: 700,
                  letterSpacing: '-0.04em',
                  lineHeight: 1,
                  color: INK.primary,
                }}
              >
                <NumberFlow value={data.first_90_at_risk} />
              </span>
              <span style={{ fontSize: 13.5, color: INK.muted }}>
                ราย · พลาด KPI 2+ เดือนอีก{' '}
                <strong style={{ color: INK.primary, fontWeight: 650 }}>{data.repeat_miss_count}</strong> ราย
              </span>
            </div>

            <div
              style={{
                paddingTop: 14,
                borderTop: `1px solid ${SURFACE.divider}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 500, color: '#C83A40' }}>
                รอตรวจสอบ {data.total_unacked_alerts} เคส
              </span>
              <button
                type="button"
                className="cc-btn cc-btn-primary"
                onClick={() => onGoCases('alerts', 'churn')}
              >
                ดูเคสเร่งด่วน
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Card 4: Priority Watchlist (Zero internal codes, crisp scannable rows) */}
      <section className="cc-card">
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '22px 26px 16px',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, letterSpacing: '-0.01em' }}>
              ลูกค้าที่ต้องดูแลด่วนวันนี้
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: INK.muted }}>
              เรียงตามความเสี่ยงและงบโฆษณา · คลิกเพื่อดูกราฟ KPI แคมเปญ และคอมเมนต์จากทีม
            </p>
          </div>
          <button
            type="button"
            onClick={() => onFilterByRisk('red')}
            style={{
              border: 0,
              background: 'none',
              color: BRAND.primary,
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: 0,
            }}
          >
            ดูทั้งหมด ({data.red_count})
            <ArrowRight size={14} strokeWidth={2} />
          </button>
        </header>

        <div>
          {data.top_risks.slice(0, 8).map((c) => {
            const st = STATUS_STYLE[c.risk_level];
            const worstRule = c.worst_alert_code ? getAlertRule(c.worst_alert_code) : null;
            const reasonText = worstRule
              ? worstRule.titleTh
              : c.risk_reasons[0] || c.primary_kpi_metric || 'ควรตรวจสอบเพิ่มเติม';

            return (
              <button
                key={c.client}
                type="button"
                onClick={() => onOpenClient(c.client)}
                className="cc-row-btn"
                style={{
                  padding: '15px 26px',
                  borderTop: `1px solid ${SURFACE.divider}`,
                  borderBottom: 0,
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1.4fr) auto 20px',
                  gap: 18,
                  alignItems: 'center',
                }}
              >
                {/* Client + PM */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: st.dot,
                      flexShrink: 0,
                    }}
                  />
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
                    <div style={{ fontSize: 12, color: INK.muted }}>
                      PM {c.pm || 'ยังไม่ระบุ'}
                      {c.first_90_days ? ' · ลูกค้าใหม่ ≤90 วัน' : ''}
                    </div>
                  </div>
                </div>

                {/* Human Thai Primary Reason */}
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 500,
                      color: INK.secondary,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {reasonText}
                  </div>
                  {c.risk_reasons[0] && (
                    <div
                      style={{
                        fontSize: 12,
                        color: INK.subtle,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c.risk_reasons[0]}
                    </div>
                  )}
                </div>

                {/* Primary KPI 30D vs Target */}
                <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: INK.primary }}>
                    {c.primary_perf_30d != null
                      ? fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)
                      : fmtThb(c.spend_30d_thb, true)}
                  </div>
                  <div style={{ fontSize: 12, color: INK.muted }}>
                    {c.primary_target_30d != null
                      ? `เป้า ${fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}`
                      : c.primary_kpi_metric || 'งบ 30 วัน'}
                  </div>
                </div>

                <ChevronRight size={16} strokeWidth={1.8} style={{ color: INK.subtle }} />
              </button>
            );
          })}
        </div>
      </section>

      {/* Card 5: PM Portfolio Scorecard with Proportional Health Bars */}
      <section className="cc-card" style={{ overflowX: 'auto' }}>
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '22px 26px 16px',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, letterSpacing: '-0.01em' }}>
              ภาพรวมตามผู้ดูแล (PM Portfolio)
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: INK.muted }}>
              คลิกชื่อ PM เพื่อกรองดูรายชื่อลูกค้าที่ดูแลทั้งหมด
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12, color: INK.muted }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#EB6367' }} />
              ด่วน
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F2994A' }} />
              เฝ้าระวัง
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#1677E5' }} />
              ปกติ
            </span>
          </div>
        </header>

        <div style={{ minWidth: 720 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(150px, 1.1fr) 76px minmax(180px, 1.5fr) 150px 115px 20px',
              gap: 16,
              padding: '10px 26px',
              fontSize: 12,
              fontWeight: 500,
              color: INK.subtle,
              borderTop: `1px solid ${SURFACE.divider}`,
              borderBottom: `1px solid ${SURFACE.divider}`,
            }}
          >
            <span>ผู้ดูแล (PM)</span>
            <span style={{ textAlign: 'right' }}>ลูกค้า</span>
            <span>สัดส่วนสุขภาพ</span>
            <span style={{ textAlign: 'right' }}>ด่วน / เฝ้าระวัง / ปกติ</span>
            <span style={{ textAlign: 'right' }}>งบ 30 วัน</span>
            <span />
          </div>

          {data.pm_scorecard.map((row) => {
            const total = Math.max(1, row.total_clients);
            const redW = (row.red_count / total) * 100;
            const yellowW = (row.yellow_count / total) * 100;
            const greenW = (row.green_count / total) * 100;

            return (
              <button
                key={row.pm}
                type="button"
                onClick={() => onFilterByPm(row.pm)}
                className="cc-row-btn"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(150px, 1.1fr) 76px minmax(180px, 1.5fr) 150px 115px 20px',
                  gap: 16,
                  padding: '14px 26px',
                  alignItems: 'center',
                  fontSize: 13.5,
                }}
              >
                <div>
                  <div style={{ fontWeight: 650, color: INK.primary }}>{row.pm}</div>
                  {row.first_90_count > 0 && (
                    <div style={{ fontSize: 11.5, color: INK.subtle }}>
                      ลูกค้าใหม่ ≤90 วัน {row.first_90_count} ราย
                    </div>
                  )}
                </div>

                <span style={{ textAlign: 'right', fontWeight: 600, color: INK.secondary }}>
                  {row.total_clients}
                </span>

                {/* Sleek Proportional Health Bar */}
                <div
                  style={{
                    height: 7,
                    borderRadius: 999,
                    background: SURFACE.trackBg,
                    display: 'flex',
                    overflow: 'hidden',
                    gap: 2,
                  }}
                >
                  {redW > 0 && <div style={{ width: `${redW}%`, background: '#EB6367', borderRadius: 999 }} />}
                  {yellowW > 0 && <div style={{ width: `${yellowW}%`, background: '#F2994A', borderRadius: 999 }} />}
                  {greenW > 0 && <div style={{ width: `${greenW}%`, background: '#1677E5', borderRadius: 999 }} />}
                </div>

                <div style={{ textAlign: 'right', fontSize: 13, whiteSpace: 'nowrap' }}>
                  <span style={{ fontWeight: row.red_count > 0 ? 700 : 400, color: row.red_count > 0 ? '#C83A40' : INK.faint }}>
                    {row.red_count}
                  </span>
                  <span style={{ color: INK.faint, margin: '0 6px' }}>/</span>
                  <span style={{ fontWeight: row.yellow_count > 0 ? 600 : 400, color: row.yellow_count > 0 ? '#B86214' : INK.faint }}>
                    {row.yellow_count}
                  </span>
                  <span style={{ color: INK.faint, margin: '0 6px' }}>/</span>
                  <span style={{ fontWeight: 500, color: '#1677E5' }}>{row.green_count}</span>
                </div>

                <span style={{ textAlign: 'right', fontWeight: 650, color: INK.primary }}>
                  {fmtThb(row.spend_30d_thb, true)}
                </span>

                <ChevronRight size={15} strokeWidth={1.8} style={{ color: INK.subtle }} />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
