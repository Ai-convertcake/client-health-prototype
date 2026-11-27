import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { ComplaintItem, ComplaintsFeedResponse } from '../types';
import { fmtShortDate } from '../utils/format';

interface ComplaintsViewProps {
  onOpenClient: (client: string) => void;
}

export const ComplaintCard: React.FC<{
  item: ComplaintItem;
  onOpenClient?: (client: string) => void;
  compact?: boolean;
}> = ({ item, onOpenClient, compact }) => {
  const isRed = item.severity === 'red';
  const isMeeting = item.source_type === 'meeting';
  const displayName = item.client || item.client_raw;

  return (
    <article
      className="cc-card"
      style={{
        padding: compact ? '14px 18px' : '18px 22px',
        display: 'grid',
        gap: 12,
        borderLeft: `3px solid ${isRed ? '#CC0000' : '#F29D12'}`,
      }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {onOpenClient && item.client ? (
            <button
              type="button"
              onClick={() => onOpenClient(item.client!)}
              style={{
                border: 0,
                background: 'none',
                padding: 0,
                fontWeight: 650,
                fontSize: 15.5,
                color: INK.primary,
                cursor: 'pointer',
              }}
            >
              {displayName}
            </button>
          ) : (
            <strong style={{ fontSize: 15.5, fontWeight: 650 }}>{displayName}</strong>
          )}

          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 999,
              background: isMeeting ? BRAND.primarySoft : '#E6F1EA',
              color: isMeeting ? BRAND.primary : '#286343',
            }}
          >
            {isMeeting ? 'Meeting Alert' : 'LINE Alert'}
          </span>

          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 999,
              background: isRed ? STATUS_STYLE.red.bg : STATUS_STYLE.yellow.bg,
              color: isRed ? STATUS_STYLE.red.fg : STATUS_STYLE.yellow.fg,
            }}
          >
            {isRed ? 'Red' : 'Yellow'}
          </span>

          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: 999,
              background: item.team_replied ? '#E6F1EA' : '#FFF3DC',
              color: item.team_replied ? '#286343' : '#A15C00',
            }}
          >
            {item.team_replied ? `Team replied (${item.replies.length})` : 'Awaiting team reply'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: INK.muted }}>
          <span>{fmtShortDate(item.post_date)}</span>
          {item.owners.length > 0 && <span>PIC: {item.owners.join(', ')}</span>}
          <a
            href={item.permalink}
            target="_blank"
            rel="noreferrer"
            style={{ fontWeight: 500, whiteSpace: 'nowrap' }}
          >
            Slack ↗
          </a>
        </div>
      </div>

      {/* Problem Reason */}
      {item.reason && (
        <div style={{ fontSize: 13.5, color: INK.primary, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
          <span style={{ fontSize: 11.5, fontWeight: 600, color: INK.muted, textTransform: 'uppercase', letterSpacing: '0.3px', display: 'block', marginBottom: 2 }}>
            Problem summary
          </span>
          {item.reason}
        </div>
      )}

      {/* Client Quote */}
      {item.quote && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 9,
            background: SURFACE.pageBg,
            border: `1px solid ${SURFACE.divider}`,
            borderLeft: `3px solid ${SURFACE.hoverBorder}`,
            fontSize: 13,
            color: INK.secondary,
            lineHeight: 1.55,
            whiteSpace: 'pre-wrap',
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 600, color: INK.muted, display: 'block', marginBottom: 3 }}>
            Client message / quote
          </span>
          {item.quote}
        </div>
      )}

      {/* Team Replies / Actions Taken */}
      {item.replies.length > 0 ? (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 9,
            background: '#f5f8ff',
            border: '1px solid #dfe5fc',
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 650, color: BRAND.primary }}>
            Team response & action taken (#team-updates thread)
          </div>
          {item.replies.map((rep) => (
            <div
              key={rep.reply_ts}
              style={{
                display: 'grid',
                gap: 3,
                paddingTop: 6,
                borderTop: '1px solid #e6ecfd',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12 }}>
                <strong style={{ color: INK.primary }}>{rep.author_name}</strong>
                <span style={{ color: INK.muted }}>{rep.reply_at}</span>
              </div>
              <div style={{ fontSize: 13, color: INK.primary, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                {rep.text}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 12, color: INK.muted, fontStyle: 'italic' }}>
          No matched team reply posted in the #team-updates thread yet.
        </div>
      )}
    </article>
  );
};

