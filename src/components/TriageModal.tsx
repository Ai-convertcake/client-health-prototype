import React, { useState } from 'react';
import { getAlertRule } from '../config/alertRules';
import { INK, SURFACE } from '../config/theme';
import type { AlertRow } from '../types';
import { AlertCodeBadge } from './StatusPill';

export type TriageAction = 'ack' | 'snooze' | 'resolve';

interface TriageModalProps {
  alert: AlertRow;
  action: TriageAction;
  actor: string;
  onCancel: () => void;
  onConfirm: (note: string, snoozeDays: number) => Promise<void>;
}

const ACTION_TITLE: Record<TriageAction, string> = {
  ack: 'Acknowledge alert',
  snooze: 'Snooze alert',
  resolve: 'Resolve alert',
};

const ACTION_PLACEHOLDER: Record<TriageAction, string> = {
  ack: 'e.g. Called PM — pausing 2 high-CPA ad sets & launching new creatives Fri',
  snooze: 'e.g. Client on seasonal holiday — re-check pacing next Monday',
  resolve: 'e.g. Tracking fixed & KPI back above target',
};

export const TriageModal: React.FC<TriageModalProps> = ({
  alert,
  action,
  actor,
  onCancel,
  onConfirm,
}) => {
  const [note, setNote] = useState(alert.ack_note || '');
  const [snoozeDays, setSnoozeDays] = useState(7);
  const [saving, setSaving] = useState(false);

  const rule = getAlertRule(alert.code);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm(note.trim(), snoozeDays);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(32, 37, 34, 0.32)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        style={{
          width: 'min(480px, 100%)',
          background: '#fff',
          border: `1px solid ${SURFACE.border}`,
          borderRadius: 14,
          boxShadow: '0 14px 36px rgba(32, 37, 34, 0.16)',
          padding: '20px 22px',
          display: 'grid',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ display: 'grid', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCodeBadge code={alert.code} severity={alert.severity} />
              <strong style={{ fontSize: 16, fontWeight: 650 }}>{ACTION_TITLE[action]}</strong>
            </div>
            <div style={{ fontSize: 13, color: INK.muted }}>
              <strong style={{ color: INK.primary }}>{alert.client}</strong> · {rule.title}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            style={{
              border: 0,
              background: 'none',
              fontSize: 20,
              lineHeight: 1,
              color: INK.muted,
              cursor: 'pointer',
              padding: 0,
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: 8,
            background: SURFACE.pageBg,
            border: `1px solid ${SURFACE.divider}`,
            fontSize: 12.5,
            color: INK.secondary,
          }}
        >
          {alert.summary}
        </div>

        {action === 'snooze' && (
          <div style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: INK.muted }}>Snooze duration</span>
            <div className="cc-seg" style={{ justifySelf: 'start' }}>
              {[3, 7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  data-active={snoozeDays === d}
                  onClick={() => setSnoozeDays(d)}
                >
                  {d} days
                </button>
              ))}
            </div>
          </div>
        )}

        <label style={{ display: 'grid', gap: 6, fontSize: 12, fontWeight: 500, color: INK.muted }}>
          Action note (optional · saved to Postgres as {actor})
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder={ACTION_PLACEHOLDER[action]}
            autoFocus
            style={{
              border: `1px solid ${SURFACE.border}`,
              borderRadius: 9,
              padding: '9px 11px',
              fontSize: 13.5,
              color: INK.primary,
              background: '#fff',
              resize: 'vertical',
              outline: 'none',
            }}
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 2 }}>
          <button type="button" className="cc-btn" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="cc-btn cc-btn-primary" disabled={saving}>
            {saving ? 'Saving…' : action === 'ack' ? 'Save acknowledgement' : action === 'snooze' ? `Snooze ${snoozeDays}d` : 'Mark resolved'}
          </button>
        </div>
      </form>
    </div>
  );
};
