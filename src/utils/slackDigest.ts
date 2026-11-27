import type { AlertRow, OverviewResponse } from '../types';
import { fmtShortDate, fmtThb } from './format';

/**
 * Formats a clean, Slack-ready CEO Executive Health Digest for pasting into
 * #management or PM channels (or plugging into a Slack webhook).
 */
export function buildSlackDigest(overview: OverviewResponse, alerts?: AlertRow[]): string {
  const lines: string[] = [];
  lines.push(`*Convert Cake · Client Health Digest (${fmtShortDate(overview.as_of_date)})*`);
  lines.push(
    `• Active clients: *${overview.total_active}* (${overview.paid_media_count} Paid Media) · 30D spend *${fmtThb(overview.total_spend_30d_thb, true)}*`,
  );
  lines.push(
    `• Risk split: :red_circle: *${overview.red_count} Critical* · :large_yellow_circle: *${overview.yellow_count} Needs attention* · :large_green_circle: *${overview.green_count} On track*`,
  );
  lines.push(
    `• Churn watch: *${overview.first_90_at_risk}/${overview.first_90_total}* first-90-day clients at risk · *${overview.repeat_miss_count}* clients missed ≥2/3 KPI months`,
  );
  lines.push(
    `• Open alerts: *${overview.total_unacked_alerts}* unacknowledged (${overview.total_red_alerts} Red)`,
  );

  const sourceAlerts = (alerts ?? overview.recent_alerts).filter(
    (a) => a.status === 'open' && a.severity === 'red',
  );

  if (sourceAlerts.length > 0) {
    lines.push('');
    lines.push('*Top Unacknowledged Red Alerts (by PM)*');
    const byPm = new Map<string, AlertRow[]>();
    for (const a of sourceAlerts) {
      const pm = a.owner || a.pm || 'Unassigned';
      if (!byPm.has(pm)) byPm.set(pm, []);
      byPm.get(pm)!.push(a);
    }
    const sortedPms = Array.from(byPm.entries()).sort((a, b) => b[1].length - a[1].length);
    for (const [pm, list] of sortedPms.slice(0, 8)) {
      const items = list
        .slice(0, 4)
        .map((a) => `${a.client} [\`${a.code}\` ${a.days_open}d]: ${a.summary}`)
        .join(' | ');
      lines.push(`• *${pm}* (${list.length}): ${items}${list.length > 4 ? ` (+${list.length - 4} more)` : ''}`);
    }
  }

  return lines.join('\n');
}