export const ComplaintsView: React.FC<ComplaintsViewProps> = ({ onOpenClient }) => {
  const [days, setDays] = useState(30);
  const [subtab, setSubtab] = useState<'slack' | 'kpi_notes'>('slack');
  const [replyFilter, setReplyFilter] = useState<'all' | 'awaiting' | 'replied'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'line' | 'meeting'>('all');
  const [sevFilter, setSevFilter] = useState<'all' | 'red' | 'yellow'>('all');
  const [q, setQ] = useState('');

  const [data, setData] = useState<ComplaintsFeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api
      .getComplaints(days)
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((e) => {
        if (alive) setError(String(e.message || e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [days]);

  const filteredItems = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.items ?? []).filter((it) => {
      if (replyFilter === 'awaiting' && it.team_replied) return false;
      if (replyFilter === 'replied' && !it.team_replied) return false;
      if (sourceFilter !== 'all' && it.source_type !== sourceFilter) return false;
      if (sevFilter !== 'all' && it.severity !== sevFilter) return false;
      if (term) {
        const hay = [
          it.client || '',
          it.client_raw,
          it.reason || '',
          it.quote || '',
          it.owners.join(' '),
          it.replies.map((r) => `${r.author_name} ${r.text}`).join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [data, replyFilter, sourceFilter, sevFilter, q]);

  const filteredNotes = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.kpi_comments ?? []).filter((n) => {
      if (!term) return true;
      const hay = `${n.client} ${n.ad_op || ''} ${n.kpi_metric || ''} ${n.comment_this_week || ''} ${n.comment_last_week || ''}`.toLowerCase();
      return hay.includes(term);
    });
  }, [data, q]);

  if (loading && !data) {
    return (
      <div style={{ display: 'grid', gap: 14 }}>
        <div className="cc-skeleton" style={{ height: 90 }} />
        <div className="cc-skeleton" style={{ height: 220 }} />
        <div className="cc-skeleton" style={{ height: 220 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 16, borderRadius: 10, background: '#FDECEC', color: '#B00000' }}>
        Failed to load complaints feed: {error}
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Summary Tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
        <div className="cc-card" style={{ padding: '16px 18px', display: 'grid', gap: 3 }}>
          <span style={{ fontSize: 12, color: INK.muted }}>Sentiment Watch alerts ({days}D)</span>
          <strong style={{ fontSize: 28, fontWeight: 650 }}>{data?.total_complaints ?? 0}</strong>
          <span style={{ fontSize: 12, color: INK.muted }}>From Slack #team-updates</span>
        </div>
        <div className="cc-card" style={{ padding: '16px 18px', display: 'grid', gap: 3 }}>
          <span style={{ fontSize: 12, color: INK.muted }}>Team replied with action</span>
          <strong style={{ fontSize: 28, fontWeight: 650, color: '#286343' }}>{data?.replied_count ?? 0}</strong>
          <span style={{ fontSize: 12, color: INK.muted }}>Matched thread replies</span>
        </div>
        <div className="cc-card" style={{ padding: '16px 18px', display: 'grid', gap: 3 }}>
          <span style={{ fontSize: 12, color: INK.muted }}>Awaiting team reply</span>
          <strong style={{ fontSize: 28, fontWeight: 650, color: '#A15C00' }}>{data?.awaiting_reply_count ?? 0}</strong>
          <span style={{ fontSize: 12, color: INK.muted }}>No matched reply in thread</span>
        </div>
        <div className="cc-card" style={{ padding: '16px 18px', display: 'grid', gap: 3 }}>
          <span style={{ fontSize: 12, color: INK.muted }}>Weekly KPI team notes</span>
          <strong style={{ fontSize: 28, fontWeight: 650, color: BRAND.primary }}>{data?.kpi_comments.length ?? 0}</strong>
          <span style={{ fontSize: 12, color: INK.muted }}>Ad Op updates in KPI Tracker</span>
        </div>
      </div>

      {/* Subtabs */}
      <div className="cc-subtabs" style={{ marginBottom: 0 }}>
        <button type="button" className="cc-subtab" data-active={subtab === 'slack'} onClick={() => setSubtab('slack')}>
          Slack #team-updates Complaints & Replies
          <span className="cc-subtab-count">{data?.total_complaints ?? 0}</span>
        </button>
        <button type="button" className="cc-subtab" data-active={subtab === 'kpi_notes'} onClick={() => setSubtab('kpi_notes')}>
          Weekly KPI Team Comments
          <span className="cc-subtab-count">{data?.kpi_comments.length ?? 0}</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        {subtab === 'slack' ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(
              [
                ['all', 'All'],
                ['awaiting', 'Awaiting reply'],
                ['replied', 'Team replied'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className="cc-chip"
                data-active={replyFilter === k}
                onClick={() => setReplyFilter(k)}
                style={{ padding: '5px 12px', fontSize: 12.5 }}
              >
                {lbl}
              </button>
            ))}

            <div className="cc-seg">
              {(
                [
                  ['all', 'LINE + Meet'],
                  ['line', 'LINE'],
                  ['meeting', 'Meeting'],
                ] as const
              ).map(([k, lbl]) => (
                <button key={k} type="button" data-active={sourceFilter === k} onClick={() => setSourceFilter(k)}>
                  {lbl}
                </button>
              ))}
            </div>

            <div className="cc-seg">
              {(
                [
                  ['all', 'All sev'],
                  ['red', 'Red'],
                  ['yellow', 'Yellow'],
                ] as const
              ).map(([k, lbl]) => (
                <button key={k} type="button" data-active={sevFilter === k} onClick={() => setSevFilter(k)}>
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <span style={{ fontSize: 13, color: INK.muted }}>
            Ad Op weekly comments from <code className="cc-mono">kpi_person_latest</code> (Results / Issue / Solution)
          </span>
        )}

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search client, quote, reply, owner…"
            className="cc-input"
            style={{ width: 250 }}
          />
          {subtab === 'slack' && (
            <div className="cc-seg">
              {[7, 14, 30].map((d) => (
                <button key={d} type="button" data-active={days === d} onClick={() => setDays(d)}>
                  {d}D
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* FEED CONTENT */}
      {subtab === 'slack' ? (
        <div style={{ display: 'grid', gap: 14 }}>
          {filteredItems.map((it) => (
            <ComplaintCard
              key={`${it.post_ts}-${it.client_raw}-${it.source_type}`}
              item={it}
              onOpenClient={onOpenClient}
            />
          ))}
          {filteredItems.length === 0 && (
            <section className="cc-card" style={{ padding: 24, color: INK.muted }}>
              No Slack Sentiment Watch complaints match your current filter.
            </section>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {filteredNotes.map((n, idx) => (
            <article key={`${n.client}-${idx}`} className="cc-card" style={{ padding: '16px 20px', display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => onOpenClient(n.client)}
                    style={{ border: 0, background: 'none', padding: 0, fontWeight: 650, fontSize: 15, color: INK.primary, cursor: 'pointer' }}
                  >
                    {n.client}
                  </button>
                  {n.kpi_metric && (
                    <span style={{ fontSize: 12, color: INK.muted }}>
                      · {n.kpi_metric} {n.platform ? `(${n.platform})` : ''}
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 12, color: INK.muted }}>Ad Op: {n.ad_op || '—'}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
                {n.comment_this_week && (
                  <div style={{ padding: '10px 12px', borderRadius: 8, background: '#f5f8ff', border: '1px solid #dfe5fc', fontSize: 13, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 650, color: BRAND.primary, marginBottom: 4 }}>This week</div>
                    {n.comment_this_week}
                  </div>
                )}
                {n.comment_last_week && (
                  <div style={{ padding: '10px 12px', borderRadius: 8, background: SURFACE.pageBg, border: `1px solid ${SURFACE.divider}`, fontSize: 13, color: INK.secondary, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: INK.muted, marginBottom: 4 }}>Last week</div>
                    {n.comment_last_week}
                  </div>
                )}
              </div>
            </article>
          ))}
          {filteredNotes.length === 0 && (
            <section className="cc-card" style={{ padding: 24, color: INK.muted }}>
              No weekly KPI notes match your filter.
            </section>
          )}
        </div>
      )}
    </div>
  );
};
