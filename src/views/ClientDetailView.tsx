import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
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
  CategoryPill,
  RiskPill,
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

type DetailTab = 'overview' | 'audiences' | 'creatives' | 'messages' | 'cases';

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
    lead_crm,
    alerts,
    complaints,
    kpi_comments,
  } = detail;

  const [ctab, setCtab] = useState<DetailTab>('overview');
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
      toast.success('เปิดเคสใหม่อีกครั้งแล้ว');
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
      toast.success('บันทึกรับทราบเคสแล้ว');
    } else if (action === 'snooze') {
      await api.snoozeAlert(health.client, a.code, actor, snoozeDays, note);
      toast.success(`พักการแจ้งเตือน ${snoozeDays} วันแล้ว`);
    } else {
      await api.resolveAlert(health.client, a.code, actor, note);
      toast.success('ปิดเคสเรียบร้อยแล้ว');
    }
    setModal(null);
    onRefresh();
  };

  const openAlerts = alerts.filter((a) => a.status === 'open' || a.status === 'acknowledged');
  const totalCaseItems = openAlerts.length + complaints.length + kpi_comments.length;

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
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Clean Back Link & Client Header */}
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
            marginBottom: 12,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <ArrowLeft size={14} strokeWidth={2} />
          กลับหน้ารายชื่อลูกค้า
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
                  ลูกค้าใหม่ ≤90 วัน (เดือนที่ {health.months_billed ?? 1})
                </span>
              )}
            </div>
            <div style={{ color: INK.muted, marginTop: 6, fontSize: 13.5 }}>
              {health.industry || 'ทั่วไป'}
              {health.sub_industry ? ` · ${health.sub_industry}` : ''} · PM {health.pm || 'ยังไม่ระบุ'} · Ad Op{' '}
              {[health.ad_op_1, health.ad_op_2].filter(Boolean).join(', ') || '—'}
              {roster?.effort ? ` · Tier ${roster.effort}` : ''}
            </div>
          </div>
          <RiskPill level={health.risk_level} />
        </div>
      </div>

      {/* 5 Clean Subtabs */}
      <div className="cc-subtabs" style={{ marginBottom: -4 }}>
        <button type="button" className="cc-subtab" data-active={ctab === 'overview'} onClick={() => setCtab('overview')}>
          ภาพรวม & KPI
        </button>
        <button type="button" className="cc-subtab" data-active={ctab === 'audiences'} onClick={() => setCtab('audiences')}>
          กลุ่มเป้าหมาย & จังหวัด
        </button>
        <button type="button" className="cc-subtab" data-active={ctab === 'creatives'} onClick={() => setCtab('creatives')}>
          ชิ้นงานแอด (Creatives)
        </button>
        <button type="button" className="cc-subtab" data-active={ctab === 'messages'} onClick={() => setCtab('messages')}>
          แชท & LeadCRM
        </button>
        <button type="button" className="cc-subtab" data-active={ctab === 'cases'} onClick={() => setCtab('cases')}>
          เคส & คอมเมนต์
          {totalCaseItems > 0 && <span className="cc-subtab-count">{totalCaseItems}</span>}
        </button>
      </div>

      {ctab === 'audiences' && <AudiencesProvincesPanel clientName={health.client} />}
      {ctab === 'creatives' && <CreativesPanel clientName={health.client} />}
      {ctab === 'messages' && <MessagesPanel clientName={health.client} />}

      {/* SUBTAB 5: DEDICATED CASES, SLACK COMPLAINTS & WEEKLY KPI NOTES */}
      {ctab === 'cases' && (
        <div style={{ display: 'grid', gap: 22 }}>
          {/* Active Alerts */}
          <section className="cc-card">
            <header
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '20px 26px 14px',
                borderBottom: `1px solid ${SURFACE.divider}`,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>
                  รายการแจ้งเตือนที่เปิดอยู่ ({openAlerts.length})
                </h2>
                <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                  กดรับทราบ พักชั่วคราว หรือปิดเคสเพื่อบันทึกแผนการแก้ไขของทีม
                </div>
              </div>
            </header>

            {openAlerts.length === 0 ? (
              <div
                style={{
                  padding: '28px 26px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  color: '#1D7A4E',
                  fontSize: 13.5,
                  fontWeight: 500,
                }}
              >
                <CheckCircle2 size={18} strokeWidth={2} />
                ไม่มีรายการแจ้งเตือนค้างอยู่สำหรับลูกค้ารายนี้
              </div>
            ) : (
              openAlerts.map((a) => {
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
                      padding: '16px 26px',
                      borderBottom: `1px solid ${SURFACE.divider}`,
                      opacity: a.status === 'acknowledged' ? 0.78 : 1,
                    }}
                  >
                    <div style={{ minWidth: 0, flex: '1 1 320px', display: 'grid', gap: 5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <AlertHumanBadge code={a.code} severity={a.severity} />
                        <CategoryPill category={a.category} />
                        <span style={{ fontSize: 12, color: INK.subtle }}>
                          เปิดมาแล้ว {a.days_open} วัน (ตั้งแต่ {fmtShortDate(a.first_seen_at)})
                        </span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: INK.primary }}>{rule.titleTh}</div>
                      <div style={{ fontSize: 13, color: INK.secondary }}>{a.summary}</div>
                      {a.ack_by && (
                        <div style={{ fontSize: 12.5, color: '#1D7A4E', fontWeight: 500 }}>
                          รับทราบโดย {a.ack_by}
                          {a.ack_at ? ` · ${a.ack_at}` : ''}
                          {a.ack_note ? ` — “${a.ack_note}”` : ''}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {a.status === 'open' ? (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm cc-btn-primary"
                          disabled={busyKey !== null}
                          onClick={() => setModal({ alert: a, action: 'ack' })}
                        >
                          รับทราบเคส
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            disabled={busyKey !== null}
                            onClick={() => setModal({ alert: a, action: 'ack' })}
                          >
                            แก้ไขโน้ต
                          </button>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            disabled={busyKey !== null}
                            onClick={() => handleReopen(a.code)}
                          >
                            เปิดใหม่
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        disabled={busyKey !== null}
                        onClick={() => setModal({ alert: a, action: 'snooze' })}
                      >
                        พักชั่วคราว
                      </button>
                      <button
                        type="button"
                        className="cc-btn cc-btn-sm"
                        disabled={busyKey !== null}
                        onClick={() => setModal({ alert: a, action: 'resolve' })}
                      >
                        ปิดเคส
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* Slack #team-updates Complaints & Replies */}
          <section style={{ display: 'grid', gap: 14 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>
                คอมเมนต์และคำตอบทีมจาก Slack #team-updates ({complaints.length})
              </h2>
              <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                สัญญาณเสียงลูกค้าจากห้อง LINE และ Meeting พร้อมการตอบกลับของทีมใน 30 วันล่าสุด
              </div>
            </div>
            {complaints.length === 0 ? (
              <div className="cc-card" style={{ padding: '24px 26px', color: INK.muted, fontSize: 13.5 }}>
                ไม่มีคอมเมนต์แจ้งเตือนจาก Slack #team-updates ในช่วง 30 วันที่ผ่านมา
              </div>
            ) : (
              complaints.map((c) => (
                <ComplaintCard key={`${c.post_ts}-${c.client_raw}-${c.source_type}`} item={c} />
              ))
            )}
          </section>

          {/* Weekly KPI Comments */}
          {kpi_comments.length > 0 && (
            <section className="cc-hero-card" style={{ display: 'grid', gap: 16 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>
                  โน้ตอัปเดต KPI รายสัปดาห์จากทีม ({kpi_comments.length})
                </h2>
                <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                  สรุปการปรับแคมเปญและหมายเหตุจาก Ad Op ประจำสัปดาห์
                </div>
              </div>
              {kpi_comments.map((n, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gap: 10,
                    paddingTop: idx > 0 ? 14 : 0,
                    borderTop: idx > 0 ? `1px solid ${SURFACE.divider}` : 0,
                  }}
                >
                  <div style={{ fontSize: 13, color: INK.muted }}>
                    <strong style={{ color: INK.primary }}>{n.kpi_metric || 'KPI'}</strong>
                    {n.platform ? ` (${n.platform})` : ''} · Ad Op: {n.ad_op || '—'}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                    {n.comment_this_week && (
                      <div
                        style={{
                          padding: '12px 15px',
                          borderRadius: 12,
                          background: BRAND.primarySoft,
                          fontSize: 13.5,
                          whiteSpace: 'pre-wrap',
                          lineHeight: 1.55,
                        }}
                      >
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: BRAND.primary, marginBottom: 4 }}>
                          สัปดาห์นี้ (This week)
                        </div>
                        {n.comment_this_week}
                      </div>
                    )}
                    {n.comment_last_week && (
                      <div
                        style={{
                          padding: '12px 15px',
                          borderRadius: 12,
                          background: SURFACE.subtleBg,
                          fontSize: 13.5,
                          color: INK.secondary,
                          whiteSpace: 'pre-wrap',
                          lineHeight: 1.55,
                        }}
                      >
                        <div style={{ fontSize: 11.5, fontWeight: 600, color: INK.muted, marginBottom: 4 }}>
                          สัปดาห์ก่อน (Last week)
                        </div>
                        {n.comment_last_week}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {/* SUBTAB 1: CLEAN EXECUTIVE OVERVIEW & KPIs */}
      {ctab === 'overview' && (
        <>
          {/* Compact 1-line Alert / Complaint Summary Bar (links cleanly to Cases subtab!) */}
          {(openAlerts.length > 0 || complaints.length > 0) && (
            <button
              type="button"
              onClick={() => setCtab('cases')}
              style={{
                border: 0,
                background: health.risk_level === 'red' ? '#FDF2F2' : '#FEF6EC',
                borderRadius: 14,
                padding: '14px 20px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                flexWrap: 'wrap',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <AlertCircle
                  size={18}
                  strokeWidth={2}
                  style={{ color: health.risk_level === 'red' ? '#C83A40' : '#B86214', flexShrink: 0 }}
                />
                <span style={{ fontSize: 13.5, fontWeight: 600, color: INK.primary }}>
                  {[
                    openAlerts.length > 0 ? `มี ${openAlerts.length} รายการแจ้งเตือน` : null,
                    complaints.length > 0 ? `${complaints.length} คอมเมนต์จาก Slack #team-updates` : null,
                  ]
                    .filter(Boolean)
                    .join(' และ ')}
                  {openAlerts[0] ? ` · ล่าสุด: ${getAlertRule(openAlerts[0].code).shortTh}` : ''}
                </span>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 13,
                  fontWeight: 600,
                  color: health.risk_level === 'red' ? '#C83A40' : '#B86214',
                }}
              >
                ดูเคสและคำตอบทีม
                <ArrowRight size={14} strokeWidth={2} />
              </span>
            </button>
          )}

          {/* Smooth Spline Hero KPI Chart */}
          <HeroKpiChart
            health={health}
            series={primary_kpi_series}
            seriesSource={primary_kpi_series_source}
          />

          {/* Pill-Capped Spend Bar Chart */}
          <SpendBarChart
            rows={daily_spend}
            onSelectPlatform={(pl) => {
              setDrawerPlatform(pl);
              setDrawerInitialCampaign(null);
            }}
          />

          {/* Campaign Breakdown Table */}
          <section className="cc-card">
            <div style={{ padding: '24px 26px 16px', display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em' }}>
                    สรุปผลระดับแคมเปญ (Campaign Breakdown)
                  </h3>
                  <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                    ย้อนหลัง 30 วัน · {campaigns_30d.length} แคมเปญ จาก {platforms.length} ช่องทาง · คลิกแถวเพื่อเจาะดู Ad Set และชิ้นงาน
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCbActiveOnly((v) => !v)}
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
                      background: cbActiveOnly ? BRAND.primary : '#D1D5DB',
                      padding: 2,
                      display: 'flex',
                      justifyContent: cbActiveOnly ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#FFFFFF' }} />
                  </span>
                  เฉพาะที่รันอยู่ (3 วัน)
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="cc-chip"
                    data-active={cbPlatform === 'all'}
                    onClick={() => {
                      setCbPlatform('all');
                      setCbLimit(8);
                    }}
                    style={{ padding: '5px 12px', fontSize: 12.5 }}
                  >
                    ทุกช่องทาง ({campaigns_30d.length})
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
                        style={{ padding: '5px 12px', fontSize: 12.5 }}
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
                    value={cbQuery}
                    onChange={(e) => setCbQuery(e.target.value)}
                    placeholder="ค้นหาชื่อแคมเปญ…"
                    className="cc-input"
                    style={{ width: 220, paddingLeft: 32 }}
                  />
                </div>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <div style={{ minWidth: 740 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(220px, 2fr) minmax(135px, 1.2fr) repeat(3, minmax(80px, 1fr)) 84px',
                    gap: 14,
                    padding: '10px 26px',
                    fontSize: 12,
                    fontWeight: 500,
                    color: INK.subtle,
                    borderTop: `1px solid ${SURFACE.divider}`,
                    borderBottom: `1px solid ${SURFACE.divider}`,
                  }}
                >
                  <span>แคมเปญ</span>
                  <span>งบ · สัดส่วน</span>
                  <span style={{ textAlign: 'right' }}>ผลลัพธ์</span>
                  <span style={{ textAlign: 'right' }}>ROAS / CPR</span>
                  <span style={{ textAlign: 'right' }}>CTR</span>
                  <span>สถานะ</span>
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
                        gridTemplateColumns: 'minmax(220px, 2fr) minmax(135px, 1.2fr) repeat(3, minmax(80px, 1fr)) 84px',
                        gap: 14,
                        padding: '13px 26px',
                        alignItems: 'center',
                        fontSize: 13.5,
                      }}
                    >
                      <span style={{ minWidth: 0 }}>
                        <span
                          style={{
                            display: 'block',
                            fontWeight: 650,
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
                          {pm.label} · ล่าสุด {fmtShortDate(c.last_day)}
                        </span>
                      </span>

                      <span style={{ display: 'grid', gap: 6 }}>
                        <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, whiteSpace: 'nowrap' }}>
                          <span style={{ fontWeight: 650 }}>{fmtThb(c.spend_thb)}</span>
                          <span style={{ fontSize: 12, color: INK.muted }}>{share.toFixed(0)}%</span>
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
                      <span style={{ textAlign: 'right', fontWeight: 650 }}>{eff}</span>
                      <span style={{ textAlign: 'right', color: INK.secondary }}>{ctr}</span>
                      <span>
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 600,
                            color: c.active_recent ? '#1D7A4E' : INK.muted,
                            background: c.active_recent ? '#EEF9F3' : SURFACE.trackBg,
                            padding: '3px 9px',
                            borderRadius: 999,
                          }}
                        >
                          {c.active_recent ? 'รันอยู่' : 'หยุดพัก'}
                        </span>
                      </span>
                    </button>
                  );
                })}

                {filteredCampaigns.length === 0 && (
                  <p style={{ margin: 0, padding: '22px 26px', color: INK.muted, fontSize: 13 }}>
                    ไม่พบแคมเปญในช่วง 30 วันที่ผ่านมา
                  </p>
                )}
              </div>
            </div>

            {filteredCampaigns.length > cbLimit && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 26px', fontSize: 13 }}>
                <span style={{ color: INK.muted }}>
                  แสดง {Math.min(cbLimit, filteredCampaigns.length)} จาก {filteredCampaigns.length} แคมเปญ
                </span>
                <button type="button" className="cc-btn cc-btn-sm" onClick={() => setCbLimit((n) => n + 15)}>
                  แสดงเพิ่มเติม
                </button>
              </div>
            )}
          </section>

          {/* All Tracked KPIs */}
          {kpis.length > 0 && (
            <section className="cc-card" style={{ overflowX: 'auto' }}>
              <div style={{ padding: '22px 26px 14px', borderBottom: `1px solid ${SURFACE.divider}` }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em' }}>
                  KPI ทั้งหมดที่ติดตาม ({kpis.length})
                </h3>
                <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 2 }}>
                  เปรียบเทียบผลงาน 30 วัน และ 14 วันล่าสุดเทียบกับเป้าหมายของแต่ละช่องทาง
                </div>
              </div>
              <div style={{ minWidth: 800 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '100px minmax(170px, 1.4fr) 105px 100px 100px 92px 95px 135px',
                    gap: 12,
                    padding: '10px 26px',
                    fontSize: 12,
                    fontWeight: 500,
                    color: INK.subtle,
                    borderBottom: `1px solid ${SURFACE.divider}`,
                  }}
                >
                  <span>ระดับ</span>
                  <span>KPI & ช่องทาง</span>
                  <span style={{ textAlign: 'right' }}>จริง 30 วัน</span>
                  <span style={{ textAlign: 'right' }}>จริง 14 วัน</span>
                  <span style={{ textAlign: 'right' }}>เป้าหมาย</span>
                  <span style={{ textAlign: 'right' }}>Pacing</span>
                  <span style={{ textAlign: 'right' }}>งบ 30 วัน</span>
                  <span>แหล่งข้อมูล</span>
                </div>
                {kpis.map((k) => (
                  <div
                    key={k.tracker_row}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '100px minmax(170px, 1.4fr) 105px 100px 100px 92px 95px 135px',
                      gap: 12,
                      padding: '13px 26px',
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
                      <span style={{ display: 'block', fontWeight: 650 }}>{k.kpi_metric || '—'}</span>
                      <span style={{ fontSize: 12, color: INK.muted }}>{k.platform || '—'}</span>
                    </span>
                    <span style={{ textAlign: 'right', fontWeight: 650 }}>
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
                              ? '#1D7A4E'
                              : k.pacing_30d_pct >= 85
                                ? '#B86214'
                                : '#C83A40',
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

          {/* Bottom 2-Column Signals: LINE Group & Monthly Track Record */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 20,
              alignItems: 'start',
            }}
          >
            <section className="cc-hero-card" style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>การสื่อสารในกลุ่ม LINE (30 วัน)</h3>
                <span style={{ fontSize: 12, color: INK.subtle }}>นับเฉพาะจำนวนข้อความ</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 12, color: INK.muted }}>ข้อความลูกค้า</div>
                  <div style={{ fontSize: 24, fontWeight: 700 }}>{fmtNum(lineTotals.client)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: INK.muted }}>ทีมตอบกลับ</div>
                  <div style={{ fontSize: 24, fontWeight: 700 }}>{fmtNum(lineTotals.staff)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: INK.muted }}>Sentiment สูงสุด</div>
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      color:
                        lineTotals.maxSent != null && lineTotals.maxSent >= 3
                          ? '#C83A40'
                          : lineTotals.maxSent != null && lineTotals.maxSent >= 2.5
                            ? '#B86214'
                            : '#1D7A4E',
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
                  paddingTop: 12,
                  display: 'grid',
                  gap: 4,
                }}
              >
                <div>
                  ลูกค้าทักล่าสุด: <strong style={{ color: INK.primary }}>{fmtShortDate(health.last_client_line_day)}</strong>
                </div>
                <div>
                  ทีมตอบล่าสุด: <strong style={{ color: INK.primary }}>{fmtShortDate(health.last_staff_line_day)}</strong>
                </div>
                <div>
                  14 วันล่าสุด:{' '}
                  <strong style={{ color: INK.primary }}>
                    ลูกค้า {health.client_msgs_14d} / ทีม {health.staff_msgs_14d} ข้อความ
                  </strong>
                </div>
              </div>
            </section>

            <section className="cc-hero-card" style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>ประวัติการทำ KPI รายเดือน</h3>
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
                        gap: 6,
                        padding: '5px 11px',
                        borderRadius: 999,
                        fontSize: 12.5,
                        fontWeight: 600,
                        background: m.kpi_met ? '#EEF9F3' : '#FDF2F2',
                        color: m.kpi_met ? '#1D7A4E' : '#C83A40',
                      }}
                    >
                      {fmtMonth(m.month)} · {m.kpi_met ? 'ถึงเป้า' : 'พลาดเป้า'}
                    </span>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: INK.muted }}>
                  ยังไม่มีประวัติการปิดรอบ KPI รายเดือน
                </p>
              )}

              {lead_crm.length > 0 && (
                <div style={{ borderTop: `1px solid ${SURFACE.divider}`, paddingTop: 12, display: 'grid', gap: 6 }}>
                  <div style={{ fontSize: 13, fontWeight: 650 }}>แชท LeadCRM (30 วัน / 7 วัน)</div>
                  {lead_crm.slice(0, 6).map((l) => (
                    <div
                      key={`${l.dimension}-${l.label}`}
                      style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}
                    >
                      <span style={{ color: INK.secondary }}>
                        <span style={{ color: INK.subtle }}>{l.dimension}:</span> {l.label}
                      </span>
                      <span style={{ fontWeight: 650 }}>
                        {fmtNum(l.conversations_30d)}{' '}
                        <span style={{ color: INK.subtle, fontWeight: 400 }}>/ {fmtNum(l.conversations_7d)}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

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
