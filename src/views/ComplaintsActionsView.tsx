import React, { useEffect, useMemo, useState } from 'react';
import NumberFlow from '@number-flow/react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Search,
  Video,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api';
import { cleanSlackQuote } from '../components/ComplaintCard';
import { AlertHumanBadge, AvatarBadge, CategoryPill, RiskBadge, TargetProgressBar } from '../components/StatusPill';
import { TriageModal, type TriageAction } from '../components/TriageModal';
import { CATEGORY_META, getAlertRule } from '../config/alertRules';
import { BRAND, INK, SURFACE } from '../config/theme';
import type { AlertRow, ClientListItem, ComplaintsFeedResponse } from '../types';
import { fmtKpiValue, fmtShortDate, fmtThb } from '../utils/format';

export type ActionsSubTab = 'complaints' | 'alerts' | 'notes';

interface ComplaintsActionsViewProps {
  initialSubTab: ActionsSubTab;
  initialAwaitingOnly?: boolean;
  clients: ClientListItem[] | null;
  alerts: AlertRow[] | null;
  alertStatusTab: 'active' | 'open' | 'snoozed' | 'resolved';
  onAlertStatusTabChange: (s: 'active' | 'open' | 'snoozed' | 'resolved') => void;
  alertCategoryFilter: string;
  onAlertCategoryFilterChange: (cat: string) => void;
  actor: string;
  onOpenClient: (client: string) => void;
  onRefresh: () => void;
}

