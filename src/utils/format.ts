const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function fmtNum(v: number | null | undefined, digits = 0): string {
  if (v == null || Number.isNaN(v)) return '—';
  return v.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtThb(v: number | null | undefined, compact = false): string {
  if (v == null || Number.isNaN(v)) return '—';
  if (compact) {
    const abs = Math.abs(v);
    if (abs >= 1_000_000) return `฿${(v / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `฿${(v / 1_000).toFixed(1)}K`;
  }
  return `฿${Math.round(v).toLocaleString('en-US')}`;
}

export function fmtCompact(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(v / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}K`.replace('.0K', 'K');
  return Math.round(v).toLocaleString('en-US');
}

export function isHigherBetter(metricType: string | null | undefined): boolean {
  return (metricType ?? '').trim().toLowerCase() !== 'cost per';
}

export function fmtKpiValue(
  value: number | null | undefined,
  metricType: string | null | undefined,
  kpiMetric?: string | null,
): string {
  if (value == null || Number.isNaN(value)) return '—';
  const mt = (metricType ?? '').trim().toLowerCase();
  const km = (kpiMetric ?? '').trim().toLowerCase();
  if (mt === 'roas' || km.includes('roas')) {
    return `${value.toFixed(2)}×`;
  }
  if (mt === 'cost per' || km.startsWith('cost per') || km.includes('cpa') || km.includes('cpl') || km.includes('cpm') || km.includes('cpc')) {
    return value >= 100 ? `฿${Math.round(value).toLocaleString('en-US')}` : `฿${value.toFixed(1)}`;
  }
  if (km.includes('ctr') || km.includes('%') || km.includes('rate')) {
    return `${value.toFixed(2)}%`;
  }
  if (km.includes('sales') || km.includes('gmv') || km.includes('revenue') || km.includes('value')) {
    return fmtThb(value, value >= 100_000);
  }
  return value >= 100 ? fmtNum(Math.round(value)) : fmtNum(value, 1);
}

export function fmtShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parts = iso.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const [, m, d] = parts;
  return `${d} ${MONTHS[(m - 1) % 12]}`;
}

export function fmtFullDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parts = iso.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return `${WEEKDAYS[dt.getUTCDay()]} ${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}

export function fmtMonth(ym: string | null | undefined): string {
  if (!ym) return '—';
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${MONTHS[(m - 1) % 12]} ${y}`;
}

export function initialsOf(name: string | null | undefined): string {
  if (!name) return 'CC';
  const clean = name.trim();
  if (!clean) return 'CC';
  const words = clean.split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}
