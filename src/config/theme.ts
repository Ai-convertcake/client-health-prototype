/**
 * Convert Cake OS — Design System Tokens
 *
 * Edit this file to customize brand colors, status badges, or platform accents
 * across the entire Client Health UI. CSS variables in `src/index.css` mirror
 * these values for stylesheets.
 */

export const BRAND = {
  companyName: 'Convert Cake',
  badge: 'OS',
  productTitle: 'Client Health',
  primary: '#1D48F3',
  primaryHover: '#1638c9',
  primarySoft: '#EFF3FE',
  primaryBarSoft: '#c8d3fb',
} as const;

export const SURFACE = {
  pageBg: '#fafaf9',
  cardBg: '#ffffff',
  subtleBg: '#fafaf9',
  nestedBg: '#fcfcfb',
  trackBg: '#f2f3ef',
  border: '#e5e8e3',
  headerBorder: '#e6e7e3',
  divider: '#eef0ec',
  hoverBorder: '#c9cec7',
} as const;

export const INK = {
  primary: '#202522',
  secondary: '#454b46',
  muted: '#626963',
  subtle: '#8a918b',
  faint: '#9aa19b',
} as const;

export type RiskKey = 'red' | 'yellow' | 'green';

export const STATUS_STYLE: Record<
  RiskKey,
  { label: string; shortLabel: string; fg: string; bg: string; border: string; dot: string; rank: number }
> = {
  red: {
    label: 'Critical',
    shortLabel: 'Critical',
    fg: '#B00000',
    bg: '#FDECEC',
    border: '#f3d6d6',
    dot: '#CC0000',
    rank: 0,
  },
  yellow: {
    label: 'Needs attention',
    shortLabel: 'Needs attention',
    fg: '#A15C00',
    bg: '#FFF3DC',
    border: '#f5dfb2',
    dot: '#F29D12',
    rank: 1,
  },
  green: {
    label: 'On track',
    shortLabel: 'On track',
    fg: '#286343',
    bg: '#E6F1EA',
    border: '#cde3d5',
    dot: '#2F8A57',
    rank: 2,
  },
};

export const PLATFORM_META: Record<string, { label: string; color: string; level2: string; manager: string }> = {
  facebook: { label: 'Meta Ads', color: '#0866FF', level2: 'Ad set', manager: 'Meta Ads Manager' },
  meta: { label: 'Meta Ads', color: '#0866FF', level2: 'Ad set', manager: 'Meta Ads Manager' },
  google: { label: 'Google Ads', color: '#34A853', level2: 'Ad group', manager: 'Google Ads' },
  tiktok: { label: 'TikTok Ads', color: '#111111', level2: 'Ad group', manager: 'TikTok Ads Manager' },
  tiktok_gmv_max: { label: 'TikTok Shop', color: '#111111', level2: 'Campaign', manager: 'TikTok Seller Center' },
  shopee: { label: 'Shopee', color: '#EE4D2D', level2: 'Keyword group', manager: 'Shopee Seller Center' },
  lazada: { label: 'Lazada', color: '#0F146D', level2: 'Keyword group', manager: 'Lazada Seller Center' },
  line: { label: 'LINE Ads', color: '#06C755', level2: 'Ad group', manager: 'LINE Ads Manager' },
};

export function getPlatformMeta(platform: string | null | undefined) {
  const key = (platform ?? '').trim().toLowerCase();
  if (PLATFORM_META[key]) return PLATFORM_META[key];
  if (key.includes('facebook') || key.includes('meta')) return PLATFORM_META.facebook;
  if (key.includes('google') || key.includes('sem') || key.includes('gdn') || key.includes('pmax')) return PLATFORM_META.google;
  if (key.includes('shopee')) return PLATFORM_META.shopee;
  if (key.includes('lazada')) return PLATFORM_META.lazada;
  if (key.includes('tiktok')) return PLATFORM_META.tiktok;
  if (key.includes('line')) return PLATFORM_META.line;
  return {
    label: platform || 'Other',
    color: '#1D48F3',
    level2: 'Group',
    manager: 'Ad Platform',
  };
}

export const SOURCE_BADGE: Record<string, { label: string; fg: string; bg: string; desc: string }> = {
  ad_daily: {
    label: 'Live Ad Platform',
    fg: '#286343',
    bg: '#E6F1EA',
    desc: 'Computed directly from daily Meta / Google / TikTok ad data.',
  },
  client_outcome: {
    label: 'Live Client Outcome',
    fg: '#1D48F3',
    bg: '#EFF3FE',
    desc: 'Aggregated daily from the client’s off-platform Datalink outcome sheet (PII-free).',
  },
  google_custom_conv: {
    label: 'Google Custom Conv',
    fg: '#286343',
    bg: '#E6F1EA',
    desc: 'Computed from daily Google Ads custom conversion actions.',
  },
  marketplace_daily: {
    label: 'Live Marketplace',
    fg: '#286343',
    bg: '#E6F1EA',
    desc: 'Computed from daily Shopee / Lazada / TikTok Shop marketplace tables.',
  },
  combo: {
    label: 'Live Combo Rollup',
    fg: '#1D48F3',
    bg: '#EFF3FE',
    desc: 'Cross-channel sum of child KPI rows (ratio of summed spend & outcomes).',
  },
  sheet_fallback: {
    label: 'KPI Sheet Fallback',
    fg: '#A15C00',
    bg: '#FFF3DC',
    desc: 'Using KPI Tracker 30D snapshot because underlying daily sheet is unshared or manual.',
  },
  missing: {
    label: 'No Live Source',
    fg: '#B00000',
    bg: '#FDECEC',
    desc: 'No daily source or sheet snapshot available — check Data Directory.',
  },
  no_main_kpi: {
    label: 'No Main KPI',
    fg: '#626963',
    bg: '#f2f3ef',
    desc: 'Client has no row marked Main KPI in KPI Tracker.',
  },
};
