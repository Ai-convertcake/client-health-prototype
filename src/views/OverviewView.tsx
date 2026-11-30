import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  MessageSquare,
  TrendingDown,
  TrendingUp,
  Video,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { toast } from 'sonner';
import { api } from '../api';
import { Sparkline } from '../components/Sparkline';
import { AvatarBadge, BrandMark, MiniRing, TargetProgressBar } from '../components/StatusPill';
import { getAlertRule } from '../config/alertRules';
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { ClientListItem, ComplaintsFeedResponse, OverviewResponse } from '../types';
import { fmtKpiValue, fmtShortDate, fmtThb } from '../utils/format';
import { buildSlackDigest } from '../utils/slackDigest';

interface OverviewViewProps {
  data: OverviewResponse;
  clients: ClientListItem[] | null;
  complaints: ComplaintsFeedResponse | null;
  actor: string;
  onOpenClient: (client: string) => void;
  onFilterByPm: (pm: string) => void;
  onFilterByRisk: (risk: 'all' | 'red' | 'yellow' | 'green') => void;
  onFilterFirst90: () => void;
  onGoComplaints: (subtab?: 'complaints' | 'alerts' | 'notes', awaitingOnly?: boolean) => void;
  onGoTeam: () => void;
}

interface DonutDatum {
  key: 'green' | 'red' | 'yellow';
  name: string;
  value: number;
  pct: number;
  color: string;
}

const RADIAN = Math.PI / 180;

function greetingByHour(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 18) return 'Good afternoon';
  return 'Good evening';
}

