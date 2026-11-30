import React from 'react';
import { ChevronRight } from 'lucide-react';
import { AvatarBadge } from '../components/StatusPill';
import { INK, SURFACE } from '../config/theme';
import type { PmScorecardRow } from '../types';
import { fmtThb } from '../utils/format';

interface TeamLoadViewProps {
  scorecard: PmScorecardRow[];
  onSelectPm: (pm: string) => void;
}

export const TeamLoadView: React.FC<TeamLoadViewProps> = ({ scorecard, onSelectPm }) => {
  const totalClients = scorecard.reduce((s, p) => s + p.total_clients, 0);
  const totalRed = scorecard.reduce((s, p) => s + p.red_count, 0);
  const totalUnacked = scorecard.reduce((s, p) => s + p.unacked_alerts, 0);
  const totalSpend = scorecard.reduce((s, p) => s + p.spend_30d_thb, 0);

  return (
    <div style={{ display: 'grid', gap: 22 }}>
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
          Team Workload
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13.5, color: INK.muted }}>
          ภาพรวมภาระงานลูกค้า ความเสี่ยงระดับวิกฤต และแจ้งเตือนที่ยังไม่รับทราบราย PM · คลิกแถวเพื่อดูรายชื่อลูกค้า
        </p>
      </div>

      {/* Summary Row */}
      <div className="grid-4">
        {[
          { label: 'Active PMs', value: String(scorecard.length), sub: `ดูแลลูกค้ารวม ${totalClients} ราย` },
          { label: 'Total Critical Accounts', value: String(totalRed), sub: 'รวมลูกค้าวิกฤตทุกพอร์ต', accent: '#C42B30' },
          { label: 'Unacknowledged Alerts', value: String(totalUnacked), sub: 'รอ PM หรือหัวหน้าทีมรับทราบ' },
          { label: 'Managed 30D Spend', value: fmtThb(totalSpend, true), sub: 'งบโฆษณา Paid Media รวมทุกพอร์ต' },
        ].map((item) => (
          <div key={item.label} className="cc-panel" style={{ padding: '18px 22px', display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 13, color: INK.muted }}>{item.label}</span>
            <strong
              style={{
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: item.accent ?? INK.primary,
              }}
            >
              {item.value}
            </strong>
            <span style={{ fontSize: 12, color: INK.subtle }}>{item.sub}</span>
          </div>
        ))}
      </div>

      {/* Full PM Scorecard Table */}
      <section className="cc-card" style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 820 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(160px, 1.2fr) 78px minmax(190px, 1.5fr) 136px 96px 104px 112px 18px',
              gap: 14,
              padding: '13px 24px',
              fontSize: 12,
              fontWeight: 600,
              color: INK.subtle,
              borderBottom: `1px solid ${SURFACE.divider}`,
            }}
          >
            <span>Project Manager</span>
            <span style={{ textAlign: 'right' }}>Clients</span>
            <span>Health Balance</span>
            <span style={{ textAlign: 'right' }}>Crit / Watch / OK</span>
            <span style={{ textAlign: 'right' }}>First 90D</span>
            <span style={{ textAlign: 'right' }}>Unacked</span>
            <span style={{ textAlign: 'right' }}>30D Spend</span>
            <span />
          </div>

          {scorecard.map((row) => {
            const total = Math.max(1, row.total_clients);
            const rW = (row.red_count / total) * 100;
            const yW = (row.yellow_count / total) * 100;
            const gW = (row.green_count / total) * 100;

            return (
              <button
                key={row.pm}
                type="button"
                onClick={() => onSelectPm(row.pm)}
                className="cc-row-btn"
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'minmax(160px, 1.2fr) 78px minmax(190px, 1.5fr) 136px 96px 104px 112px 18px',
                  gap: 14,
                  padding: '15px 24px',
                  alignItems: 'center',
                  fontSize: 13.5,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <AvatarBadge name={row.pm} size={30} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: INK.primary }}>{row.pm}</div>
                    <div style={{ fontSize: 11.5, color: INK.subtle }}>
                      คะแนนความเสี่ยงเฉลี่ย {row.avg_risk_score.toFixed(0)}
                    </div>
                  </div>
                </div>

                <span style={{ textAlign: 'right', fontWeight: 600, color: INK.secondary }}>
                  {row.total_clients}
                </span>

                <div
                  style={{
                    height: 8,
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

                <div style={{ textAlign: 'right', fontSize: 13, whiteSpace: 'nowrap' }}>
                  <strong style={{ color: row.red_count > 0 ? '#C42B30' : INK.faint }}>{row.red_count}</strong>
                  <span style={{ color: INK.faint, margin: '0 5px' }}>/</span>
                  <span style={{ color: row.yellow_count > 0 ? '#B45309' : INK.faint, fontWeight: 600 }}>
                    {row.yellow_count}
                  </span>
                  <span style={{ color: INK.faint, margin: '0 5px' }}>/</span>
                  <span style={{ color: '#1D5BF5', fontWeight: 500 }}>{row.green_count}</span>
                </div>

                <span style={{ textAlign: 'right', color: INK.secondary }}>{row.first_90_count}</span>

                <span
                  style={{
                    textAlign: 'right',
                    fontWeight: row.unacked_alerts > 0 ? 700 : 400,
                    color: row.unacked_alerts > 0 ? '#C42B30' : INK.subtle,
                  }}
                >
                  {row.unacked_alerts}
                </span>

                <span style={{ textAlign: 'right', fontWeight: 600, color: INK.primary }}>
                  {fmtThb(row.spend_30d_thb, true)}
                </span>

                <ChevronRight size={15} style={{ color: INK.subtle }} />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
