import React from 'react';
import { CheckCircle2, Clock, ExternalLink, MessageSquare, Video } from 'lucide-react';
import { BRAND, INK, SURFACE } from '../config/theme';
import type { ComplaintItem } from '../types';
import { fmtShortDate } from '../utils/format';
import { AvatarBadge } from './StatusPill';

export function cleanSlackQuote(raw: string | null | undefined): string {
  if (!raw) return '';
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
  const cleanedQuote = cleanSlackQuote(item.quote);

  return (
    <article
      className="cc-card"
      style={{
        padding: compact ? '16px 18px' : '22px 24px',
        display: 'grid',
        gap: 12,
      }}
    >
      {/* Top Meta Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: isRed ? '#E5484D' : '#F59E0B',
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
                fontSize: compact ? 14 : 15.5,
                fontWeight: 700,
                color: INK.primary,
                cursor: 'pointer',
              }}
            >
              {item.client}
            </button>
          ) : (
            <strong style={{ fontSize: compact ? 14 : 15.5, fontWeight: 700, color: INK.primary }}>
              {item.client || item.client_raw}
            </strong>
          )}

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              color: INK.muted,
            }}
          >
            {isMeeting ? <Video size={13} strokeWidth={1.85} /> : <MessageSquare size={13} strokeWidth={1.85} />}
            {isMeeting ? 'Meeting' : 'LINE'}
          </span>

          <span style={{ fontSize: 12, color: INK.subtle }}>
            · {fmtShortDate(item.post_date)}
            {item.pm ? ` · PM ${item.pm}` : ''}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 10px',
              borderRadius: 999,
              fontSize: 11.5,
              fontWeight: 600,
              color: item.team_replied ? '#047857' : '#C42B30',
              background: item.team_replied ? '#ECFDF5' : '#FEF2F2',
            }}
          >
            {item.team_replied ? (
              <>
                <CheckCircle2 size={12.5} strokeWidth={2.2} />
                Replied ({item.replies.length})
              </>
            ) : (
              <>
                <Clock size={12.5} strokeWidth={2.2} />
                Awaiting Reply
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
                fontSize: 12,
                fontWeight: 600,
                color: BRAND.primary,
                whiteSpace: 'nowrap',
              }}
            >
              Slack
              <ExternalLink size={12} strokeWidth={2} />
            </a>
          )}
        </div>
      </div>

      {/* Problem Summary (authentic Thai/English content) */}
      {item.reason && (
        <div style={{ fontSize: 13.5, color: INK.primary, lineHeight: 1.6 }}>
          {item.reason}
        </div>
      )}

      {/* Client Quote */}
      {cleanedQuote && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: SURFACE.subtleBg,
            fontSize: 13,
            color: INK.secondary,
            lineHeight: 1.6,
          }}
        >
          “{cleanedQuote}”
        </div>
      )}

      {/* Team Replies / Action Taken */}
      {item.replies.length > 0 ? (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 12,
            background: '#ECFDF5',
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#047857' }}>
            Team Response ({item.replies.length})
          </div>
          {item.replies.map((r) => (
            <div key={r.reply_ts} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <AvatarBadge name={r.author_name} size={24} />
              <div style={{ minWidth: 0, flex: 1, display: 'grid', gap: 2 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', fontSize: 12 }}>
                  <strong style={{ color: '#047857', fontWeight: 600 }}>{r.author_name}</strong>
                  <span style={{ color: '#059669', opacity: 0.75 }}>{r.reply_at}</span>
                </div>
                <div style={{ fontSize: 13, color: INK.primary, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                  {r.text}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 12, color: INK.subtle }}>
          ยังไม่พบข้อความตอบกลับจากทีมในเธรด Slack
          {item.owners.length > 0 ? ` · ผู้รับผิดชอบที่ถูกแท็ก: ${item.owners.join(', ')}` : ''}
        </div>
      )}
    </article>
  );
};
