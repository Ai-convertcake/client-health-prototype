import React from 'react';
import { CheckCircle2, Clock, ExternalLink, MessageSquare, Video } from 'lucide-react';
import { BRAND, INK, SURFACE } from '../config/theme';
import type { ComplaintItem } from '../types';
import { fmtShortDate } from '../utils/format';

function cleanSlackQuote(raw: string): string {
  return raw
    .replace(/:[a-z0-9_+-]+:/gi, '')
    .replace(/^["“”'\s]+|["“”'\s]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const ComplaintCard: React.FC<{
  item: ComplaintItem;
  onOpenClient?: (client: string) => void;
  compact?: boolean;
}> = ({ item, onOpenClient, compact }) => {
  const isRed = item.severity === 'red';
  const isMeeting = item.source_type === 'meeting';
  const cleanedQuote = item.quote ? cleanSlackQuote(item.quote) : '';

  return (
    <article
      className="cc-card"
      style={{
        padding: compact ? '18px 20px' : '22px 26px',
        display: 'grid',
        gap: 14,
      }}
    >
      {/* Top Row: Clean single-line metadata (zero rainbow badge overload!) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: isRed ? '#EB6367' : '#F2994A',
              flexShrink: 0,
            }}
          />
          {onOpenClient && item.client ? (
            <button
              type="button"
              onClick={() => onOpenClient(item.client!)}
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
              {item.client}
            </button>
          ) : (
            <strong style={{ fontSize: 15.5, fontWeight: 700, color: INK.primary }}>
              {item.client || item.client_raw}
            </strong>
          )}

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 12,
              color: INK.muted,
            }}
          >
            {isMeeting ? <Video size={13} strokeWidth={1.8} /> : <MessageSquare size={13} strokeWidth={1.8} />}
            {isMeeting ? 'Meeting' : 'LINE'}
          </span>

          <span style={{ fontSize: 12.5, color: INK.subtle }}>
            · {fmtShortDate(item.post_date)}
            {item.pm ? ` · PM ${item.pm}` : ''}
            {item.owners.length > 0 ? ` · ทีม: ${item.owners.join(', ')}` : ''}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 10px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              color: item.team_replied ? '#1D7A4E' : '#B86214',
              background: item.team_replied ? '#EEF9F3' : '#FEF6EC',
            }}
          >
            {item.team_replied ? (
              <>
                <CheckCircle2 size={13} strokeWidth={2} />
                ทีมตอบแล้ว ({item.replies.length})
              </>
            ) : (
              <>
                <Clock size={13} strokeWidth={2} />
                รอทีมตอบใน Slack
              </>
            )}
          </span>

          {item.permalink && (
            <a
              href={item.permalink}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 12.5,
                fontWeight: 500,
                color: BRAND.primary,
                whiteSpace: 'nowrap',
              }}
            >
              เปิด Slack
              <ExternalLink size={12.5} strokeWidth={2} />
            </a>
          )}
        </div>
      </div>

      {/* Problem Summary */}
      {item.reason && (
        <div style={{ fontSize: 14, color: INK.primary, lineHeight: 1.6 }}>
          {item.reason}
        </div>
      )}

      {/* Client Quote (clean tinted block, zero side-stripe border) */}
      {cleanedQuote && (
        <div
          style={{
            padding: '11px 15px',
            borderRadius: 10,
            background: SURFACE.subtleBg,
            fontSize: 13.5,
            color: INK.secondary,
            lineHeight: 1.55,
          }}
        >
          “{cleanedQuote}”
        </div>
      )}

      {/* Team Replies / Action Taken */}
      {item.replies.length > 0 && (
        <div
          style={{
            padding: '13px 16px',
            borderRadius: 12,
            background: '#F4FBF7',
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: '#1D7A4E' }}>
            การดำเนินการและคำตอบของทีม ({item.replies.length})
          </div>
          {item.replies.map((r) => (
            <div
              key={r.reply_ts}
              style={{
                display: 'grid',
                gap: 3,
                fontSize: 13.5,
                color: INK.primary,
                lineHeight: 1.55,
              }}
            >
              <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', fontSize: 12 }}>
                <strong style={{ color: '#1D7A4E', fontWeight: 650 }}>{r.author_name}</strong>
                <span style={{ color: INK.subtle }}>{r.reply_at}</span>
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{r.text}</div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
};
