import React, { useMemo, useState } from 'react';
import { api } from '../api';
import { CATEGORY_META, getAlertRule } from '../config/alertRules';
import { BRAND, INK, STATUS_STYLE, SURFACE } from '../config/theme';
import type { AlertRow } from '../types';
import { fmtShortDate } from '../utils/format';
import { AlertCodeBadge, CategoryPill } from '../components/StatusPill';
import { TriageModal, type TriageAction } from '../components/TriageModal';

interface AlertsViewProps {
  alerts: AlertRow[];
  statusTab: 'active' | 'open' | 'snoozed' | 'resolved';
  onStatusTabChange: (s: 'active' | 'open' | 'snoozed' | 'resolved') => void;
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  actor: string;
  onOpenClient: (client: string) => void;
  onRefresh: () => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  alerts,
  statusTab,
  onStatusTabChange,
  categoryFilter,
  onCategoryFilterChange,
  actor,
  onOpenClient,
  onRefresh,
}) => {
  const [sevFilter, setSevFilter] = useState<'all' | 'red' | 'yellow'>('all');
  const [q, setQ] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [modal, setModal] = useState<{ alert: AlertRow; action: TriageAction } | null>(null);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return alerts.filter((a) => {
      if (sevFilter !== 'all' && a.severity !== sevFilter) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (
        term &&
        !a.client.toLowerCase().includes(term) &&
        !a.summary.toLowerCase().includes(term) &&
        !a.code.toLowerCase().includes(term) &&
        !(a.owner || a.pm || '').toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [alerts, sevFilter, categoryFilter, q]);

  const actReopen = async (a: AlertRow) => {
    setBusyKey(`${a.client}:${a.code}`);
    try {
      await api.reopenAlert(a.client, a.code);
      onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const confirmModal = async (note: string, snoozeDays: number) => {
    if (!modal) return;
    const { alert: a, action } = modal;
    if (action === 'ack') await api.ackAlert(a.client, a.code, actor, note);
    else if (action === 'snooze') await api.snoozeAlert(a.client, a.code, actor, snoozeDays, note);
    else await api.resolveAlert(a.client, a.code, actor, note);
    setModal(null);
    onRefresh();
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Subtabs for lifecycle state */}
      <div className="cc-subtabs" style={{ marginBottom: 4 }}>
        {(
          [
            ['active', 'Active (Open + Acked)'],
            ['open', 'Unacknowledged'],
            ['snoozed', 'Snoozed'],
            ['resolved', 'Resolved'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="cc-subtab"
            data-active={statusTab === id}
            onClick={() => onStatusTabChange(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(
            [
              ['all', 'All categories'],
              ...Object.entries(CATEGORY_META).map(([k, m]) => [k, m.label]),
            ] as [string, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="cc-chip"
              data-active={categoryFilter === id}
              onClick={() => onCategoryFilterChange(id)}
              style={{ padding: '5px 12px', fontSize: 12.5 }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter client, code, owner…"
            className="cc-input"
            style={{ width: 220 }}
          />
          <div className="cc-seg">
            {(
              [
                ['all', 'All'],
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
      </div>

      {/* Alerts Feed */}
      <section className="cc-card">
        {filtered.map((a) => {
          const rule = getAlertRule(a.code);
          const isBusy = busyKey === `${a.client}:${a.code}`;
          return (
            <div
              key={`${a.client}-${a.code}`}
              style={{
                display: 'grid',
                gridTemplateColumns: '110px minmax(240px, 1fr) 130px auto',
                gap: 16,
                alignItems: 'center',
                padding: '14px 20px',
                borderBottom: `1px solid ${SURFACE.divider}`,
                opacity: a.status === 'acknowledged' ? 0.72 : 1,
              }}
            >
              <div style={{ display: 'grid', gap: 5, justifyItems: 'start' }}>
                <AlertCodeBadge code={a.code} severity={a.severity} />
                <CategoryPill category={a.category} />
              </div>

              <div style={{ minWidth: 0, display: 'grid', gap: 3 }}>
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenClient(a.client)}
                    style={{
                      border: 0,
                      background: 'none',
                      padding: 0,
                      fontWeight: 600,
                      fontSize: 14,
                      color: INK.primary,
                      cursor: 'pointer',
                    }}
                  >
                    {a.client}
                  </button>
                  <span style={{ color: INK.secondary }}> — {rule.title}</span>
                </div>
                <div style={{ fontSize: 13, color: INK.secondary }}>{a.summary}</div>
                <div style={{ fontSize: 12, color: INK.muted }}>
                  Open {a.days_open}d (since {fmtShortDate(a.first_seen_at)})
                  {a.ack_by ? ` · ${a.status === 'snoozed' ? 'Snoozed' : a.status === 'resolved' ? 'Resolved' : 'Acked'} by ${a.ack_by}${a.ack_at ? ` (${a.ack_at})` : ''}` : ''}
                  {a.snooze_until ? ` · until ${fmtShortDate(a.snooze_until)}` : ''}
                </div>
                {a.ack_note && (
                  <div
                    style={{
                      marginTop: 2,
                      padding: '4px 8px',
                      borderRadius: 6,
                      background: SURFACE.pageBg,
                      border: `1px solid ${SURFACE.divider}`,
                      fontSize: 12,
                      color: INK.primary,
                    }}
                  >
                    Note: {a.ack_note}
                  </div>
                )}
              </div>

              <div style={{ fontSize: 13, color: INK.muted }}>
                <div>{a.owner || a.pm || 'Unassigned'}</div>
                <div style={{ fontSize: 11.5 }}>{a.industry || ''}</div>
              </div>

              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {a.status === 'open' && (
                  <>
                    <button
                      type="button"
                      className="cc-btn cc-btn-sm cc-btn-primary"
                      disabled={isBusy}
                      onClick={() => setModal({ alert: a, action: 'ack' })}
                    >
                      Acknowledge
                    </button>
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
                {a.status === 'acknowledged' && (
                  <>
                    <button
                      type="button"
                      className="cc-btn cc-btn-sm"
                      disabled={isBusy}
                      onClick={() => setModal({ alert: a, action: 'ack' })}
                    >
                      Edit note
                    </button>
                    <button
                      type="button"
                      className="cc-btn cc-btn-sm"
                      disabled={isBusy}
                      onClick={() => setModal({ alert: a, action: 'resolve' })}
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      className="cc-btn cc-btn-sm"
                      disabled={isBusy}
                      onClick={() => actReopen(a)}
                    >
                      Reopen
                    </button>
                  </>
                )}
                {(a.status === 'snoozed' || a.status === 'resolved') && (
                  <button
                    type="button"
                    className="cc-btn cc-btn-sm"
                    disabled={isBusy}
                    onClick={() => actReopen(a)}
                  >
                    Reopen
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <p style={{ margin: 0, padding: '24px 20px', color: INK.muted }}>
            No alerts match this filter.
          </p>
        )}
      </section>

      <div style={{ fontSize: 12, color: INK.muted, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <span>
          Showing {filtered.length} alerts · Acting as <strong style={{ color: INK.primary }}>{actor}</strong>
        </span>
        <span>
          Status indicator: <strong style={{ color: STATUS_STYLE.red.fg }}>Red</strong> = immediate executive risk ·{' '}
          <strong style={{ color: STATUS_STYLE.yellow.fg }}>Yellow</strong> = early warning
        </span>
      </div>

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
