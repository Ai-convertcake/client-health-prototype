/**
 * Convert Cake Client Health — Calm Global SaaS Design Tokens
 * ~90% neutrals with cobalt interactive accent and restrained semantic signals.
 */

export const BRAND = {
  companyName: 'Convert Cake',
  productTitle: 'Client Health',
  primary: '#1D5BF5',
  primaryHover: '#1547CC',
  primarySoft: '#EEF3FF',
  primaryMuted: '#93B4FA',
} as const;

export const SURFACE = {
  pageBg: '#F6F7F9',
  cardBg: '#FFFFFF',
  subtleBg: '#F8FAFC',
  mutedBg: '#F1F3F6',
  hoverBg: '#F5F7FA',
  trackBg: '#EEF0F4',
  divider: '#EEF0F4',
  border: '#E5E8EE',
} as const;

export const INK = {
  primary: '#0F172A',
  secondary: '#334155',
  muted: '#64748B',
  subtle: '#94A3B8',
  faint: '#CBD5E1',
} as const;

export type RiskKey = 'red' | 'yellow' | 'green';

export const STATUS_STYLE: Record<
  RiskKey,
  {
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    fg: string;
    bg: string;
    dot: string;
    rank: number;
  }
> = {
  red: {
    label: 'Critical',
    shortLabel: 'Critical',
    description: 'Needs immediate intervention',
    color: '#E5484D',
    fg: '#C42B30',
    bg: '#FEF2F2',
    dot: '#E5484D',
    rank: 0,
  },
  yellow: {
    label: 'Watch',
    shortLabel: 'Watch',
    description: 'Early warning signals detected',
    color: '#F59E0B',
    fg: '#B45309',
    bg: '#FFFBEB',
    dot: '#F59E0B',
    rank: 1,
  },
  green: {
    label: 'On Track',
    shortLabel: 'On Track',
    description: 'KPIs and sentiment healthy',
    color: '#1D5BF5',
    fg: '#047857',
    bg: '#ECFDF5',
    dot: '#10B981',
    rank: 2,
  },
};

export const PLATFORM_META: Record<
  string,
  { label: string; color: string; level2: string; manager: string }
> = {
  facebook: { label: 'Meta Ads', color: '#1D5BF5', level2: 'Ad set', manager: 'Meta Ads Manager' },
  meta: { label: 'Meta Ads', color: '#1D5BF5', level2: 'Ad set', manager: 'Meta Ads Manager' },
  google: { label: 'Google Ads', color: '#10B981', level2: 'Ad group', manager: 'Google Ads' },
  tiktok: { label: 'TikTok Ads', color: '#1E293B', level2: 'Ad group', manager: 'TikTok Ads Manager' },
  tiktok_gmv_max: { label: 'TikTok Shop', color: '#0D9488', level2: 'Campaign', manager: 'TikTok Seller Center' },
  shopee: { label: 'Shopee', color: '#E5484D', level2: 'Keyword group', manager: 'Shopee Seller Center' },
  lazada: { label: 'Lazada', color: '#6366F1', level2: 'Keyword group', manager: 'Lazada Seller Center' },
  line: { label: 'LINE Ads', color: '#059669', level2: 'Ad group', manager: 'LINE Ads Manager' },
};

export function getPlatformMeta(platform: string | null | undefined) {
  const key = (platform ?? '').trim().toLowerCase();
  if (PLATFORM_META[key]) return PLATFORM_META[key];
  if (key.includes('facebook') || key.includes('meta')) return PLATFORM_META.facebook;
  if (key.includes('google') || key.includes('sem') || key.includes('gdn') || key.includes('pmax'))
    return PLATFORM_META.google;
  if (key.includes('shopee')) return PLATFORM_META.shopee;
  if (key.includes('lazada')) return PLATFORM_META.lazada;
  if (key.includes('tiktok')) return PLATFORM_META.tiktok;
  if (key.includes('line')) return PLATFORM_META.line;
  return {
    label: platform || 'Other',
    color: '#64748B',
    level2: 'Group',
    manager: 'Ad Platform',
  };
}

export const SOURCE_BADGE: Record<string, { label: string; fg: string; bg: string; desc: string }> = {
  ad_daily: {
    label: 'Ad Platforms',
    fg: '#047857',
    bg: '#ECFDF5',
    desc: 'Daily data synced from Meta, Google, and TikTok Ads',
  },
  client_outcome: {
    label: 'Client Outcome',
    fg: '#1D5BF5',
    bg: '#EEF3FF',
    desc: 'Daily aggregated sales or lead counts from client reporting (no PII)',
  },
  google_custom_conv: {
    label: 'Google Conversions',
    fg: '#047857',
    bg: '#ECFDF5',
    desc: 'Daily custom conversions from Google Ads',
  },
  marketplace_daily: {
    label: 'Marketplace',
    fg: '#047857',
    bg: '#ECFDF5',
    desc: 'Daily performance from Shopee, Lazada, or TikTok Shop',
  },
  combo: {
    label: 'Cross-Channel',
    fg: '#1D5BF5',
    bg: '#EEF3FF',
    desc: 'Combined multi-channel ratio of sums',
  },
  sheet_fallback: {
    label: '30D Tracker',
    fg: '#B45309',
    bg: '#FFFBEB',
    desc: '30-day summary from KPI Tracker (daily source pending)',
  },
  missing: {
    label: 'Data Pending',
    fg: '#C42B30',
    bg: '#FEF2F2',
    desc: 'No daily source connected yet — see System Health',
  },
  no_main_kpi: {
    label: 'No Main KPI',
    fg: '#64748B',
    bg: '#F1F3F6',
    desc: 'Main KPI target has not been configured yet',
  },
};

const AVATAR_PALETTES = [
  { bg: '#EEF3FF', fg: '#1D5BF5' },
  { bg: '#ECFDF5', fg: '#047857' },
  { bg: '#FFFBEB', fg: '#B45309' },
  { bg: '#F3E8FF', fg: '#7E22CE' },
  { bg: '#FDF2F8', fg: '#BE185D' },
  { bg: '#ECFEFF', fg: '#0E7490' },
];

export function avatarTone(name: string | null | undefined) {
  const s = (name ?? '').trim();
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}
