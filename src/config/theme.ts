/**
 * Convert Cake Client Health — Premium Minimalist Design Tokens
 *
 * Airy soft-gray canvas (#F5F6F8) with borderless floating white cards,
 * whisper-soft elevation shadows, crisp editorial blue (#1677E5),
 * soft coral (#EB6367), warm amber (#F2994A), and calm emerald (#22A565).
 *
 * Edit this file + `src/index.css` to customize the entire visual identity.
 */

export const BRAND = {
  companyName: 'Convert Cake',
  productTitle: 'Client Health',
  primary: '#1677E5',
  primaryHover: '#1062C4',
  primarySoft: '#EEF5FE',
  primaryMuted: '#9EC5FA',
} as const;

export const SURFACE = {
  pageBg: '#F5F6F8',
  cardBg: '#FFFFFF',
  subtleBg: '#F9FAFB',
  hoverBg: '#F8F9FB',
  trackBg: '#EEF0F4',
  divider: '#F0F2F5',
  border: '#E6E9EF',
} as const;

export const INK = {
  primary: '#111827',
  secondary: '#4B5563',
  muted: '#6B7280',
  subtle: '#9CA3AF',
  faint: '#C2C8D0',
} as const;

export type RiskKey = 'red' | 'yellow' | 'green';

export const STATUS_STYLE: Record<
  RiskKey,
  {
    label: string;
    labelTh: string;
    shortLabel: string;
    color: string;
    fg: string;
    bg: string;
    dot: string;
    rank: number;
  }
> = {
  red: {
    label: 'Critical',
    labelTh: 'ต้องดูแลด่วน',
    shortLabel: 'ด่วน',
    color: '#EB6367',
    fg: '#C83A40',
    bg: '#FDF2F2',
    dot: '#EB6367',
    rank: 0,
  },
  yellow: {
    label: 'Watch',
    labelTh: 'เฝ้าระวัง',
    shortLabel: 'เฝ้าระวัง',
    color: '#F2994A',
    fg: '#B86214',
    bg: '#FEF6EC',
    dot: '#F2994A',
    rank: 1,
  },
  green: {
    label: 'On Track',
    labelTh: 'ปกติ',
    shortLabel: 'ปกติ',
    color: '#1677E5',
    fg: '#1D7A4E',
    bg: '#EEF9F3',
    dot: '#22A565',
    rank: 2,
  },
};

export const PLATFORM_META: Record<string, { label: string; color: string; level2: string; manager: string }> = {
  facebook: { label: 'Meta Ads', color: '#1677E5', level2: 'Ad set', manager: 'Meta Ads Manager' },
  meta: { label: 'Meta Ads', color: '#1677E5', level2: 'Ad set', manager: 'Meta Ads Manager' },
  google: { label: 'Google Ads', color: '#22A565', level2: 'Ad group', manager: 'Google Ads' },
  tiktok: { label: 'TikTok Ads', color: '#1F2937', level2: 'Ad group', manager: 'TikTok Ads Manager' },
  tiktok_gmv_max: { label: 'TikTok Shop', color: '#0D9488', level2: 'Campaign', manager: 'TikTok Seller Center' },
  shopee: { label: 'Shopee', color: '#EB6367', level2: 'Keyword group', manager: 'Shopee Seller Center' },
  lazada: { label: 'Lazada', color: '#4F46E5', level2: 'Keyword group', manager: 'Lazada Seller Center' },
  line: { label: 'LINE Ads', color: '#10B981', level2: 'Ad group', manager: 'LINE Ads Manager' },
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
    color: '#1677E5',
    level2: 'Group',
    manager: 'Ad Platform',
  };
}

export const SOURCE_BADGE: Record<string, { label: string; fg: string; bg: string; desc: string }> = {
  ad_daily: {
    label: 'Ad Platform',
    fg: '#1D7A4E',
    bg: '#EEF9F3',
    desc: 'ข้อมูลรายวันจาก Meta / Google / TikTok Ads',
  },
  client_outcome: {
    label: 'Client Sheet',
    fg: '#1677E5',
    bg: '#EEF5FE',
    desc: 'ยอดขาย/ลีดจริงรายวันจาก Datalink Sheet ของลูกค้า (ไม่เก็บ PII)',
  },
  google_custom_conv: {
    label: 'Google Conv',
    fg: '#1D7A4E',
    bg: '#EEF9F3',
    desc: 'ข้อมูล Custom Conversion รายวันจาก Google Ads',
  },
  marketplace_daily: {
    label: 'Marketplace',
    fg: '#1D7A4E',
    bg: '#EEF9F3',
    desc: 'ข้อมูลรายวันจาก Shopee / Lazada / TikTok Shop',
  },
  combo: {
    label: 'Cross-Channel',
    fg: '#1677E5',
    bg: '#EEF5FE',
    desc: 'ผลรวมข้ามช่องทาง (คำนวณแบบ Ratio of Sums)',
  },
  sheet_fallback: {
    label: 'KPI Sheet (30D)',
    fg: '#B86214',
    bg: '#FEF6EC',
    desc: 'ดึงค่าสรุป 30 วันจาก KPI Tracker (ยังไม่ได้แชร์ชีทรายวัน)',
  },
  missing: {
    label: 'รอเชื่อมข้อมูล',
    fg: '#C83A40',
    bg: '#FDF2F2',
    desc: 'ยังไม่มีแหล่งข้อมูลรายวัน — ตรวจสอบใน Data Directory',
  },
  no_main_kpi: {
    label: 'ยังไม่ตั้ง Main KPI',
    fg: '#6B7280',
    bg: '#F3F4F6',
    desc: 'ลูกค้ายังไม่มีแถว Main KPI ใน KPI Tracker',
  },
};
