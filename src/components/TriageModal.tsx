import React, { useState } from 'react';
import { X } from 'lucide-react';
import { getAlertRule } from '../config/alertRules';
import { INK, SURFACE } from '../config/theme';
import type { AlertRow } from '../types';
import { AlertHumanBadge } from './StatusPill';

export type TriageAction = 'ack' | 'snooze' | 'resolve';

interface TriageModalProps {
  alert: AlertRow;
  action: TriageAction;
  actor: string;
  onCancel: () => void;
  onConfirm: (note: string, snoozeDays: number) => Promise<void>;
}

const ACTION_TITLE: Record<TriageAction, string> = {
  ack: 'รับทราบและบันทึกแผนแก้ไข',
  snooze: 'พักการแจ้งเตือนชั่วคราว',
  resolve: 'ปิดเคส (แก้ไขแล้ว)',
};

const ACTION_PLACEHOLDER: Record<TriageAction, string> = {
  ack: 'เช่น คุยกับ PM แล้ว จะปิด Ad Set ที่ CPA สูง และส่งชิ้นงานใหม่วันศุกร์',
  snooze: 'เช่น ลูกค้าหยุดแคมเปญช่วงวันหยุด นัดตรวจใหม่วันจันทร์หน้า',
  resolve: 'เช่น แก้ Tracking และผลงานกลับมาเกินเป้าแล้ว',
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
        background: 'rgba(17, 24, 39, 0.34)',
        backdropFilter: 'blur(3px)',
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
          background: '#FFFFFF',
          borderRadius: 16,
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.2)',
          padding: '24px 26px',
          display: 'grid',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <AlertHumanBadge code={alert.code} severity={alert.severity} />
              <strong style={{ fontSize: 16.5, fontWeight: 700 }}>{ACTION_TITLE[action]}</strong>
            </div>
            <div style={{ fontSize: 13, color: INK.muted }}>
              <strong style={{ color: INK.primary }}>{alert.client}</strong> · {rule.titleTh}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="ปิดหน้าต่าง"
            style={{
              width: 30,
              height: 30,
              border: 0,
              borderRadius: 8,
              background: SURFACE.subtleBg,
              color: INK.muted,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            background: SURFACE.subtleBg,
            fontSize: 13,
            color: INK.secondary,
            lineHeight: 1.5,
          }}
        >
          {alert.summary}
        </div>

        {action === 'snooze' && (
          <div style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: INK.muted }}>ระยะเวลาพักการแจ้งเตือน</span>
            <div className="cc-seg" style={{ justifySelf: 'start' }}>
              {[3, 7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  data-active={snoozeDays === d}
                  onClick={() => setSnoozeDays(d)}
                >
                  {d} วัน
                </button>
              ))}
            </div>
          </div>
        )}

        <label style={{ display: 'grid', gap: 6, fontSize: 12.5, fontWeight: 500, color: INK.muted }}>
          บันทึกแผนดำเนินการ (ไม่บังคับ · บันทึกในชื่อ {actor})
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder={ACTION_PLACEHOLDER[action]}
            autoFocus
            style={{
              border: `1px solid ${SURFACE.border}`,
              borderRadius: 10,
              padding: '10px 12px',
              fontSize: 13.5,
              color: INK.primary,
              background: '#FFFFFF',
              resize: 'vertical',
              outline: 'none',
            }}
          />
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
          <button type="button" className="cc-btn" onClick={onCancel} disabled={saving}>
            ยกเลิก
          </button>
          <button type="submit" className="cc-btn cc-btn-primary" disabled={saving}>
            {saving
              ? 'กำลังบันทึก…'
              : action === 'ack'
                ? 'บันทึกรับทราบ'
                : action === 'snooze'
                  ? `พัก ${snoozeDays} วัน`
                  : 'ยืนยันปิดเคส'}
          </button>
        </div>
      </form>
    </div>
  );
};