function cleanQuote(raw: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/:[a-z0-9_+-]+:/gi, '')
    .replace(/^["“”'\s]+|["“”'\s]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function renderFloatingPctBubble(props: {
  cx?: number;
  cy?: number;
  midAngle?: number;
  outerRadius?: number;
  percent?: number;
}) {
  const { cx = 0, cy = 0, midAngle = 0, outerRadius = 82, percent = 0 } = props;
  if (percent < 0.04) return null;
  const radius = outerRadius - 2;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  const label = `${Math.round(percent * 100)}%`;

  return (
    <g filter="url(#cc-donut-bubble)" style={{ pointerEvents: 'none' }}>
      <circle cx={x} cy={y} r={19} fill="#FFFFFF" />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#0F172A"
        fontSize={11.5}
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
  complaints,
  actor,
  onOpenClient,
  onFilterByPm,
  onFilterByRisk,
  onFilterFirst90,
  onGoComplaints,
  onGoTeam,
}) => {
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [portfolioScope, setPortfolioScope] = useState<'all' | 'paid'>('all');

  const scopedCounts = useMemo(() => {
    if (portfolioScope === 'paid' && clients && clients.length > 0) {
      const paid = clients.filter((c) => c.is_paid_media);
      return {
        total: paid.length,
        red: paid.filter((c) => c.risk_level === 'red').length,
        yellow: paid.filter((c) => c.risk_level === 'yellow').length,
        green: paid.filter((c) => c.risk_level === 'green').length,
      };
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
    return [
      {
        key: 'green' as const,
        name: 'On Track',
        value: scopedCounts.green,
        pct: Math.round((scopedCounts.green / t) * 100),
        color: '#1D5BF5',
      },
      {
        key: 'yellow' as const,
        name: 'Watch',
        value: scopedCounts.yellow,
        pct: Math.round((scopedCounts.yellow / t) * 100),
        color: '#F59E0B',
      },
      {
        key: 'red' as const,
        name: 'Critical',
        value: scopedCounts.red,
        pct: Math.round((scopedCounts.red / t) * 100),
        color: '#E5484D',
      },
    ].filter((d) => d.value > 0);
  }, [scopedCounts]);

  const spendStats = useMemo(() => {
    const current = data.total_spend_30d_thb;
    let prev = 0;
    const aggSpark: number[] = [];
    if (clients && clients.length > 0) {
      for (const c of clients) {
        if (c.spend_prev30d_thb && c.spend_prev30d_thb > 0) prev += c.spend_prev30d_thb;
        c.sparkline.forEach((v, i) => {
          aggSpark[i] = (aggSpark[i] || 0) + v;
        });
      }
    }
    const deltaPct = prev > 0 ? ((current - prev) / prev) * 100 : null;
    return { current, prev, deltaPct, spark: aggSpark };
  }, [clients, data.total_spend_30d_thb]);

  const prioritizedComplaints = useMemo(() => {
    const items = complaints?.items ?? [];
    const sorted = [...items].sort((a, b) => {
      if (a.team_replied !== b.team_replied) return a.team_replied ? 1 : -1;
      if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1;
      return b.post_date.localeCompare(a.post_date);
    });
    const seen = new Set<string>();
    const unique: typeof sorted = [];
    for (const item of sorted) {
      const key = (item.client || item.client_raw).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(item);
      if (unique.length >= 6) break;
    }
    return unique;
  }, [complaints]);

  const awaitingReplies = complaints?.awaiting_reply_count ?? 0;

  const focusSummary = useMemo(() => {
    const parts: string[] = [];
    if (awaitingReplies > 0) {
      parts.push(`มี ${awaitingReplies} เคสลูกค้าที่รอทีมตอบกลับใน Slack`);
    }
    if (data.red_count > 0) {
      parts.push(`${data.red_count} รายอยู่ในกลุ่มวิกฤตที่ต้องรีบตรวจสอบ`);
    }
    if (data.first_90_at_risk > 0) {
      parts.push(`${data.first_90_at_risk} รายมีความเสี่ยงในช่วง 90 วันแรก`);
    }
    if (parts.length === 0) {
      return 'บัญชีลูกค้าและเธรดแชทใน Slack ทั้งหมดอยู่ในสถานะปกติ';
    }
    return parts.join(' · ');
  }, [awaitingReplies, data.red_count, data.first_90_at_risk]);

  const handleCopyDigest = async () => {
    try {
      const openAlerts = await api.listAlerts({ status: 'open', severity: 'red' });
      const text = buildSlackDigest(data, openAlerts, complaints);
      await navigator.clipboard?.writeText(text);
    } catch {
      const text = buildSlackDigest(data, undefined, complaints);
      await navigator.clipboard?.writeText(text).catch(() => {});
    }
    setCopiedDigest(true);
    toast.success('Executive Slack digest copied to clipboard');
    setTimeout(() => setCopiedDigest(false), 2200);
  };

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Greeting Header */}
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
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.18,
              color: INK.primary,
            }}
          >
            {greetingByHour()}, {actor}
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: INK.muted }}>
            ดูแลลูกค้าทั้งหมด {data.total_active} ราย (Paid Media {data.paid_media_count} ราย) · อัปเดตข้อมูลล่าสุด{' '}
            {fmtShortDate(data.as_of_date)}
          </p>
        </div>

        <button type="button" className="cc-btn" onClick={handleCopyDigest}>
          {copiedDigest ? (
            <>
              <Check size={15} strokeWidth={2} style={{ color: '#047857' }} />
              Digest Copied
            </>
          ) : (
            <>
              <Copy size={14} strokeWidth={1.85} />
              Copy Slack Digest
            </>
          )}
        </button>
      </div>

      {/* Single Calm Focus Banner (Noteflow-inspired Focal Point) */}
      <section
        className="cc-card"
        style={{
          padding: '16px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: awaitingReplies > 0 || data.red_count > 0 ? '#FEF2F2' : '#ECFDF5',
              color: awaitingReplies > 0 || data.red_count > 0 ? '#C42B30' : '#047857',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {awaitingReplies > 0 || data.red_count > 0 ? (
              <AlertTriangle size={18} strokeWidth={2} />
            ) : (
              <CheckCircle2 size={18} strokeWidth={2} />
            )}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: INK.primary }}>
              Today&apos;s Priority Focus
            </div>
            <div style={{ fontSize: 13.5, color: INK.secondary, marginTop: 2 }}>{focusSummary}</div>
          </div>
        </div>

        <button
          type="button"
          className="cc-btn cc-btn-primary"
          onClick={() =>
            awaitingReplies > 0
              ? onGoComplaints('complaints', true)
              : onFilterByRisk('red')
          }
        >
          {awaitingReplies > 0 ? 'Review Unanswered Complaints' : 'Review Critical Accounts'}
          <ArrowRight size={15} strokeWidth={2} />
        </button>
      </section>

      {/* Row 1: 4 Executive KPI Cards (ref-full-layout rhythm) */}
      <div className="grid-4">
        <button
          type="button"
          onClick={() => onFilterByRisk('red')}
          className="cc-card-interactive"
          style={{
            border: 0,
            padding: '20px 22px',
            textAlign: 'left',
            cursor: 'pointer',
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: INK.muted }}>Critical Clients</span>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#E5484D',
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: INK.primary, lineHeight: 1.1 }}>
              {data.red_count}
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: '#B45309' }}>
              +{data.yellow_count} Watch
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: INK.subtle }}>
            {data.total_unacked_alerts} แจ้งเตือนที่ยังไม่ได้รับทราบ
          </div>
        </button>

        <button
          type="button"
          onClick={() => onGoComplaints('complaints', awaitingReplies > 0)}
          className="cc-card-interactive"
          style={{
            border: 0,
            padding: '20px 22px',
            textAlign: 'left',
            cursor: 'pointer',
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: INK.muted }}>
              Unanswered Complaints
            </span>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: awaitingReplies > 0 ? '#E5484D' : '#10B981',
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
            <span
              style={{
                fontSize: 32,
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: awaitingReplies > 0 ? '#C42B30' : INK.primary,
                lineHeight: 1.1,
              }}
            >
              {awaitingReplies}
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: '#047857' }}>
              ตอบแล้ว {complaints?.replied_count ?? 0}
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: INK.subtle }}>
            จาก Slack #team-updates ({complaints?.days ?? 30} วันล่าสุด)
          </div>
        </button>

        <button
          type="button"
          onClick={onFilterFirst90}
          className="cc-card-interactive"
          style={{
            border: 0,
            padding: '20px 22px',
            textAlign: 'left',
            cursor: 'pointer',
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: INK.muted }}>
              First-90-Day at Risk
            </span>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#F59E0B',
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: INK.primary, lineHeight: 1.1 }}>
              {data.first_90_at_risk}
              <span style={{ fontSize: 16, fontWeight: 500, color: INK.subtle }}>
                {' '}
                / {data.first_90_total}
              </span>
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: INK.muted }}>
              พลาดเป้าซ้ำ {data.repeat_miss_count} ราย
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: INK.subtle }}>ช่วงออนบอร์ดที่มีความเสี่ยงลูกค้าหลุดสูงสุด</div>
        </button>

        <div
          className="cc-panel"
          style={{
            padding: '20px 22px',
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: INK.muted }}>30D Managed Spend</span>
            <Sparkline values={spendStats.spark} color={BRAND.primary} width={68} height={20} />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.03em', color: INK.primary, lineHeight: 1.1 }}>
              {fmtThb(spendStats.current, true)}
            </span>
            {spendStats.deltaPct != null && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: spendStats.deltaPct >= 0 ? '#047857' : '#C42B30',
                }}
              >
                {spendStats.deltaPct >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {spendStats.deltaPct >= 0 ? '+' : ''}
                {spendStats.deltaPct.toFixed(1)}%
              </span>
            )}
          </div>
          <div style={{ fontSize: 12.5, color: INK.subtle }}>
            {spendStats.prev > 0 ? `30 วันก่อนหน้า ${fmtThb(spendStats.prev, true)}` : `ลูกค้า Paid Media ${data.paid_media_count} ราย`}
          </div>
        </div>
      </div>

      {/* Row 2: 2 Side-by-Side Executive Charts (ref-charts-style + ref-full-layout) */}
      <div className="grid-2">
        {/* Left Chart: Portfolio Health Floating-% Donut */}
        <section className="cc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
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
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em' }}>
                Portfolio Health
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: INK.muted }}>
                คลิกแต่ละสถานะเพื่อกรองรายชื่อลูกค้า
              </p>
            </div>
            <div className="cc-inline-tabs">
              <button
                type="button"
                data-active={portfolioScope === 'all'}
                onClick={() => setPortfolioScope('all')}
              >
                All ({data.total_active})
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
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
              alignItems: 'center',
            }}
          >
            <div style={{ width: '100%', height: 236, position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <defs>
                    <filter id="cc-donut-bubble" x="-40%" y="-40%" width="180%" height="180%">
                      <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.12" />
                    </filter>
                  </defs>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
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
                    formatter={(val: number, name: string) => [`${val} clients`, name]}
                    contentStyle={{
                      background: '#FFFFFF',
                      border: 'none',
                      borderRadius: 12,
                      boxShadow: '0 10px 28px rgba(15, 23, 42, 0.12)',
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
                  {scopedCounts.total}
                </span>
                <span style={{ fontSize: 11.5, color: INK.muted }}>Active Clients</span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              {(
                [
                  {
                    key: 'red' as const,
                    title: 'Critical',
                    sub: 'KPI ตก เสี่ยงหลุด หรือมีเคสร้องเรียนเร่งด่วน',
                    count: scopedCounts.red,
                    color: '#E5484D',
                  },
                  {
                    key: 'yellow' as const,
                    title: 'Watch',
                    sub: 'เริ่มมีสัญญาณเตือน ควรติดตามใกล้ชิด',
                    count: scopedCounts.yellow,
                    color: '#F59E0B',
                  },
                  {
                    key: 'green' as const,
                    title: 'On Track',
                    sub: 'ผลงานตามเป้าและภาพรวมลูกค้าปกติ',
                    count: scopedCounts.green,
                    color: '#1D5BF5',
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onFilterByRisk(item.key)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    padding: '8px 10px',
                    margin: '-4px -10px',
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
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: INK.primary }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: INK.muted }}>{item.sub}</div>
                  </div>
                  <MiniRing value={item.count} max={Math.max(1, scopedCounts.total)} color={item.color} size={44} />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Chart: PM Portfolio Workload */}
        <section className="cc-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em' }}>
                Risk Distribution by PM
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: INK.muted }}>
                เรียงตามจำนวนลูกค้าวิกฤต · คลิกชื่อ PM เพื่อดูลูกค้าที่ดูแล
              </p>
            </div>
            <button
              type="button"
              onClick={onGoTeam}
              style={{
                border: 0,
                background: 'none',
                color: BRAND.primary,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: 0,
              }}
            >
              All {data.pm_scorecard.length} PMs
              <ArrowRight size={14} strokeWidth={2} />
            </button>
          </div>

          <div style={{ display: 'grid', gap: 8 }}>
            {data.pm_scorecard.slice(0, 6).map((pm) => {
              const total = Math.max(1, pm.total_clients);
              const rW = (pm.red_count / total) * 100;
              const yW = (pm.yellow_count / total) * 100;
              const gW = (pm.green_count / total) * 100;
              return (
                <button
                  key={pm.pm}
                  type="button"
                  onClick={() => onFilterByPm(pm.pm)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    padding: '8px 10px',
                    margin: '0 -10px',
                    borderRadius: 10,
                    cursor: 'pointer',
                    display: 'grid',
                    gridTemplateColumns: 'minmax(110px, 0.9fr) minmax(110px, 1.2fr) 92px 76px',
                    gap: 12,
                    alignItems: 'center',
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
                  <span style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    <AvatarBadge name={pm.pm} size={26} />
                    <span
                      style={{
                        fontSize: 13.5,
                        fontWeight: 600,
                        color: INK.primary,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {pm.pm}
                    </span>
                  </span>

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
                    {rW > 0 && <div style={{ width: `${rW}%`, background: '#E5484D', borderRadius: 999 }} />}
                    {yW > 0 && <div style={{ width: `${yW}%`, background: '#F59E0B', borderRadius: 999 }} />}
                    {gW > 0 && <div style={{ width: `${gW}%`, background: '#1D5BF5', borderRadius: 999 }} />}
                  </div>

                  <span style={{ fontSize: 12.5, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <strong style={{ color: pm.red_count > 0 ? '#C42B30' : INK.faint }}>{pm.red_count}</strong>
                    <span style={{ color: INK.faint, margin: '0 4px' }}>/</span>
                    <span style={{ color: pm.yellow_count > 0 ? '#B45309' : INK.faint, fontWeight: 500 }}>
                      {pm.yellow_count}
                    </span>
                    <span style={{ color: INK.faint, margin: '0 4px' }}>/</span>
                    <span style={{ color: '#1D5BF5', fontWeight: 500 }}>{pm.green_count}</span>
                  </span>

                  <span style={{ fontSize: 12.5, fontWeight: 600, color: INK.secondary, textAlign: 'right' }}>
                    {fmtThb(pm.spend_30d_thb, true)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 3: 2 Side-by-Side Actionable Lists (Priority Accounts + Live Complaints) */}
      <div className="grid-2">
        {/* Left List: Priority Accounts Today */}
        <section className="cc-card">
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '20px 24px 14px',
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em' }}>
                Priority Accounts Today
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: INK.muted }}>
                บัญชีที่มีความเสี่ยงและงบสูงที่ควรตรวจสอบก่อน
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
                gap: 4,
                padding: 0,
              }}
            >
              View all ({data.red_count})
              <ArrowRight size={14} strokeWidth={2} />
            </button>
          </header>

          <div>
            {data.top_risks.slice(0, 7).map((c) => {
              const st = STATUS_STYLE[c.risk_level];
              const rule = c.worst_alert_code ? getAlertRule(c.worst_alert_code) : null;
              const reason = rule ? rule.title : c.primary_kpi_metric || 'Needs executive review';

              return (
                <button
                  key={c.client}
                  type="button"
                  onClick={() => onOpenClient(c.client)}
                  className="cc-row-btn"
                  style={{
                    padding: '14px 24px',
                    borderTop: `1px solid ${SURFACE.divider}`,
                    borderBottom: 0,
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1.35fr) minmax(105px, 0.85fr) auto 18px',
                    gap: 14,
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                    <BrandMark name={c.client} hasLogo={c.has_logo} size={30} />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 14,
                          color: INK.primary,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: st.dot,
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.client}
                        </span>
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
                        {reason} · PM {c.pm || 'Unassigned'}
                      </div>
                    </div>
                  </div>

                  <TargetProgressBar pacingPct={c.primary_pacing_pct} riskLevel={c.risk_level} compact />

                  <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: INK.primary }}>
                      {c.primary_perf_30d != null
                        ? fmtKpiValue(c.primary_perf_30d, c.primary_metric_type, c.primary_kpi_metric)
                        : fmtThb(c.spend_30d_thb, true)}
                    </div>
                    <div style={{ fontSize: 11.5, color: INK.subtle }}>
                      {c.primary_target_30d != null
                        ? `Target ${fmtKpiValue(c.primary_target_30d, c.primary_metric_type, c.primary_kpi_metric)}`
                        : '30D Spend'}
                    </div>
                  </div>

                  <ChevronRight size={15} strokeWidth={1.8} style={{ color: INK.subtle }} />
                </button>
              );
            })}
          </div>
        </section>

        {/* Right List: Latest Client Complaints & Team Action Status */}
        <section className="cc-card">
          <header
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '20px 24px 14px',
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em' }}>
                Latest Client Complaints
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: INK.muted }}>
                จาก Slack #team-updates · แสดงเคสที่รอทีมตอบก่อน
              </p>
            </div>
            <button
              type="button"
              onClick={() => onGoComplaints('complaints', false)}
              style={{
                border: 0,
                background: 'none',
                color: BRAND.primary,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: 0,
              }}
            >
              Open Inbox ({complaints?.total_complaints ?? 0})
              <ArrowRight size={14} strokeWidth={2} />
            </button>
          </header>

          {prioritizedComplaints.length === 0 ? (
            <div
              style={{
                padding: '36px 24px',
                borderTop: `1px solid ${SURFACE.divider}`,
                color: INK.muted,
                fontSize: 13.5,
                textAlign: 'center',
              }}
            >
              ไม่มีเคสร้องเรียนจากลูกค้าใน Slack #team-updates ช่วง 30 วันที่ผ่านมา
            </div>
          ) : (
            <div>
              {prioritizedComplaints.map((item) => {
                const quote = cleanQuote(item.quote) || item.reason || '';
                const isMeeting = item.source_type === 'meeting';
                const latestReply = item.replies[item.replies.length - 1];
                return (
                  <button
                    key={`${item.post_ts}-${item.client_raw}-${item.source_type}`}
                    type="button"
                    onClick={() =>
                      item.client ? onOpenClient(item.client) : onGoComplaints('complaints', !item.team_replied)
                    }
                    className="cc-row-btn"
                    style={{
                      padding: '14px 24px',
                      borderTop: `1px solid ${SURFACE.divider}`,
                      borderBottom: 0,
                      display: 'grid',
                      gap: 6,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: item.severity === 'red' ? '#E5484D' : '#F59E0B',
                            flexShrink: 0,
                          }}
                        />
                        <span
                          style={{
                            fontWeight: 600,
                            fontSize: 14,
                            color: INK.primary,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.client || item.client_raw}
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11.5,
                            color: INK.subtle,
                            flexShrink: 0,
                          }}
                        >
                          {isMeeting ? <Video size={12} /> : <MessageSquare size={12} />}
                          {isMeeting ? 'Meeting' : 'LINE'} · {fmtShortDate(item.post_date)}
                        </span>
                      </div>

                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '2px 9px',
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 600,
                          flexShrink: 0,
                          color: item.team_replied ? '#047857' : '#C42B30',
                          background: item.team_replied ? '#ECFDF5' : '#FEF2F2',
                        }}
                      >
                        {item.team_replied ? (
                          <>
                            <CheckCircle2 size={12} strokeWidth={2.2} />
                            Replied ({item.replies.length})
                          </>
                        ) : (
                          <>
                            <Clock size={12} strokeWidth={2.2} />
                            Awaiting Reply
                          </>
                        )}
                      </span>
                    </div>

                    {quote && (
                      <div
                        style={{
                          fontSize: 13,
                          color: INK.secondary,
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          lineHeight: 1.5,
                        }}
                      >
                        {quote}
                      </div>
                    )}

                    {latestReply && (
                      <div
                        style={{
                          fontSize: 12,
                          color: '#047857',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <strong>{latestReply.author_name}:</strong> {latestReply.text}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
