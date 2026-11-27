import React, { useEffect, useMemo, useState } from 'react';
import NumberFlow from '@number-flow/react';
import { CheckCircle2, Search } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api';
import { ComplaintCard } from '../components/ComplaintCard';
import { AlertHumanBadge, CategoryPill } from '../components/StatusPill';
import { TriageModal, type TriageAction } from '../components/TriageModal';
import { CATEGORY_META, getAlertRule } from '../config/alertRules';
import { BRAND, INK, SURFACE } from '../config/theme';
import type { AlertRow, ComplaintsFeedResponse } from '../types';
import { fmtShortDate } from '../utils/format';

export type CasesSubTab = 'complaints' | 'alerts' | 'kpi_notes';

interface CasesViewProps {
  initialSubTab: CasesSubTab;
  alerts: AlertRow[] | null;
  alertStatusTab: 'active' | 'open' | 'snoozed' | 'resolved';
  onAlertStatusTabChange: (s: 'active' | 'open' | 'snoozed' | 'resolved') => void;
  alertCategoryFilter: string;
  onAlertCategoryFilterChange: (cat: string) => void;
  actor: string;
  onOpenClient: (client: string) => void;
  onRefresh: () => void;
}

export const CasesView: React.FC<CasesViewProps> = ({
  initialSubTab,
  alerts,
  alertStatusTab,
  onAlertStatusTabChange,
  alertCategoryFilter,
  onAlertCategoryFilterChange,
  actor,
  onOpenClient,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<CasesSubTab>(initialSubTab);

  // Complaints & KPI Notes state
  const [days, setDays] = useState<number>(30);
  const [replyFilter, setReplyFilter] = useState<'all' | 'awaiting' | 'replied'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'line' | 'meeting'>('all');
  const [compQuery, setCompQuery] = useState('');
  const [feed, setFeed] = useState<ComplaintsFeedResponse | null>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Alerts Triage state
  const [sevFilter, setSevFilter] = useState<'all' | 'red' | 'yellow'>('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [modal, setModal] = useState<{ alert: AlertRow; action: TriageAction } | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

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

  const filteredComplaints = useMemo(() => {
    const q = compQuery.trim().toLowerCase();
    return (feed?.items ?? []).filter((c) => {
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
  }, [feed, replyFilter, sourceFilter, compQuery]);

  const filteredNotes = useMemo(() => {
    const q = compQuery.trim().toLowerCase();
    return (feed?.kpi_comments ?? []).filter((n) => {
      if (!q) return true;
      return (
        n.client.toLowerCase().includes(q) ||
        (n.ad_op || '').toLowerCase().includes(q) ||
        (n.comment_this_week || '').toLowerCase().includes(q) ||
        (n.comment_last_week || '').toLowerCase().includes(q)
      );
    });
  }, [feed, compQuery]);

  const owners = useMemo(() => {
    const s = new Set<string>();
    for (const a of alerts ?? []) s.add(a.owner || a.pm || 'ยังไม่ระบุ');
    return Array.from(s).sort();
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    return (alerts ?? []).filter((a) => {
      if (sevFilter !== 'all' && a.severity !== sevFilter) return false;
      if (alertCategoryFilter !== 'all' && a.category !== alertCategoryFilter) return false;
      if (ownerFilter !== 'all' && (a.owner || a.pm || 'ยังไม่ระบุ') !== ownerFilter) return false;
      return true;
    });
  }, [alerts, sevFilter, alertCategoryFilter, ownerFilter]);

  const confirmModal = async (note: string, snoozeDays: number) => {
    if (!modal) return;
    const { alert: a, action } = modal;
    if (action === 'ack') {
      await api.ackAlert(a.client, a.code, actor, note);
      toast.success(`รับทราบเคสของ ${a.client} แล้ว`);
    } else if (action === 'snooze') {
      await api.snoozeAlert(a.client, a.code, actor, snoozeDays, note);
      toast.success(`พักแจ้งเตือน ${a.client} ไว้ ${snoozeDays} วัน`);
    } else {
      await api.resolveAlert(a.client, a.code, actor, note);
      toast.success(`ปิดเคสของ ${a.client} แล้ว`);
    }
    setModal(null);
    onRefresh();
  };

  const handleReopen = async (a: AlertRow) => {
    setBusyKey(`${a.client}:${a.code}`);
    try {
      await api.reopenAlert(a.client, a.code);
      toast.success(`เปิดเคสของ ${a.client} ใหม่แล้ว`);
      onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Clean Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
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
            เคสลูกค้าและคอมเมนต์
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13.5, color: INK.muted }}>
            รวมคอมเมนต์ลูกค้าจาก Slack #team-updates, คำตอบจากทีม และรายการแจ้งเตือนทั้งหมดไว้ในที่เดียว
          </p>
        </div>

        {subTab === 'complaints' && (
          <div className="cc-inline-tabs">
            {[7, 14, 30, 90].map((d) => (
              <button key={d} type="button" data-active={days === d} onClick={() => setDays(d)}>
                {d} วัน
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Unified Subtabs */}
      <div className="cc-subtabs" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className="cc-subtab"
          data-active={subTab === 'complaints'}
          onClick={() => setSubTab('complaints')}
        >
          คอมเมนต์จาก Slack (#team-updates)
          {feed && <span className="cc-subtab-count">{feed.total_complaints}</span>}
        </button>
        <button
          type="button"
          className="cc-subtab"
          data-active={subTab === 'alerts'}
          onClick={() => setSubTab('alerts')}
        >
          รายการแจ้งเตือน (Alerts)
          {alerts && <span className="cc-subtab-count">{alerts.length}</span>}
        </button>
        <button
          type="button"
          className="cc-subtab"
          data-active={subTab === 'kpi_notes'}
          onClick={() => setSubTab('kpi_notes')}
        >
          โน้ต KPI รายสัปดาห์
          {feed && <span className="cc-subtab-count">{feed.kpi_comments.length}</span>}
        </button>
      </div>

      {/* TAB 1: SLACK COMPLAINTS & TEAM ACTIONS */}
      {subTab === 'complaints' && (
        <div style={{ display: 'grid', gap: 18 }}>
          {/* Quiet Summary Strip */}
          {feed && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              {[
                {
                  label: 'คอมเมนต์ทั้งหมด',
                  val: feed.total_complaints,
                  sub: `ในช่วง ${days} วันล่าสุด`,
                  color: INK.primary,
                  onClick: () => setReplyFilter('all'),
                },
                {
                  label: 'รอทีมตอบใน Slack',
                  val: feed.awaiting_reply_count,
                  sub: 'ยังไม่มีคำตอบในเธรด',
                  color: '#C83A40',
                  onClick: () => setReplyFilter('awaiting'),
                },
                {
                  label: 'ทีมตอบกลับแล้ว',
                  val: feed.replied_count,
                  sub: 'มีการอัปเดตแผนแก้ไขแล้ว',
                  color: '#1D7A4E',
                  onClick: () => setReplyFilter('replied'),
                },
              ].map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onClick={tile.onClick}
                  className="cc-card cc-card-hover"
                  style={{
                    border: 0,
                    padding: '18px 22px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'grid',
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 12.5, color: INK.muted }}>{tile.label}</span>
                  <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.03em', color: tile.color }}>
                    <NumberFlow value={tile.val} />
                  </span>
                  <span style={{ fontSize: 12, color: INK.subtle }}>{tile.sub}</span>
                </button>
              ))}
            </div>
          )}

          {/* Filters */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', 'ทั้งหมด'],
                  ['awaiting', 'รอทีมตอบ'],
                  ['replied', 'ทีมตอบแล้ว'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className="cc-chip"
                  data-active={replyFilter === k}
                  onClick={() => setReplyFilter(k)}
                  style={{ padding: '6px 13px', fontSize: 12.5 }}
                >
                  {lbl}
                </button>
              ))}

              <div className="cc-seg">
                {(
                  [
                    ['all', 'ทุกช่องทาง'],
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
                value={compQuery}
                onChange={(e) => setCompQuery(e.target.value)}
                placeholder="ค้นหาชื่อลูกค้า, คำพูด หรือคำตอบทีม…"
                className="cc-input"
                style={{ width: 260, paddingLeft: 32 }}
              />
            </div>
          </div>

          {feedError && (
            <div style={{ padding: '14px 18px', borderRadius: 12, background: '#FDF2F2', color: '#C83A40', fontSize: 13.5 }}>
              ไม่สามารถโหลดคอมเมนต์ได้: {feedError}
            </div>
          )}

          {feedLoading && !feed ? (
            <div style={{ display: 'grid', gap: 12 }}>
              <div className="cc-skeleton" style={{ height: 150 }} />
              <div className="cc-skeleton" style={{ height: 150 }} />
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="cc-card" style={{ padding: '32px 26px', textAlign: 'center', color: INK.muted }}>
              ไม่พบคอมเมนต์ที่ตรงกับเงื่อนไขที่เลือก
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {filteredComplaints.map((item) => (
                <ComplaintCard
                  key={`${item.post_ts}-${item.client_raw}-${item.source_type}`}
                  item={item}
                  onOpenClient={onOpenClient}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALERTS TRIAGE QUEUE */}
      {subTab === 'alerts' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div className="cc-inline-tabs">
              {(
                [
                  ['active', 'กำลังเปิดอยู่'],
                  ['open', 'ยังไม่รับทราบ'],
                  ['snoozed', 'พักชั่วคราว'],
                  ['resolved', 'ปิดเคสแล้ว'],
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

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={sevFilter}
                onChange={(e) => setSevFilter(e.target.value as 'all' | 'red' | 'yellow')}
                className="cc-input"
              >
                <option value="all">ทุกระดับความเร่งด่วน</option>
                <option value="red">เร่งด่วน (Red)</option>
                <option value="yellow">เฝ้าระวัง (Yellow)</option>
              </select>

              <select
                value={alertCategoryFilter}
                onChange={(e) => onAlertCategoryFilterChange(e.target.value)}
                className="cc-input"
              >
                <option value="all">ทุกหมวดหมู่</option>
                {Object.entries(CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.labelTh}
                  </option>
                ))}
              </select>

              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                className="cc-input"
              >
                <option value="all">ผู้ดูแลทั้งหมด ({owners.length})</option>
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
                      padding: '16px 26px',
                      borderBottom: `1px solid ${SURFACE.divider}`,
                      opacity: a.status === 'acknowledged' ? 0.78 : 1,
                    }}
                  >
                    <div style={{ minWidth: 0, flex: '1 1 360px', display: 'grid', gap: 5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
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
                          PM {a.owner || a.pm || '—'} · เปิดมาแล้ว {a.days_open} วัน
                        </span>
                      </div>

                      <div style={{ fontSize: 13.5, color: INK.secondary }}>
                        <strong style={{ color: INK.primary, fontWeight: 600 }}>{rule.titleTh}</strong> — {a.summary}
                      </div>

                      {a.ack_by && (
                        <div style={{ fontSize: 12, color: '#1D7A4E', fontWeight: 500 }}>
                          รับทราบโดย {a.ack_by}
                          {a.ack_at ? ` · ${a.ack_at}` : ''}
                          {a.ack_note ? ` — “${a.ack_note}”` : ''}
                        </div>
                      )}
                      {a.snooze_until && a.status === 'snoozed' && (
                        <div style={{ fontSize: 12, color: '#B86214' }}>
                          พักการแจ้งเตือนถึง {fmtShortDate(a.snooze_until)}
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
                          รับทราบ
                        </button>
                      )}
                      {a.status === 'acknowledged' && (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          disabled={isBusy}
                          onClick={() => setModal({ alert: a, action: 'ack' })}
                        >
                          แก้ไขโน้ต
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
                            พักชั่วคราว
                          </button>
                          <button
                            type="button"
                            className="cc-btn cc-btn-sm"
                            disabled={isBusy}
                            onClick={() => setModal({ alert: a, action: 'resolve' })}
                          >
                            ปิดเคส
                          </button>
                        </>
                      )}
                      {a.status !== 'open' && (
                        <button
                          type="button"
                          className="cc-btn cc-btn-sm"
                          disabled={isBusy}
                          onClick={() => handleReopen(a)}
                        >
                          เปิดใหม่
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredAlerts.length === 0 && (
                <div
                  style={{
                    padding: '36px 26px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    color: INK.muted,
                  }}
                >
                  <CheckCircle2 size={17} style={{ color: '#22A565' }} />
                  ไม่มีรายการแจ้งเตือนในหมวดหมู่นี้
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 3: WEEKLY KPI TEAM NOTES */}
      {subTab === 'kpi_notes' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ position: 'relative', maxWidth: 300 }}>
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
              value={compQuery}
              onChange={(e) => setCompQuery(e.target.value)}
              placeholder="ค้นหาชื่อลูกค้า, Ad Op, หรือโน้ต…"
              className="cc-input"
              style={{ width: '100%', paddingLeft: 32 }}
            />
          </div>

          {filteredNotes.length === 0 ? (
            <div className="cc-card" style={{ padding: '32px 26px', textAlign: 'center', color: INK.muted }}>
              ไม่พบโน้ต KPI รายสัปดาห์ที่ตรงกับคำค้นหา
            </div>
          ) : (
            filteredNotes.map((n, idx) => (
              <article key={`${n.client}-${idx}`} className="cc-card" style={{ padding: '20px 24px', display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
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
                      {n.platform ? ` (${n.platform})` : ''}
                    </span>
                  </div>
                  <span style={{ fontSize: 12.5, color: INK.subtle }}>Ad Op: {n.ad_op || '—'}</span>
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
              </article>
            ))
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