export const ComplaintsActionsView: React.FC<ComplaintsActionsViewProps> = ({
  initialSubTab,
  initialAwaitingOnly = false,
  clients,
  alerts,
  alertStatusTab,
  onAlertStatusTabChange,
  alertCategoryFilter,
  onAlertCategoryFilterChange,
  actor,
  onOpenClient,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<ActionsSubTab>(initialSubTab);
  const [days, setDays] = useState<number>(30);
  const [replyFilter, setReplyFilter] = useState<'all' | 'awaiting' | 'replied'>(
    initialAwaitingOnly ? 'awaiting' : 'all',
  );
  const [sourceFilter, setSourceFilter] = useState<'all' | 'line' | 'meeting'>('all');
  const [query, setQuery] = useState('');

  const [feed, setFeed] = useState<ComplaintsFeedResponse | null>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // Alerts state
  const [sevFilter, setSevFilter] = useState<'all' | 'red' | 'yellow'>('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [modal, setModal] = useState<{ alert: AlertRow; action: TriageAction } | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialAwaitingOnly) setReplyFilter('awaiting');
  }, [initialAwaitingOnly]);

  useEffect(() => {
    let alive = true;
    setFeedLoading(true);
    setFeedError(null);
    api
      .getComplaints(days)
      .then((res) => {
        if (alive) setFeed(res);
      })
      .catch((e) => {
        if (alive) setFeedError(String(e.message || e));
      })
      .finally(() => {
        if (alive) setFeedLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [days]);

  const clientByName = useMemo(() => {
    const m = new Map<string, ClientListItem>();
    for (const c of clients ?? []) m.set(c.client.toLowerCase(), c);
    return m;
  }, [clients]);

  const filteredComplaints = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (feed?.items ?? []).filter((c) => {
      if (replyFilter === 'awaiting' && c.team_replied) return false;
      if (replyFilter === 'replied' && !c.team_replied) return false;
      if (sourceFilter !== 'all' && c.source_type !== sourceFilter) return false;
      if (
        q &&
        !(c.client || c.client_raw).toLowerCase().includes(q) &&
        !(c.reason || '').toLowerCase().includes(q) &&
        !(c.quote || '').toLowerCase().includes(q) &&
        !(c.pm || '').toLowerCase().includes(q) &&
        !c.replies.some((r) => r.text.toLowerCase().includes(q) || r.author_name.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (a.team_replied !== b.team_replied) return a.team_replied ? 1 : -1;
      if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1;
      return b.post_date.localeCompare(a.post_date);
    });
  }, [feed, replyFilter, sourceFilter, query]);

  const keyOf = (c: { post_ts: string; client_raw: string; source_type: string }) =>
    `${c.post_ts}-${c.client_raw}-${c.source_type}`;

  const activeComplaint = useMemo(() => {
    if (!filteredComplaints.length) return null;
    if (selectedKey) {
      const found = filteredComplaints.find((c) => keyOf(c) === selectedKey);
      if (found) return found;
    }
    return filteredComplaints[0];
  }, [filteredComplaints, selectedKey]);

  const activeClientHealth = activeComplaint
    ? clientByName.get((activeComplaint.client || activeComplaint.client_raw).toLowerCase()) ?? null
    : null;

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (feed?.kpi_comments ?? []).filter((n) => {
      if (!q) return true;
      return (
        n.client.toLowerCase().includes(q) ||
        (n.ad_op || '').toLowerCase().includes(q) ||
        (n.comment_this_week || '').toLowerCase().includes(q) ||
        (n.comment_last_week || '').toLowerCase().includes(q)
      );
    });
  }, [feed, query]);

  const owners = useMemo(() => {
    const s = new Set<string>();
    for (const a of alerts ?? []) s.add(a.owner || a.pm || 'Unassigned');
    return Array.from(s).sort();
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    return (alerts ?? []).filter((a) => {
      if (sevFilter !== 'all' && a.severity !== sevFilter) return false;
      if (alertCategoryFilter !== 'all' && a.category !== alertCategoryFilter) return false;
      if (ownerFilter !== 'all' && (a.owner || a.pm || 'Unassigned') !== ownerFilter) return false;
      return true;
    });
  }, [alerts, sevFilter, alertCategoryFilter, ownerFilter]);

  const confirmModal = async (note: string, snoozeDays: number) => {
    if (!modal) return;
    const { alert: a, action } = modal;
    if (action === 'ack') {
      await api.ackAlert(a.client, a.code, actor, note);
      toast.success(`Acknowledged alert for ${a.client}`);
    } else if (action === 'snooze') {
      await api.snoozeAlert(a.client, a.code, actor, snoozeDays, note);
      toast.success(`Snoozed ${a.client} alert for ${snoozeDays} days`);
    } else {
      await api.resolveAlert(a.client, a.code, actor, note);
      toast.success(`Marked ${a.client} alert resolved`);
    }
    setModal(null);
    onRefresh();
  };

  const handleReopen = async (a: AlertRow) => {
    setBusyKey(`${a.client}:${a.code}`);
    try {
      await api.reopenAlert(a.client, a.code);
      toast.success(`Reopened alert for ${a.client}`);
      onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Header */}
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
            Complaints &amp; Team Actions
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: INK.muted }}>
            ตรวจสอบประเด็นที่ลูกค้าแจ้งผ่าน LINE หรือประชุม ดูว่าทีมตอบกลับใน Slack แล้วหรือยัง และจัดการแจ้งเตือนที่เปิดอยู่
          </p>
        </div>

        {subTab === 'complaints' && (
          <div className="cc-inline-tabs">
            {[7, 14, 30, 90].map((d) => (
              <button key={d} type="button" data-active={days === d} onClick={() => setDays(d)}>
                {d} days
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Sub-navigation */}
      <div className="cc-subtabs">
        <button
          type="button"
          className="cc-subtab"
          data-active={subTab === 'complaints'}
          onClick={() => setSubTab('complaints')}
        >
          Client Complaints (Slack)
          {feed && <span className="cc-subtab-count">{feed.total_complaints}</span>}
        </button>
        <button
          type="button"
          className="cc-subtab"
          data-active={subTab === 'alerts'}
          onClick={() => setSubTab('alerts')}
        >
          System Alerts
          {alerts && <span className="cc-subtab-count">{alerts.length}</span>}
        </button>
        <button
          type="button"
          className="cc-subtab"
          data-active={subTab === 'notes'}
          onClick={() => setSubTab('notes')}
        >
          Weekly Ad Op Notes
          {feed && <span className="cc-subtab-count">{feed.kpi_comments.length}</span>}
        </button>
      </div>

      {/* TAB 1: MASTER-DETAIL COMPLAINTS INBOX */}
      {subTab === 'complaints' && (
        <div style={{ display: 'grid', gap: 18 }}>
          {/* 3 Clean Summary Tiles */}
          {feed && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              {[
                {
                  key: 'awaiting' as const,
                  label: 'Awaiting Team Reply',
                  val: feed.awaiting_reply_count,
                  sub: 'ยังไม่พบข้อความตอบกลับจากทีมในเธรด Slack',
                  color: feed.awaiting_reply_count > 0 ? '#C42B30' : INK.primary,
                },
                {
                  key: 'replied' as const,
                  label: 'Team Replied',
                  val: feed.replied_count,
                  sub: 'ทีมตอบกลับและบันทึกแนวทางแก้ไขแล้ว',
                  color: '#047857',
                },
                {
                  key: 'all' as const,
                  label: 'Total Logged',
                  val: feed.total_complaints,
                  sub: `${days} วันล่าสุด (วิกฤต ${feed.red_count} เคส)`,
                  color: INK.primary,
                },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setReplyFilter(t.key)}
                  className="cc-card-interactive"
                  style={{
                    border: replyFilter === t.key ? `1.5px solid ${BRAND.primary}` : '1.5px solid transparent',
                    padding: '16px 20px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'grid',
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 500, color: INK.muted }}>{t.label}</span>
                  <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', color: t.color }}>
                    <NumberFlow value={t.val} />
                  </span>
                  <span style={{ fontSize: 12, color: INK.subtle }}>{t.sub}</span>
                </button>
              ))}
            </div>
          )}

          {/* Filter Strip */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {(
                [
                  ['all', 'All'],
                  ['awaiting', 'Awaiting Reply'],
                  ['replied', 'Replied'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className="cc-chip"
                  data-active={replyFilter === k}
                  onClick={() => setReplyFilter(k)}
                >
                  {lbl}
                </button>
              ))}

              <div className="cc-seg">
                {(
                  [
                    ['all', 'All Channels'],
                    ['line', 'LINE'],
                    ['meeting', 'Meeting'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button key={k} type="button" data-active={sourceFilter === k} onClick={() => setSourceFilter(k)}>
                    {lbl}
                  </button>
                ))}
              </div>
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
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search client, Thai quote, or reply…"
                className="cc-input"
                style={{ width: 255, paddingLeft: 32 }}
              />
            </div>
          </div>

          {feedError && (
            <div style={{ padding: '14px 18px', borderRadius: 12, background: '#FEF2F2', color: '#C42B30', fontSize: 13.5 }}>
              Unable to load complaints feed: {feedError}
            </div>
          )}

          {feedLoading && !feed ? (
            <div className="grid-inbox">
              <div className="cc-skeleton" style={{ height: 420 }} />
              <div className="cc-skeleton" style={{ height: 420 }} />
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="cc-panel" style={{ padding: 40, textAlign: 'center', color: INK.muted }}>
              ไม่พบเคสร้องเรียนที่ตรงกับตัวกรองนี้
            </div>
          ) : (
            /* Split Inbox Layout */
            <div className="grid-inbox">
              {/* Left List */}
              <section className="cc-card" style={{ maxHeight: 680, overflowY: 'auto' }}>
                {filteredComplaints.map((item) => {
                  const k = keyOf(item);
                  const selected = activeComplaint ? keyOf(activeComplaint) === k : false;
                  const snippet = cleanSlackQuote(item.quote) || item.reason || '';
                  const isMeeting = item.source_type === 'meeting';

                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSelectedKey(k)}
                      className="cc-row-btn"
                      style={{
                        padding: '15px 18px',
                        background: selected ? '#EEF3FF' : 'transparent',
                        display: 'grid',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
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
                          <strong
                            style={{
                              fontSize: 14,
                              fontWeight: 600,
                              color: INK.primary,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.client || item.client_raw}
                          </strong>
                        </div>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 999,
                            flexShrink: 0,
                            color: item.team_replied ? '#047857' : '#C42B30',
                            background: item.team_replied ? '#ECFDF5' : '#FEF2F2',
                          }}
                        >
                          {item.team_replied ? `Replied (${item.replies.length})` : 'Awaiting'}
                        </span>
                      </div>

                      {snippet && (
                        <div
                          style={{
                            fontSize: 12.5,
                            color: INK.secondary,
                            overflow: 'hidden',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            lineHeight: 1.5,
                          }}
                        >
                          {snippet}
                        </div>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: INK.subtle }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {isMeeting ? <Video size={11.5} /> : <MessageSquare size={11.5} />}
                          {isMeeting ? 'Meeting' : 'LINE'}
                        </span>
                        <span>· {fmtShortDate(item.post_date)}</span>
                        {item.pm && <span>· PM {item.pm}</span>}
                      </div>
                    </button>
                  );
                })}
              </section>

              {/* Right Detail Pane */}
              {activeComplaint && (
                <section className="cc-panel" style={{ display: 'grid', gap: 20, position: 'sticky', top: 80 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
                          {activeComplaint.client || activeComplaint.client_raw}
                        </h2>
                        {activeComplaint.risk_level && <RiskBadge level={activeComplaint.risk_level} compact />}
                      </div>
                      <div style={{ fontSize: 12.5, color: INK.muted, marginTop: 4 }}>
                        {activeComplaint.source_type === 'meeting' ? 'Meeting feedback' : 'LINE group feedback'} ·{' '}
                        {activeComplaint.posted_at}
                        {activeComplaint.pm ? ` · PM ${activeComplaint.pm}` : ''}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {activeComplaint.permalink && (
                        <a
                          href={activeComplaint.permalink}
                          target="_blank"
                          rel="noreferrer"
                          className="cc-btn cc-btn-sm"
                          style={{ textDecoration: 'none' }}
                        >
                          Open Slack
                          <ExternalLink size={13} />
                        </a>
                      )}
                      {activeComplaint.client && (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm cc-btn-primary"
                          onClick={() => onOpenClient(activeComplaint.client!)}
                        >
                          Open Client
                          <ArrowRight size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Linked Client KPI Snapshot */}
                  {activeClientHealth && (
                    <div
                      style={{
                        padding: '14px 16px',
                        borderRadius: 12,
                        background: SURFACE.subtleBg,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                        gap: 14,
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 11.5, color: INK.muted }}>
                          {activeClientHealth.primary_kpi_metric || 'Main KPI (30D)'}
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: INK.primary }}>
                          {fmtKpiValue(
                            activeClientHealth.primary_perf_30d,
                            activeClientHealth.primary_metric_type,
                            activeClientHealth.primary_kpi_metric,
                          )}
                        </div>
                      </div>
                      <TargetProgressBar
                        pacingPct={activeClientHealth.primary_pacing_pct}
                        riskLevel={activeClientHealth.risk_level}
                        compact
                      />
                      <div>
                        <div style={{ fontSize: 11.5, color: INK.muted }}>30D Spend</div>
                        <div style={{ fontSize: 15, fontWeight: 600, color: INK.primary }}>
                          {fmtThb(activeClientHealth.spend_30d_thb, true)}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Complaint Reason + Verbatim Thai Quote */}
                  <div style={{ display: 'grid', gap: 10 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: INK.muted }}>
                      What the client raised
                    </div>
                    {activeComplaint.reason && (
                      <div style={{ fontSize: 14.5, color: INK.primary, lineHeight: 1.65 }}>
                        {activeComplaint.reason}
                      </div>
                    )}
                    {cleanSlackQuote(activeComplaint.quote) && (
                      <div
                        style={{
                          padding: '14px 16px',
                          borderRadius: 12,
                          background: SURFACE.subtleBg,
                          fontSize: 14,
                          color: INK.secondary,
                          lineHeight: 1.65,
                        }}
                      >
                        “{cleanSlackQuote(activeComplaint.quote)}”
                      </div>
                    )}
                    {activeComplaint.owners.length > 0 && (
                      <div style={{ fontSize: 12, color: INK.subtle }}>
                        Tagged owners: {activeComplaint.owners.join(', ')}
                      </div>
                    )}
                  </div>

                  {/* Team Action / Replies */}
                  <div
                    style={{
                      padding: '16px 18px',
                      borderRadius: 14,
                      background: activeComplaint.team_replied ? '#ECFDF5' : '#FEF2F2',
                      display: 'grid',
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 13,
                        fontWeight: 600,
                        color: activeComplaint.team_replied ? '#047857' : '#C42B30',
                      }}
                    >
                      {activeComplaint.team_replied ? (
                        <>
                          <CheckCircle2 size={15} />
                          Team Action &amp; Replies ({activeComplaint.replies.length})
                        </>
                      ) : (
                        <>
                          <Clock size={15} />
                          Awaiting Team Reply in Slack #team-updates
                        </>
                      )}
                    </div>

                    {activeComplaint.replies.length > 0 ? (
                      activeComplaint.replies.map((r) => (
                        <div key={r.reply_ts} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                          <AvatarBadge name={r.author_name} size={26} />
                          <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 3 }}>
                            <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                              <strong style={{ color: '#047857' }}>{r.author_name}</strong>
                              <span style={{ color: '#059669', opacity: 0.75 }}>{r.reply_at}</span>
                            </div>
                            <div style={{ fontSize: 13.5, color: INK.primary, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                              {r.text}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{ fontSize: 13, color: '#991B1B', lineHeight: 1.55 }}>
                        ยังไม่พบข้อความตอบกลับจากทีมสำหรับลูกค้ารายนี้ในเธรด Slack · กด Open Slack เพื่อติดตามกับ{' '}
                        {activeComplaint.pm || 'PM ผู้ดูแล'}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SYSTEM ALERTS TRIAGE */}
      {subTab === 'alerts' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div className="cc-inline-tabs">
              {(
                [
                  ['active', 'Active'],
                  ['open', 'Unacknowledged'],
                  ['snoozed', 'Snoozed'],
                  ['resolved', 'Resolved'],
                ] as const
              ).map(([st, lbl]) => (
                <button
                  key={st}
                  type="button"
                  data-active={alertStatusTab === st}
                  onClick={() => onAlertStatusTabChange(st)}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={sevFilter}
                onChange={(e) => setSevFilter(e.target.value as 'all' | 'red' | 'yellow')}
                className="cc-input"
              >
                <option value="all">All Severities</option>
                <option value="red">Critical Only</option>
                <option value="yellow">Watch Only</option>
              </select>

              <select
                value={alertCategoryFilter}
                onChange={(e) => onAlertCategoryFilterChange(e.target.value)}
                className="cc-input"
              >
                <option value="all">All Categories</option>
                {Object.entries(CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>

              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                className="cc-input"
              >
                <option value="all">All PMs ({owners.length})</option>
                {owners.map((o) => (
                  <option key={o} value={o}>
                    PM: {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!alerts ? (
            <div className="cc-skeleton" style={{ height: 320 }} />
          ) : filteredAlerts.length === 0 ? (
            <div className="cc-panel" style={{ padding: 40, textAlign: 'center', color: INK.muted }}>
              ไม่พบแจ้งเตือนที่ตรงกับเงื่อนไขนี้
            </div>
          ) : (
            <section className="cc-card">
              {filteredAlerts.map((a) => {
                const rule = getAlertRule(a.code);
                const isBusy = busyKey === `${a.client}:${a.code}`;
                return (
                  <div
                    key={`${a.client}-${a.code}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 18,
                      flexWrap: 'wrap',
                      padding: '16px 24px',
                      borderBottom: `1px solid ${SURFACE.divider}`,
                      opacity: a.status === 'acknowledged' ? 0.8 : 1,
                    }}
                  >
                    <div style={{ minWidth: 0, flex: '1 1 360px', display: 'grid', gap: 5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <AlertHumanBadge code={a.code} severity={a.severity} />
                        <button
                          type="button"
                          onClick={() => onOpenClient(a.client)}
                          style={{
                            border: 0,
                            background: 'none',
                            padding: 0,
                            fontSize: 15,
                            fontWeight: 700,
                            color: INK.primary,
                            cursor: 'pointer',
                          }}
                        >
                          {a.client}
                        </button>
                        <CategoryPill category={a.category} />
                        <span style={{ fontSize: 12, color: INK.subtle }}>
                          PM {a.owner || a.pm || 'Unassigned'} · Open {a.days_open}d
                        </span>
                      </div>

                      <div style={{ fontSize: 13.5, color: INK.secondary }}>
                        <strong style={{ color: INK.primary, fontWeight: 600 }}>{rule.title}:</strong>{' '}
                        {a.summary}
                      </div>

                      {a.ack_by && (
                        <div style={{ fontSize: 12.5, color: '#047857', fontWeight: 500 }}>
                          {a.status === 'snoozed'
                            ? `เลื่อนเตือนถึง ${fmtShortDate(a.snooze_until)} โดย ${a.ack_by}`
                            : a.status === 'resolved'
                              ? `ปิดเคสแล้วโดย ${a.ack_by}`
                              : `รับทราบแล้วโดย ${a.ack_by}`}
                          {a.ack_at ? ` · ${a.ack_at}` : ''}
                          {a.ack_note ? ` — “${a.ack_note}”` : ''}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {a.status === 'open' && (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm cc-btn-primary"
                          disabled={isBusy}
                          onClick={() => setModal({ alert: a, action: 'ack' })}
                        >
                          Acknowledge
                        </button>
                      )}
                      {a.status === 'acknowledged' && (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          disabled={isBusy}
                          onClick={() => setModal({ alert: a, action: 'ack' })}
                        >
                          Edit Note
                        </button>
                      )}
                      {(a.status === 'open' || a.status === 'acknowledged') && (
                        <>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            disabled={isBusy}
                            onClick={() => setModal({ alert: a, action: 'snooze' })}
                          >
                            Snooze
                          </button>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            disabled={isBusy}
                            onClick={() => setModal({ alert: a, action: 'resolve' })}
                          >
                            Resolve
                          </button>
                        </>
                      )}
                      {(a.status === 'snoozed' || a.status === 'resolved') && (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          disabled={isBusy}
                          onClick={() => handleReopen(a)}
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}

      {/* TAB 3: WEEKLY AD OP NOTES */}
      {subTab === 'notes' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, color: INK.muted }}>
              บันทึกหมายเหตุรายสัปดาห์จาก Ad Op ทั้งหมด {filteredNotes.length} รายการ
            </span>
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
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter client, Ad Op, or note…"
                className="cc-input"
                style={{ width: 250, paddingLeft: 32 }}
              />
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <div className="cc-panel" style={{ padding: 40, textAlign: 'center', color: INK.muted }}>
              ไม่พบหมายเหตุรายสัปดาห์ที่ตรงกับคำค้นหานี้
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {filteredNotes.map((n, idx) => (
                <article key={`${n.client}-${idx}`} className="cc-panel" style={{ display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => onOpenClient(n.client)}
                        style={{
                          border: 0,
                          background: 'none',
                          padding: 0,
                          fontSize: 15.5,
                          fontWeight: 700,
                          color: INK.primary,
                          cursor: 'pointer',
                        }}
                      >
                        {n.client}
                      </button>
                      <span style={{ fontSize: 12.5, color: INK.muted }}>
                        {n.kpi_metric || 'KPI'}
                        {n.platform ? ` · ${n.platform}` : ''}
                      </span>
                    </div>
                    <span style={{ fontSize: 12.5, color: INK.subtle }}>Ad Op: {n.ad_op || '—'}</span>
                  </div>

                  <div className="grid-2" style={{ gap: 12 }}>
                    {n.comment_this_week && (
                      <div
                        style={{
                          padding: '12px 15px',
                          borderRadius: 12,
                          background: BRAND.primarySoft,
                          fontSize: 13.5,
                          lineHeight: 1.6,
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: BRAND.primary, marginBottom: 4 }}>
                          This Week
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
                          lineHeight: 1.6,
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        <div style={{ fontSize: 11.5, fontWeight: 600, color: INK.muted, marginBottom: 4 }}>
                          Last Week
                        </div>
                        {n.comment_last_week}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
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
