/**
 * 100% Synthetic Mockup Data Engine for Client Health UX/UI Sandbox.
 *
 * Contains ZERO real client data, ZERO real employee names, and ZERO secrets.
 * All alert triage actions (Acknowledge / Snooze / Resolve / Reopen + Notes)
 * mutate in-memory state so every button works interactively in the browser.
 */

import type {
  AdHierarchyRow,
  AdsetAudienceRow,
  AgeGenderRow,
  AlertCategoryCount,
  AlertRow,
  CampaignRow,
  ClientAudiencesResponse,
  ClientCreativesResponse,
  ClientDetailResponse,
  ClientHealthRow,
  ClientListItem,
  ClientMessagesResponse,
  ComplaintItem,
  ComplaintsFeedResponse,
  CoverageResponse,
  CreativeItemRow,
  CrmDimensionRow,
  DailyKpiPoint,
  DailyMessageRow,
  DailySpendPlatformRow,
  DataDirectoryResponse,
  FormCampaignRow,
  KpiCommentRow,
  KpiMonthHistoryRow,
  KpiPerfRow,
  LeadCrmSummaryRow,
  LineDailyRow,
  OverviewResponse,
  PmScorecardRow,
  ProvinceRow,
} from '../types';

const AS_OF = '2026-11-26';

function seededRng(seed: number) {
  let s = seed % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function isoDateDaysAgo(daysAgo: number): string {
  const dt = new Date(Date.UTC(2026, 10, 26 - daysAgo));
  return dt.toISOString().slice(0, 10);
}

function makeMockThumb(title: string, bg: string, accent: string, tag: string): string {
  const safeTitle = title.replace(/[<>&"']/g, '').slice(0, 22);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="14" fill="${bg}"/>
    <circle cx="130" cy="34" r="40" fill="${accent}" opacity="0.22"/>
    <circle cx="28" cy="136" r="32" fill="${accent}" opacity="0.16"/>
    <rect x="14" y="14" width="66" height="22" rx="11" fill="${accent}"/>
    <text x="47" y="29" font-family="Inter,sans-serif" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">${tag}</text>
    <text x="16" y="106" font-family="Inter,sans-serif" font-size="13" font-weight="700" fill="#202522">${safeTitle}</text>
    <text x="16" y="126" font-family="Inter,sans-serif" font-size="10" fill="#626963">Demo Creative Preview</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface SeedClient {
  client: string;
  industry: string;
  sub_industry: string;
  pm: string;
  ad_op_1: string;
  is_paid_media: boolean;
  months_billed: number;
  first_90_days: boolean;
  kpi: string;
  platform: string;
  metric_type: 'ROAS' | 'Cost Per' | 'Value';
  source_used: string;
  target: number;
  perf30: number;
  perf14: number;
  base28: number;
  spend30: number;
  spendPrev30: number;
  missed3m: number;
  checked3m: number;
  daysSinceNewAd: number;
  risk_level: 'red' | 'yellow' | 'green';
  score: number;
  sentiment: number | null;
  platforms: string[];
  reasons: string[];
  hasLeadCrm: boolean;
}

const SEED_CLIENTS: SeedClient[] = [
  {
    client: 'Nara Pet Pantry',
    industry: 'retail_ecommerce',
    sub_industry: 'pet_care',
    pm: 'Kawin',
    ad_op_1: 'Nicha',
    is_paid_media: true,
    months_billed: 2,
    first_90_days: true,
    kpi: 'ROAS',
    platform: 'Combo',
    metric_type: 'ROAS',
    source_used: 'combo',
    target: 2.4,
    perf30: 1.42,
    perf14: 1.28,
    base28: 1.85,
    spend30: 482000,
    spendPrev30: 540000,
    missed3m: 2,
    checked3m: 2,
    daysSinceNewAd: 24,
    risk_level: 'red',
    score: 88,
    sentiment: 3.5,
    platforms: ['facebook', 'shopee', 'lazada', 'tiktok_gmv_max'],
    reasons: [
      'First-90-day client (month 2) with active KPI/complaint risk',
      'ROAS at 59% of target (1.42 vs 2.40)',
      'LINE dissatisfaction score 4/5',
    ],
    hasLeadCrm: true,
  },
  {
    client: 'Baan Mellow Foods',
    industry: 'food_beverage',
    sub_industry: 'packaged_snacks',
    pm: 'Pimdao',
    ad_op_1: 'Lalita',
    is_paid_media: true,
    months_billed: 8,
    first_90_days: false,
    kpi: 'ROAS',
    platform: 'Combo',
    metric_type: 'ROAS',
    source_used: 'client_outcome',
    target: 2.8,
    perf30: 1.85,
    perf14: 1.62,
    base28: 2.35,
    spend30: 365000,
    spendPrev30: 620000,
    missed3m: 3,
    checked3m: 3,
    daysSinceNewAd: 39,
    risk_level: 'red',
    score: 83,
    sentiment: 2.0,
    platforms: ['facebook', 'shopee', 'tiktok'],
    reasons: [
      'Missed KPI 3 of last 3 months (3 consecutive)',
      '30d ad spend dropped -41% MoM',
      'No new ad launched for 39 days',
    ],
    hasLeadCrm: false,
  },
  {
    client: 'Sila Urban Living',
    industry: 'real_estate',
    sub_industry: 'condominium',
    pm: 'Pimdao',
    ad_op_1: 'Kanda',
    is_paid_media: true,
    months_billed: 5,
    first_90_days: false,
    kpi: 'Cost per Qualified Lead',
    platform: 'Facebook',
    metric_type: 'Cost Per',
    source_used: 'client_outcome',
    target: 1800,
    perf30: 2740,
    perf14: 3120,
    base28: 2180,
    spend30: 890000,
    spendPrev30: 910000,
    missed3m: 2,
    checked3m: 3,
    daysSinceNewAd: 16,
    risk_level: 'red',
    score: 75,
    sentiment: 3.0,
    platforms: ['facebook', 'google', 'tiktok'],
    reasons: [
      'Missed KPI 2 of last 3 months',
      'Cost per Qualified Lead at 66% of target (฿2,740 vs ฿1,800)',
      'Meeting Alert: contract renewal review next week',
    ],
    hasLeadCrm: true,
  },
  {
    client: 'Mali Wellness Clinic',
    industry: 'health_beauty',
    sub_industry: 'aesthetic_clinic',
    pm: 'Narin',
    ad_op_1: 'Nicha',
    is_paid_media: true,
    months_billed: 3,
    first_90_days: true,
    kpi: 'Cost per Booking',
    platform: 'Facebook',
    metric_type: 'Cost Per',
    source_used: 'client_outcome',
    target: 650,
    perf30: 860,
    perf14: 910,
    base28: 720,
    spend30: 520000,
    spendPrev30: 495000,
    missed3m: 1,
    checked3m: 2,
    daysSinceNewAd: 19,
    risk_level: 'red',
    score: 68,
    sentiment: 2.5,
    platforms: ['facebook', 'google', 'tiktok'],
    reasons: [
      'First-90-day client (month 3) behind KPI target',
      'Cost per Booking moved +26.4% vs 28d baseline',
    ],
    hasLeadCrm: true,
  },
  {
    client: 'Sora Craft Market',
    industry: 'retail_ecommerce',
    sub_industry: 'home_decor',
    pm: 'Metha',
    ad_op_1: 'Tarin',
    is_paid_media: true,
    months_billed: 14,
    first_90_days: false,
    kpi: 'ROAS',
    platform: 'Google',
    metric_type: 'ROAS',
    source_used: 'google_custom_conv',
    target: 3.2,
    perf30: 2.75,
    perf14: 2.68,
    base28: 3.05,
    spend30: 615000,
    spendPrev30: 630000,
    missed3m: 1,
    checked3m: 3,
    daysSinceNewAd: 27,
    risk_level: 'yellow',
    score: 28,
    sentiment: 1.5,
    platforms: ['google', 'facebook', 'shopee'],
    reasons: [
      'ROAS at 86% of target (2.75 vs 3.20)',
      'No new ad launched for 27 days',
    ],
    hasLeadCrm: false,
  },
  {
    client: 'Nami Trail Travel',
    industry: 'travel_hospitality',
    sub_industry: 'boutique_tours',
    pm: 'Narin',
    ad_op_1: 'Ployfon',
    is_paid_media: true,
    months_billed: 11,
    first_90_days: false,
    kpi: 'Bookings',
    platform: 'Combo',
    metric_type: 'Value',
    source_used: 'client_outcome',
    target: 140,
    perf30: 118,
    perf14: 54,
    base28: 126,
    spend30: 410000,
    spendPrev30: 445000,
    missed3m: 1,
    checked3m: 3,
    daysSinceNewAd: 12,
    risk_level: 'yellow',
    score: 22,
    sentiment: 1.5,
    platforms: ['facebook', 'google'],
    reasons: [
      'Bookings at 84% of target (118 vs 140)',
      'Client sent 4 LINE messages in 5d with 0 replies',
    ],
    hasLeadCrm: true,
  },
  {
    client: 'Padi Cloud Studio',
    industry: 'b2b_saas',
    sub_industry: 'enterprise_software',
    pm: 'Narin',
    ad_op_1: 'Sirin',
    is_paid_media: true,
    months_billed: 9,
    first_90_days: false,
    kpi: 'Cost per Lead',
    platform: 'Google',
    metric_type: 'Cost Per',
    source_used: 'ad_daily',
    target: 420,
    perf30: 485,
    perf14: 470,
    base28: 430,
    spend30: 295000,
    spendPrev30: 310000,
    missed3m: 0,
    checked3m: 3,
    daysSinceNewAd: 22,
    risk_level: 'yellow',
    score: 20,
    sentiment: 1.0,
    platforms: ['google', 'facebook'],
    reasons: [
      'Cost per Lead at 87% of target (฿485 vs ฿420)',
      'No new ad launched for 22 days',
    ],
    hasLeadCrm: false,
  },
  {
    client: 'Pim Home Garden',
    industry: 'retail_ecommerce',
    sub_industry: 'garden_furniture',
    pm: 'Kawin',
    ad_op_1: 'Sirin',
    is_paid_media: true,
    months_billed: 6,
    first_90_days: false,
    kpi: 'ROAS',
    platform: 'Facebook',
    metric_type: 'ROAS',
    source_used: 'sheet_fallback',
    target: 2.6,
    perf30: 2.32,
    perf14: 2.3,
    base28: 2.55,
    spend30: 248000,
    spendPrev30: 265000,
    missed3m: 1,
    checked3m: 3,
    daysSinceNewAd: 14,
    risk_level: 'yellow',
    score: 17,
    sentiment: 1.0,
    platforms: ['facebook', 'lazada'],
    reasons: [
      'ROAS at 89% of target (KPI Sheet Fallback)',
      'MTD spend at 114% of monthly budget pace',
    ],
    hasLeadCrm: false,
  },
  {
    client: 'Lalin Glow Lab',
    industry: 'health_beauty',
    sub_industry: 'skincare',
    pm: 'Pimdao',
    ad_op_1: 'Lalita',
    is_paid_media: true,
    months_billed: 16,
    first_90_days: false,
    kpi: 'Cost per Message',
    platform: 'Facebook',
    metric_type: 'Cost Per',
    source_used: 'ad_daily',
    target: 200,
    perf30: 138,
    perf14: 112,
    base28: 146,
    spend30: 1420000,
    spendPrev30: 1290000,
    missed3m: 0,
    checked3m: 3,
    daysSinceNewAd: 4,
    risk_level: 'green',
    score: 0,
    sentiment: 1.0,
    platforms: ['facebook', 'tiktok_gmv_max', 'shopee', 'google'],
    reasons: [],
    hasLeadCrm: true,
  },
  {
    client: 'Arun Fit Collective',
    industry: 'lifestyle_fitness',
    sub_industry: 'fitness_equipment',
    pm: 'Metha',
    ad_op_1: 'Kanda',
    is_paid_media: true,
    months_billed: 12,
    first_90_days: false,
    kpi: 'ROAS',
    platform: 'Combo',
    metric_type: 'ROAS',
    source_used: 'combo',
    target: 3.0,
    perf30: 3.92,
    perf14: 4.18,
    base28: 3.65,
    spend30: 780000,
    spendPrev30: 740000,
    missed3m: 0,
    checked3m: 3,
    daysSinceNewAd: 6,
    risk_level: 'green',
    score: 0,
    sentiment: 1.0,
    platforms: ['facebook', 'google', 'shopee', 'lazada'],
    reasons: [],
    hasLeadCrm: true,
  },
  {
    client: 'Tawan Mobility Works',
    industry: 'automotive',
    sub_industry: 'ev_dealership',
    pm: 'Kawin',
    ad_op_1: 'Tarin',
    is_paid_media: true,
    months_billed: 7,
    first_90_days: false,
    kpi: 'Test Drive Leads',
    platform: 'Google',
    metric_type: 'Value',
    source_used: 'google_custom_conv',
    target: 180,
    perf30: 234,
    perf14: 126,
    base28: 205,
    spend30: 960000,
    spendPrev30: 880000,
    missed3m: 0,
    checked3m: 3,
    daysSinceNewAd: 5,
    risk_level: 'green',
    score: 0,
    sentiment: 1.0,
    platforms: ['google', 'facebook', 'tiktok'],
    reasons: [],
    hasLeadCrm: true,
  },
  {
    client: 'Kiri Learning House',
    industry: 'education',
    sub_industry: 'language_academy',
    pm: 'Narin',
    ad_op_1: 'Ployfon',
    is_paid_media: true,
    months_billed: 2,
    first_90_days: true,
    kpi: 'Cost per Lead',
    platform: 'Facebook',
    metric_type: 'Cost Per',
    source_used: 'ad_daily',
    target: 250,
    perf30: 192,
    perf14: 178,
    base28: 205,
    spend30: 310000,
    spendPrev30: 280000,
    missed3m: 0,
    checked3m: 1,
    daysSinceNewAd: 3,
    risk_level: 'green',
    score: 0,
    sentiment: 1.0,
    platforms: ['facebook', 'google'],
    reasons: [],
    hasLeadCrm: true,
  },
];

function pacingOf(c: SeedClient): number {
  if (c.metric_type === 'Cost Per') {
    return (c.target / c.perf30) * 100;
  }
  return (c.perf30 / c.target) * 100;
}

function deltaOf(c: SeedClient): number {
  return ((c.perf14 - c.base28) / c.base28) * 100;
}

// Mutable in-memory alert store so Acknowledge / Snooze / Resolve / Reopen work live!
const LIVE_ALERTS: AlertRow[] = [
  {
    client: 'Nara Pet Pantry',
    code: 'K2_FIRST90',
    category: 'churn',
    status: 'open',
    severity: 'red',
    first_seen_at: '2026-11-18',
    last_seen_at: AS_OF,
    days_open: 9,
    resolved_at: null,
    summary: 'First-90-day client (month 2) with active KPI/complaint risk',
    detail: { months_billed: 2, p2: true, r1: true },
    owner: 'Kawin',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Kawin',
    industry: 'retail_ecommerce',
  },
  {
    client: 'Nara Pet Pantry',
    code: 'P2',
    category: 'performance',
    status: 'open',
    severity: 'red',
    first_seen_at: '2026-11-12',
    last_seen_at: AS_OF,
    days_open: 15,
    resolved_at: null,
    summary: 'ROAS at 59% of target (1.42× vs 2.40×)',
    detail: { perf_30d: 1.42, target_30d: 2.4, pacing_pct: 59 },
    owner: 'Nicha',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Kawin',
    industry: 'retail_ecommerce',
  },
  {
    client: 'Nara Pet Pantry',
    code: 'R1',
    category: 'complaint',
    status: 'acknowledged',
    severity: 'red',
    first_seen_at: '2026-11-24',
    last_seen_at: AS_OF,
    days_open: 3,
    resolved_at: null,
    summary: 'LINE dissatisfaction score 4/5 — client flagged weak Shopee & Meta ROAS',
    detail: { max_14d: 4, latest_14d: 4 },
    owner: 'Kawin',
    ack_by: 'CEO',
    ack_at: '2026-11-25 14:20',
    ack_note: 'Kawin aligned on 12.12 bundle promo + pausing broad prospecting ad sets',
    snooze_until: null,
    pm: 'Kawin',
    industry: 'retail_ecommerce',
  },
  {
    client: 'Baan Mellow Foods',
    code: 'K1_CHURN',
    category: 'churn',
    status: 'open',
    severity: 'red',
    first_seen_at: '2026-11-05',
    last_seen_at: AS_OF,
    days_open: 22,
    resolved_at: null,
    summary: 'Missed KPI 3 of last 3 months (3 consecutive)',
    detail: { missed_3m: 3, checked_3m: 3 },
    owner: 'Pimdao',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Pimdao',
    industry: 'food_beverage',
  },
  {
    client: 'Baan Mellow Foods',
    code: 'K3_SPEND_DROP',
    category: 'churn',
    status: 'open',
    severity: 'yellow',
    first_seen_at: '2026-11-20',
    last_seen_at: AS_OF,
    days_open: 7,
    resolved_at: null,
    summary: '30d ad spend dropped -41% MoM (฿620,000 → ฿365,000)',
    detail: { mom_pct: -41 },
    owner: 'Pimdao',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Pimdao',
    industry: 'food_beverage',
  },
  {
    client: 'Baan Mellow Foods',
    code: 'C3',
    category: 'creative',
    status: 'open',
    severity: 'red',
    first_seen_at: '2026-11-14',
    last_seen_at: AS_OF,
    days_open: 13,
    resolved_at: null,
    summary: 'No new ad launched for 39 days',
    detail: { days_since_new_ad: 39 },
    owner: 'Lalita',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Pimdao',
    industry: 'food_beverage',
  },
  {
    client: 'Sila Urban Living',
    code: 'K1_CHURN',
    category: 'churn',
    status: 'open',
    severity: 'red',
    first_seen_at: '2026-11-10',
    last_seen_at: AS_OF,
    days_open: 17,
    resolved_at: null,
    summary: 'Missed KPI 2 of last 3 months (2 consecutive)',
    detail: { missed_3m: 2, checked_3m: 3 },
    owner: 'Pimdao',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Pimdao',
    industry: 'real_estate',
  },
  {
    client: 'Sila Urban Living',
    code: 'P1',
    category: 'performance',
    status: 'open',
    severity: 'red',
    first_seen_at: '2026-11-19',
    last_seen_at: AS_OF,
    days_open: 8,
    resolved_at: null,
    summary: 'Cost per Qualified Lead moved +43.1% vs 28d baseline (client_outcome)',
    detail: { delta_pct: 43.1 },
    owner: 'Kanda',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Pimdao',
    industry: 'real_estate',
  },
  {
    client: 'Mali Wellness Clinic',
    code: 'K2_FIRST90',
    category: 'churn',
    status: 'open',
    severity: 'red',
    first_seen_at: '2026-11-21',
    last_seen_at: AS_OF,
    days_open: 6,
    resolved_at: null,
    summary: 'First-90-day client (month 3) with Cost per Booking behind target',
    detail: { months_billed: 3 },
    owner: 'Narin',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Narin',
    industry: 'health_beauty',
  },
  {
    client: 'Sora Craft Market',
    code: 'P2',
    category: 'performance',
    status: 'open',
    severity: 'yellow',
    first_seen_at: '2026-11-22',
    last_seen_at: AS_OF,
    days_open: 5,
    resolved_at: null,
    summary: 'ROAS at 86% of target (2.75× vs 3.20×)',
    detail: { pacing_pct: 86 },
    owner: 'Tarin',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Metha',
    industry: 'retail_ecommerce',
  },
  {
    client: 'Nami Trail Travel',
    code: 'R2_SILENCE',
    category: 'complaint',
    status: 'open',
    severity: 'yellow',
    first_seen_at: '2026-11-23',
    last_seen_at: AS_OF,
    days_open: 4,
    resolved_at: null,
    summary: 'Client sent 4 LINE messages in last 5d with 0 team replies',
    detail: { client_msgs_5d: 4, staff_msgs_5d: 0 },
    owner: 'Narin',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Narin',
    industry: 'travel_hospitality',
  },
  {
    client: 'Padi Cloud Studio',
    code: 'C3',
    category: 'creative',
    status: 'open',
    severity: 'yellow',
    first_seen_at: '2026-11-24',
    last_seen_at: AS_OF,
    days_open: 3,
    resolved_at: null,
    summary: 'No new ad launched for 22 days',
    detail: { days_since_new_ad: 22 },
    owner: 'Sirin',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Narin',
    industry: 'b2b_saas',
  },
  {
    client: 'Pim Home Garden',
    code: 'B1',
    category: 'budget',
    status: 'open',
    severity: 'yellow',
    first_seen_at: '2026-11-23',
    last_seen_at: AS_OF,
    days_open: 4,
    resolved_at: null,
    summary: 'MTD spend at 114% of monthly cap pace (฿214,000 / ฿220,000)',
    detail: { pace_pct: 114 },
    owner: 'Sirin',
    ack_by: null,
    ack_at: null,
    ack_note: null,
    snooze_until: null,
    pm: 'Kawin',
    industry: 'retail_ecommerce',
  },
];

const MOCK_COMPLAINTS: ComplaintItem[] = [
  {
    post_ts: '1795655091.100001',
    post_date: '2026-11-25',
    posted_at: '2026-11-25 08:05',
    client_raw: 'NARA PET PANTRY',
    client: 'Nara Pet Pantry',
    source_type: 'line',
    severity: 'red',
    owners: ['Kawin', 'Nicha'],
    reason:
      'ลูกค้ากังวลเรื่อง ROAS บน Meta และ Shopee ที่ต่ำกว่าเป้า 2.4× ต่อเนื่อง 2 สัปดาห์ และขอให้ทีมทบทวนแผนการใช้งบก่อนแคมเปญ 12.12',
    quote:
      '"Hi @Kawin, ROAS has been under 1.5x for two weeks straight. Should we cut broad prospecting and move budget to retargeting before 12.12?"',
    permalink: 'https://slack.com',
    reply_count: 1,
    pm: 'Kawin',
    risk_level: 'red',
    team_replied: true,
    replies: [
      {
        post_ts: '1795655091.100001',
        reply_ts: '1795658000.100002',
        author_name: 'Kawin (PM)',
        reply_at: '2026-11-25 09:14',
        text: 'Nara Pet Pantry — ปิด 3 ad sets ที่ CPA สูงแล้วครับ และโยก 40% ของงบไปชุด UGC รีวิวสัตว์เลี้ยง + Shopee Mega Bundle เตรียมนัดรีวิวผลวันศุกร์นี้ครับ',
        matched_clients: ['Nara Pet Pantry'],
      },
    ],
  },
  {
    post_ts: '1795655091.100001',
    post_date: '2026-11-25',
    posted_at: '2026-11-25 08:05',
    client_raw: 'SILA URBAN LIVING',
    client: 'Sila Urban Living',
    source_type: 'meeting',
    severity: 'yellow',
    owners: ['Pimdao', 'Kanda'],
    reason:
      '• ต้นทุนต่อ Qualified Lead พุ่งสูงแตะ ฿2,740 จากสัดส่วนสแปมในแชท Facebook ที่เพิ่มขึ้น\n• สัญญารอบปัจจุบันจะสิ้นสุดกลางเดือนหน้า ลูกค้ารอดูผลปรับแคมเปญในสัปดาห์นี้',
    quote:
      'Client Marketing Lead: "ช่วงที่เราเพิ่มงบจัด Event กลายเป็นว่าลีดที่คุยจริงลดลงเกือบ 30% แถมต้นทุนแพงกว่าเดือนที่ไม่มีโปรอีก"',
    permalink: 'https://slack.com',
    reply_count: 1,
    pm: 'Pimdao',
    risk_level: 'red',
    team_replied: true,
    replies: [
      {
        post_ts: '1795655091.100001',
        reply_ts: '1795660100.100003',
        author_name: 'Pimdao (PM)',
        reply_at: '2026-11-25 10:02',
        text: 'Sila Urban Living — ปรับเพิ่มคำถามคัดกรองงบประมาณใน Instant Form และตัด Placement Audience Network ออกแล้วครับ วันนี้เริ่มเห็น Qualified Lead กลับมาดีขึ้น จะส่ง Recap ให้ลูกค้าเย็นพรุ่งนี้ค่ะ',
        matched_clients: ['Sila Urban Living'],
      },
    ],
  },
  {
    post_ts: '1795568691.200001',
    post_date: '2026-11-24',
    posted_at: '2026-11-24 08:04',
    client_raw: 'MALI WELLNESS CLINIC',
    client: 'Mali Wellness Clinic',
    source_type: 'line',
    severity: 'yellow',
    owners: ['Narin', 'Nicha'],
    reason:
      'ลูกค้าแจ้งว่าจำนวนนัดหมายเข้าคลินิกสาขาบางนาลดลงเทียบสัปดาห์ก่อน และขอให้ทีมช่วยดูครีเอทีฟชุดใหม่สำหรับโปรปลายปี',
    quote: '"คุณนรินทร์ ฝากดูคิวจองสาขาบางนาให้หน่อยนะคะ อาทิตย์นี้ทักมาถามราคาแล้วเงียบไปเยอะเลย"',
    permalink: 'https://slack.com',
    reply_count: 0,
    pm: 'Narin',
    risk_level: 'red',
    team_replied: false,
    replies: [],
  },
  {
    post_ts: '1795482291.300001',
    post_date: '2026-11-23',
    posted_at: '2026-11-23 08:06',
    client_raw: 'BAAN MELLOW FOODS',
    client: 'Baan Mellow Foods',
    source_type: 'meeting',
    severity: 'red',
    owners: ['Pimdao', 'Lalita'],
    reason:
      'ยอดขายรวมลดลงหลังลูกค้าปรับราคาสินค้าขึ้น 15% โดยยังใช้ชิ้นงานโฆษณาชุดเดิมมา 39 วัน ทำให้ CTR ลดลงต่อเนื่อง',
    quote: '"ยอดออเดอร์เดือนนี้ดรอปลงชัดเจน ถ้ายังไม่ฟื้นภายในสิ้นเดือนอาจต้องลดงบโฆษณาลงก่อน"',
    permalink: 'https://slack.com',
    reply_count: 0,
    pm: 'Pimdao',
    risk_level: 'red',
    team_replied: false,
    replies: [],
  },
];

const MOCK_KPI_COMMENTS: KpiCommentRow[] = [
  {
    client: 'Nara Pet Pantry',
    ad_op: 'Nicha',
    platform: 'Combo',
    kpi_metric: 'ROAS',
    kpi_level: 'Main KPI',
    comment_this_week:
      'Results: ROAS 14d อยู่ที่ 1.28× ต่ำกว่าเป้า\nIssue: ชุด Prospecting Broad กินงบ 48% แต่ปิดออเดอร์น้อย\nSolution: ปิดชุด Broad ที่ ROAS < 1.2× และเปิดตัววิดีโอ UGC รีวิวสัตว์เลี้ยง 4 ตัวใหม่วันศุกร์นี้',
    comment_last_week: 'Results: เริ่มเห็นยอด Shopee ชะลอหลังจบ 11.11 เตรียมปรับงบเข้าชุด Retargeting',
  },
  {
    client: 'Sila Urban Living',
    ad_op: 'Kanda',
    platform: 'Facebook',
    kpi_metric: 'Cost per Qualified Lead',
    kpi_level: 'Main KPI',
    comment_this_week:
      'Results: CPL Qualified สูงขึ้นเป็น ฿2,740\nIssue: แชทสแปมจาก Placement ข้างนอกเพิ่มขึ้น 30%\nSolution: ปรับใช้ Higher Intent Form + จำกัด Placement เฉพาะ Feed/Reels และส่ง Lead Quality Report ให้ลูกค้าทุกวันพุธ',
    comment_last_week: 'Results: กำลังทดสอบชิ้นงาน Show Unit ใหม่ 3 แนว',
  },
  {
    client: 'Lalin Glow Lab',
    ad_op: 'Lalita',
    platform: 'Facebook',
    kpi_metric: 'Cost per Message',
    kpi_level: 'Main KPI',
    comment_this_week:
      'Results: ต้นทุนต่อแชทลดลงเหลือ ฿112 (ดีกว่าเป้า ฿200 ถึง 44%)\nSolution: ขยายงบ +15% บนคลิป UGC ที่ Hook Rate > 38% เพื่อดันยอดปลายเดือน',
    comment_last_week: 'Results: คลิปรีวิวก่อน-หลังใหม่ทำผลงานดีมาก คุมต้นทุนได้นิ่งทั้งสัปดาห์',
  },
  {
    client: 'Mali Wellness Clinic',
    ad_op: 'Nicha',
    platform: 'Facebook',
    kpi_metric: 'Cost per Booking',
    kpi_level: 'Main KPI',
    comment_this_week:
      'Results: แชทเข้าเยอะขึ้นแต่หลุดหลังแจ้งราคา\nIssue: แอดมินตอบช้าเกิน 1 ชม. คิดเป็น 24% ของแชททั้งหมด\nSolution: แชร์ตาราง Reply Speed vs % Bought จาก LeadCRM ให้คลินิกปรับเวรแอดมินช่วงเย็น',
    comment_last_week: null,
  },
];

function buildHealthRow(c: SeedClient): ClientHealthRow {
  const activeAlerts = LIVE_ALERTS.filter(
    (a) => a.client === c.client && (a.status === 'open' || a.status === 'acknowledged'),
  );
  const redAlerts = activeAlerts.filter((a) => a.severity === 'red');
  const unacked = activeAlerts.filter((a) => a.status === 'open');
  const worst = [...activeAlerts].sort((a, b) => (a.severity === 'red' ? 0 : 1) - (b.severity === 'red' ? 0 : 1) || b.days_open - a.days_open)[0];
  const mom = c.spendPrev30 > 0 ? ((c.spend30 - c.spendPrev30) / c.spendPrev30) * 100 : null;
  const risk_level: 'red' | 'yellow' | 'green' =
    redAlerts.length > 0 ? 'red' : activeAlerts.length > 0 ? 'yellow' : 'green';

  return {
    as_of_date: AS_OF,
    client: c.client,
    industry: c.industry,
    sub_industry: c.sub_industry,
    pm: c.pm,
    ad_op_1: c.ad_op_1,
    ad_op_2: null,
    is_paid_media: c.is_paid_media,
    months_billed: c.months_billed,
    first_90_days: c.first_90_days,
    primary_tracker_row: `${c.ad_op_1}-${10 + SEED_CLIENTS.indexOf(c)}`,
    primary_kpi_metric: c.kpi,
    primary_platform: c.platform,
    primary_metric_type: c.metric_type,
    primary_source_used: c.source_used,
    primary_target_30d: c.target,
    primary_perf_30d: c.perf30,
    primary_perf_14d: c.perf14,
    primary_perf_base28: c.base28,
    primary_delta_pct: Number(deltaOf(c).toFixed(1)),
    primary_pacing_pct: Number(pacingOf(c).toFixed(1)),
    primary_data_asof: AS_OF,
    kpi_months_checked_3m: c.checked3m,
    kpi_months_missed_3m: c.missed3m,
    kpi_consecutive_miss_months: c.missed3m,
    spend_30d_thb: c.spend30,
    spend_prev30d_thb: c.spendPrev30,
    spend_mom_pct: mom != null ? Number(mom.toFixed(1)) : null,
    budget_monthly_limit: Math.round((c.spend30 * 1.05) / 1000) * 1000,
    budget_mtd_spend: Math.round(c.spend30 * 0.88),
    budget_pace_pct: c.client === 'Pim Home Garden' ? 114 : 96,
    days_since_new_ad: c.daysSinceNewAd,
    last_line_day: '2026-11-25',
    last_client_line_day: '2026-11-25',
    last_staff_line_day: c.client === 'Nami Trail Travel' ? '2026-11-19' : '2026-11-25',
    client_msgs_14d: 34 + SEED_CLIENTS.indexOf(c) * 7,
    staff_msgs_14d: c.client === 'Nami Trail Travel' ? 6 : 28 + SEED_CLIENTS.indexOf(c) * 5,
    line_sentiment_max_14d: c.sentiment,
    line_sentiment_latest_14d: c.sentiment,
    risk_level,
    churn_risk_score: activeAlerts.length === 0 ? 0 : c.score,
    active_alert_count: activeAlerts.length,
    red_alert_count: redAlerts.length,
    unacked_alert_count: unacked.length,
    worst_alert_code: worst?.code ?? null,
    worst_alert_days_open: worst?.days_open ?? 0,
    risk_reasons: activeAlerts.length > 0 ? c.reasons : [],
    has_logo: false,
  };
}

function buildSparkline(c: SeedClient, idx: number): number[] {
  const rng = seededRng(idx * 131 + 17);
  const dailyBase = c.spend30 / 30;
  return Array.from({ length: 30 }, (_, d) => {
    const trend = 1 + ((c.spend30 - c.spendPrev30) / Math.max(c.spendPrev30, 1)) * (d / 30) * 0.5;
    return Math.round(dailyBase * trend * (0.78 + rng() * 0.44));
  });
}

function buildKpiSparkline(c: SeedClient, idx: number): number[] {
  const rng = seededRng(idx * 97 + 13);
  const pts: number[] = [];
  for (let i = 89; i >= 0; i--) {
    const t = (89 - i) / 89;
    const drift = c.base28 + (c.perf14 - c.base28) * t;
    rng(); // keep RNG phase aligned with getClientDetail
    const rolling7 = Number((drift * (0.94 + rng() * 0.12)).toFixed(2));
    rng();
    if (c.metric_type !== 'ROAS' && c.metric_type !== 'Cost Per') {
      // value type uses noise already consumed above
    }
    pts.push(i === 0 ? c.perf14 : rolling7);
  }
  return pts.slice(-30);
}

function findSeed(name: string): SeedClient {
  return (
    SEED_CLIENTS.find((c) => c.client.toLowerCase() === name.toLowerCase()) ?? SEED_CLIENTS[0]
  );
}

const THAI_PROVINCES: [string, number][] = [
  ['Bangkok', 0.34],
  ['Nonthaburi', 0.08],
  ['Chiang Mai', 0.075],
  ['Chon Buri', 0.07],
  ['Samut Prakan', 0.06],
  ['Pathum Thani', 0.05],
  ['Phuket', 0.045],
  ['Khon Kaen', 0.04],
  ['Nakhon Ratchasima', 0.038],
  ['Songkhla', 0.035],
  ['Rayong', 0.03],
  ['Surat Thani', 0.027],
  ['Nakhon Pathom', 0.025],
  ['Udon Thani', 0.022],
  ['Chiang Rai', 0.02],
  ['Ubon Ratchathani', 0.018],
];

export const mockApi = {
  async getOverview(): Promise<OverviewResponse> {
    const rows = SEED_CLIENTS.map(buildHealthRow);
    const pmMap = new Map<string, PmScorecardRow>();
    for (const r of rows) {
      const pm = r.pm || 'Unassigned';
      const cur = pmMap.get(pm) ?? {
        pm,
        total_clients: 0,
        red_count: 0,
        yellow_count: 0,
        green_count: 0,
        first_90_count: 0,
        unacked_alerts: 0,
        spend_30d_thb: 0,
        avg_risk_score: 0,
      };
      cur.total_clients += 1;
      if (r.risk_level === 'red') cur.red_count += 1;
      else if (r.risk_level === 'yellow') cur.yellow_count += 1;
      else cur.green_count += 1;
      if (r.first_90_days) cur.first_90_count += 1;
      cur.unacked_alerts += r.unacked_alert_count;
      cur.spend_30d_thb += r.spend_30d_thb ?? 0;
      cur.avg_risk_score += r.churn_risk_score;
      pmMap.set(pm, cur);
    }
    const pm_scorecard = Array.from(pmMap.values())
      .map((p) => ({ ...p, avg_risk_score: Number((p.avg_risk_score / p.total_clients).toFixed(1)) }))
      .sort((a, b) => b.red_count - a.red_count || b.avg_risk_score - a.avg_risk_score);

    const activeAlerts = LIVE_ALERTS.filter((a) => a.status === 'open' || a.status === 'acknowledged');
    const brMap = new Map<string, AlertCategoryCount>();
    for (const a of activeAlerts) {
      const k = `${a.code}|${a.severity}`;
      const cur = brMap.get(k) ?? {
        code: a.code,
        category: a.category,
        severity: a.severity,
        open_count: 0,
        acked_count: 0,
      };
      if (a.status === 'open') cur.open_count += 1;
      else cur.acked_count += 1;
      brMap.set(k, cur);
    }

    const top_risks = [...rows]
      .filter((r) => r.risk_level !== 'green')
      .sort((a, b) => (a.risk_level === 'red' ? 0 : 1) - (b.risk_level === 'red' ? 0 : 1) || b.churn_risk_score - a.churn_risk_score);

    const recent_alerts = [...activeAlerts].sort(
      (a, b) =>
        (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) ||
        (a.severity === 'red' ? 0 : 1) - (b.severity === 'red' ? 0 : 1) ||
        b.days_open - a.days_open,
    );

    return {
      as_of_date: AS_OF,
      total_active: rows.length,
      paid_media_count: rows.filter((r) => r.is_paid_media).length,
      red_count: rows.filter((r) => r.risk_level === 'red').length,
      yellow_count: rows.filter((r) => r.risk_level === 'yellow').length,
      green_count: rows.filter((r) => r.risk_level === 'green').length,
      first_90_total: rows.filter((r) => r.first_90_days).length,
      first_90_at_risk: rows.filter((r) => r.first_90_days && r.risk_level !== 'green').length,
      repeat_miss_count: rows.filter((r) => r.kpi_months_missed_3m >= 2).length,
      total_open_alerts: activeAlerts.length,
      total_red_alerts: activeAlerts.filter((a) => a.severity === 'red').length,
      total_unacked_alerts: activeAlerts.filter((a) => a.status === 'open').length,
      total_spend_30d_thb: rows.reduce((s, r) => s + (r.spend_30d_thb ?? 0), 0),
      pm_scorecard,
      alert_breakdown: Array.from(brMap.values()).sort(
        (a, b) => (a.severity === 'red' ? 0 : 1) - (b.severity === 'red' ? 0 : 1) || b.open_count - a.open_count,
      ),
      top_risks,
      recent_alerts,
    };
  },

  async listClients(params?: { pm?: string; risk?: string; q?: string; paid_only?: boolean }): Promise<ClientListItem[]> {
    const items = SEED_CLIENTS.map((c, idx) => ({
      ...buildHealthRow(c),
      sparkline: buildSparkline(c, idx),
      kpi_sparkline: buildKpiSparkline(c, idx),
    }));
    const q = (params?.q || '').trim().toLowerCase();
    return items
      .filter((c) => {
        if (params?.pm && params.pm !== 'all' && (c.pm || '') !== params.pm) return false;
        if (params?.risk && params.risk !== 'all' && c.risk_level !== params.risk) return false;
        if (params?.paid_only && !c.is_paid_media) return false;
        if (q && !c.client.toLowerCase().includes(q) && !(c.industry || '').toLowerCase().includes(q)) return false;
        return true;
      })
      .sort(
        (a, b) =>
          (a.risk_level === 'red' ? 0 : a.risk_level === 'yellow' ? 1 : 2) -
            (b.risk_level === 'red' ? 0 : b.risk_level === 'yellow' ? 1 : 2) ||
          b.churn_risk_score - a.churn_risk_score,
      );
  },

  async getClientDetail(clientName: string): Promise<ClientDetailResponse> {
    const c = findSeed(clientName);
    const idx = SEED_CLIENTS.indexOf(c);
    const rng = seededRng(idx * 97 + 13);
    const health = buildHealthRow(c);

    // 90-day daily rolling KPI series
    const primary_kpi_series: DailyKpiPoint[] = [];
    const dailySpendAvg = c.spend30 / 30;
    for (let i = 89; i >= 0; i--) {
      const t = (89 - i) / 89;
      const drift = c.base28 + (c.perf14 - c.base28) * t;
      const noise = 0.88 + rng() * 0.24;
      const rolling7 = Number((drift * (0.94 + rng() * 0.12)).toFixed(2));
      const spend = Math.round(dailySpendAvg * (0.8 + rng() * 0.4));
      const value =
        c.metric_type === 'ROAS'
          ? Math.round(spend * rolling7)
          : c.metric_type === 'Cost Per'
            ? Math.max(1, Math.round(spend / Math.max(rolling7, 1)))
            : Math.round((c.perf30 / 30) * noise * 10) / 10;
      primary_kpi_series.push({
        day: isoDateDaysAgo(i),
        spend,
        value,
        perf: Number((rolling7 * noise).toFixed(2)),
        rolling7: i === 0 ? c.perf14 : rolling7,
      });
    }

    // 84-day daily spend across channels
    const weights = c.platforms.map((_, j) => Math.max(0.12, 0.55 - j * 0.14));
    const wSum = weights.reduce((a, b) => a + b, 0);
    const shares = weights.map((w) => w / wSum);

    const daily_spend: DailySpendPlatformRow[] = [];
    for (let i = 83; i >= 0; i--) {
      const day = isoDateDaysAgo(i);
      c.platforms.forEach((pl, j) => {
        const spend_thb = Math.round(dailySpendAvg * shares[j] * (0.75 + rng() * 0.5));
        const impressions = Math.round(spend_thb * (14 + rng() * 10));
        const clicks = Math.round(impressions * (0.011 + rng() * 0.015));
        const results = Math.max(1, Math.round(spend_thb / (c.metric_type === 'Cost Per' ? c.perf30 : 280)));
        const revenue = c.metric_type === 'ROAS' ? Math.round(spend_thb * c.perf30 * (0.8 + rng() * 0.4)) : 0;
        daily_spend.push({ day, platform: pl, spend_thb, impressions, clicks, results, revenue });
      });
    }

    // Campaigns + Ad Hierarchy
    const campNamesByPlat: Record<string, string[]> = {
      facebook: ['Prospecting – Broad UGC', 'Retargeting – 30D Engagers', 'Advantage+ Conversion Scale', 'Promo – 12.12 Teaser'],
      google: ['Brand Search – Exact', 'Performance Max – Best Sellers', 'Generic High-Intent Search'],
      tiktok: ['Spark Ads – Top Creators', 'In-Feed Conversion Scale'],
      tiktok_gmv_max: ['TikTok Shop GMV Max – Hero SKU', 'TikTok Shop Live Boost'],
      shopee: ['Shopee Mega Campaign 12.12', 'Shopee Search Always-On'],
      lazada: ['Lazada Sponsored Discovery', 'Lazada Brand Store Push'],
    };

    const campaigns_30d: CampaignRow[] = [];
    const ad_hierarchy_30d: AdHierarchyRow[] = [];
    const adSets = ['Broad 25–44 BKK', 'Lookalike 1% Purchasers', 'Interest – Category Core'];
    const adSuffixes = ['UGC Video 15s v1', 'Carousel Best Sellers v2', 'Static Promo Offer v1'];

    c.platforms.forEach((pl, j) => {
      const names = campNamesByPlat[pl] ?? ['Always-On Conversion'];
      names.forEach((cname, ci) => {
        const sp = Math.round((c.spend30 * shares[j]) / names.length * (0.75 + rng() * 0.5));
        const imp = Math.round(sp * (15 + rng() * 12));
        const clk = Math.round(imp * (0.012 + rng() * 0.018));
        const purch = c.metric_type === 'ROAS' ? Math.max(1, Math.round((sp * c.perf30) / 890)) : 0;
        const msgs = c.metric_type !== 'ROAS' ? Math.max(2, Math.round(sp / Math.max(c.perf30, 80))) : Math.round(sp / 450);
        const rev = c.metric_type === 'ROAS' ? Math.round(sp * c.perf30 * (0.75 + rng() * 0.55)) : 0;
        const active_recent = !(ci === names.length - 1 && rng() < 0.35);
        campaigns_30d.push({
          platform: pl,
          campaign_name: cname,
          spend_thb: sp,
          impressions: imp,
          clicks: clk,
          messages: msgs,
          leads: Math.round(msgs * 0.35),
          conversions: purch || msgs,
          purchases: purch,
          purchase_value: rev,
          last_day: active_recent ? AS_OF : isoDateDaysAgo(8),
          active_recent,
        });

        adSets.slice(0, 2).forEach((aset) => {
          adSuffixes.slice(0, 2).forEach((adn) => {
            const asp = Math.round(sp / 4);
            const aimp = Math.round(imp / 4);
            const aclk = Math.round(clk / 4);
            ad_hierarchy_30d.push({
              platform: pl,
              campaign_name: cname,
              ad_set: aset,
              ad_name: `${cname.split('–')[0].trim()} · ${adn}`,
              spend: asp,
              impressions: aimp,
              clicks: aclk,
              messages: Math.round(msgs / 4),
              leads: Math.round(msgs / 10),
              conversions: Math.round((purch || msgs) / 4),
              purchases: Math.round(purch / 4),
              purchase_value: Math.round(rev / 4),
              last_day: active_recent ? AS_OF : isoDateDaysAgo(8),
              active_recent,
            });
          });
        });
      });
    });

    campaigns_30d.sort((a, b) => b.spend_thb - a.spend_thb);

    const kpis: KpiPerfRow[] = [
      {
        tracker_row: health.primary_tracker_row || 'Row-1',
        kpi_level: 'Main KPI',
        platform: c.platform,
        kpi_metric: c.kpi,
        metric_type: c.metric_type,
        source_kind: c.source_used,
        source_used: c.source_used,
        target_30d: c.target,
        spend_14d: Math.round(c.spend30 * 0.47),
        value_14d: Math.round(c.spend30 * 0.47 * (c.metric_type === 'ROAS' ? c.perf14 : 1 / Math.max(c.perf14, 1))),
        perf_14d: c.perf14,
        spend_base28: Math.round(c.spendPrev30 * 0.93),
        value_base28: null,
        perf_base28: c.base28,
        spend_30d: c.spend30,
        value_30d: null,
        perf_30d: c.perf30,
        sheet_perf_30d: c.perf30,
        delta_14d_pct: health.primary_delta_pct,
        pacing_30d_pct: health.primary_pacing_pct,
        data_asof: AS_OF,
      },
      {
        tracker_row: `${c.ad_op_1}-sub-1`,
        kpi_level: 'Sub KPI',
        platform: 'Facebook',
        kpi_metric: 'CTR %',
        metric_type: 'Value',
        source_kind: 'platform_auto',
        source_used: 'ad_daily',
        target_30d: 1.8,
        spend_14d: Math.round(c.spend30 * 0.25),
        value_14d: null,
        perf_14d: 2.14,
        spend_base28: null,
        value_base28: null,
        perf_base28: 1.92,
        spend_30d: Math.round(c.spend30 * 0.52),
        value_30d: null,
        perf_30d: 2.05,
        sheet_perf_30d: 2.05,
        delta_14d_pct: 11.5,
        pacing_30d_pct: 113.9,
        data_asof: AS_OF,
      },
    ];

    const line_daily: LineDailyRow[] = Array.from({ length: 30 }, (_, i) => {
      const cli = Math.round(rng() * 14);
      const stf = c.client === 'Nami Trail Travel' && i >= 25 ? 0 : Math.round(cli * (0.55 + rng() * 0.5));
      return {
        day: isoDateDaysAgo(29 - i),
        client_messages: cli,
        staff_messages: stf,
        total_messages: cli + stf,
        sentiment_max: i === 28 && c.sentiment && c.sentiment >= 3 ? c.sentiment : 1.0,
      };
    });

    const kpi_history: KpiMonthHistoryRow[] = [
      { month: '2026-10', category: 'Main KPI', person: c.ad_op_1, kpi_met: c.missed3m === 0 },
      { month: '2026-09', category: 'Main KPI', person: c.ad_op_1, kpi_met: c.missed3m < 2 },
      { month: '2026-08', category: 'Main KPI', person: c.ad_op_1, kpi_met: c.missed3m < 3 },
      { month: '2026-07', category: 'Main KPI', person: c.ad_op_1, kpi_met: true },
    ];

    const lead_crm: LeadCrmSummaryRow[] = c.hasLeadCrm
      ? [
          { dimension: 'lead_stage', label: 'consideration', conversations_30d: 840, conversations_7d: 210 },
          { dimension: 'lead_stage', label: 'intent', conversations_30d: 312, conversations_7d: 88 },
          { dimension: 'lead_stage', label: 'purchase', conversations_30d: 96, conversations_7d: 27 },
        ]
      : [];

    return {
      health,
      roster: {
        pm: c.pm,
        ad_op_1: c.ad_op_1,
        ad_op_2: null,
        pl1_ao: c.ad_op_1,
        pl2_ae: c.pm,
        creative_1: 'Mint (Creative)',
        graphic_1: 'Beam (Graphic)',
        copy_1: 'Jane (Copy)',
        seo_1: null,
        effort: c.spend30 >= 700000 ? 'S' : 'M',
        ad_spending_type: 'Agency Managed',
      },
      kpis,
      primary_kpi_series,
      primary_kpi_series_source: c.source_used,
      daily_spend,
      campaigns_30d,
      ad_hierarchy_30d,
      line_daily,
      kpi_history,
      lead_crm,
      alerts: LIVE_ALERTS.filter((a) => a.client === c.client),
      complaints: MOCK_COMPLAINTS.filter((m) => m.client === c.client),
      kpi_comments: MOCK_KPI_COMMENTS.filter((k) => k.client === c.client),
    };
  },

  async getClientAudiences(clientName: string, days = 30): Promise<ClientAudiencesResponse> {
    const c = findSeed(clientName);
    const rng = seededRng(SEED_CLIENTS.indexOf(c) * 43 + days);
    const scale = days / 30;
    const ages = ['18-24', '25-34', '35-44', '45-54', '55-64', '65+'];
    const ageWeights = [0.11, 0.34, 0.31, 0.14, 0.07, 0.03];
    const genders = [
      ['female', 0.66],
      ['male', 0.32],
      ['unknown', 0.02],
    ] as const;

    const age_gender: AgeGenderRow[] = [];
    ages.forEach((age, ai) => {
      genders.forEach(([gender, gw]) => {
        const base = Math.round(3200 * scale * ageWeights[ai] * gw * (0.85 + rng() * 0.3));
        age_gender.push({
          platform: 'facebook',
          age,
          gender,
          link_clicks: Math.round(base * 2.4),
          messages: Math.round(base * 0.45),
          leads: Math.round(base * 0.14),
          installs: 0,
          purchases: Math.round(base * 0.08),
          video_views: Math.round(base * 6.2),
          thruplays: Math.round(base * 1.9),
        });
      });
    });

    const provinces: ProvinceRow[] = THAI_PROVINCES.map(([region, share]) => {
      const imp = Math.round(1_200_000 * scale * share * (0.85 + rng() * 0.3));
      const clicks = Math.round(imp * (0.014 + rng() * 0.008));
      return {
        platform: 'facebook',
        region,
        impressions: imp,
        link_clicks: clicks,
        messages: Math.round(clicks * (0.12 + rng() * 0.08)),
        purchases: Math.round(clicks * (0.025 + rng() * 0.02)),
        video_views: Math.round(imp * 0.28),
        thruplays: Math.round(imp * 0.09),
      };
    });

    const adset_audiences: AdsetAudienceRow[] = [
      { adset_name: 'Broad 25–44 · All Thailand', audience_type: 'broad', kinds: ['age_gender_only'], interest_count: 0, lifetime_spend: Math.round(c.spend30 * 1.8) },
      { adset_name: 'Interest – Category & Competitors', audience_type: 'interest', kinds: ['interests', 'behaviors'], interest_count: 14, lifetime_spend: Math.round(c.spend30 * 1.25) },
      { adset_name: 'Lookalike 1% Past Buyers', audience_type: 'lookalike', kinds: ['lookalike_1pct'], interest_count: 0, lifetime_spend: Math.round(c.spend30 * 0.72) },
      { adset_name: 'Retargeting – IG/FB Engagers 30D', audience_type: 'retargeting', kinds: ['custom_audience_engagement'], interest_count: 0, lifetime_spend: Math.round(c.spend30 * 0.48) },
    ];

    return {
      client: c.client,
      days,
      as_of_date: AS_OF,
      age_gender,
      provinces,
      adset_audiences,
    };
  },

  async getClientCreatives(clientName: string, days = 30): Promise<ClientCreativesResponse> {
    const c = findSeed(clientName);
    const rng = seededRng(SEED_CLIENTS.indexOf(c) * 61 + days);
    const templates = [
      { name: 'UGC Review – Real Customer Story 15s', stage: 'problem_aware', pillar: 'ugc', traits: ['real_voice', 'before_after', 'thai_subtitle'], bg: '#EFF3FE', accent: '#1D48F3', tag: 'UGC 15s', cta: 'Send Message', title: 'ทำไมลูกค้า 92% กลับมาซื้อซ้ำ?' },
      { name: 'Hero Product Demo – 3 Key Benefits', stage: 'product_aware', pillar: 'product', traits: ['product_closeup', 'benefit_bullets'], bg: '#E6F1EA', accent: '#286343', tag: 'DEMO', cta: 'Shop Now', title: 'เทียบชัดๆ 3 จุดต่างที่คุ้มกว่า' },
      { name: '12.12 Flash Offer – Bundle Save 30%', stage: 'most_aware', pillar: 'promo', traits: ['price_anchor', 'urgency_badge', 'free_shipping'], bg: '#FFF3DC', accent: '#A15C00', tag: 'PROMO', cta: 'Shop Now', title: 'โปรส่งท้ายปี ซื้อคู่ประหยัด 30%' },
      { name: 'Educational – 5 Mistakes to Avoid', stage: 'unaware', pillar: 'educational', traits: ['hook_question', 'expert_tip'], bg: '#f2f3ef', accent: '#454b46', tag: 'EDU', cta: 'Learn More', title: '5 ข้อผิดพลาดที่คนส่วนใหญ่ไม่รู้' },
      { name: 'Doctor / Founder Testimonial Reel', stage: 'solution_aware', pillar: 'testimonial', traits: ['authority_proof', 'talking_head'], bg: '#FDECEC', accent: '#B00000', tag: 'TRUST', cta: 'Book Now', title: 'รีวิวจริงจากผู้ใช้งานมากกว่า 5,000 ราย' },
      { name: 'Carousel – Top 5 Best Sellers', stage: 'product_aware', pillar: 'product', traits: ['carousel_cards', 'social_proof'], bg: '#EFF3FE', accent: '#0866FF', tag: 'CAROUSEL', cta: 'Shop Now', title: 'รวม 5 ตัวท็อปขายดีประจำเดือน' },
      { name: 'Retargeting – Free Consult Voucher', stage: 'most_aware', pillar: 'promo', traits: ['direct_offer', 'limited_slots'], bg: '#FFF3DC', accent: '#F29D12', tag: 'RETARGET', cta: 'Send Message', title: 'สิทธิ์ปรึกษาฟรีเฉพาะสัปดาห์นี้' },
      { name: 'Creator Unboxing – First Impression', stage: 'solution_aware', pillar: 'ugc', traits: ['unboxing', 'fast_cuts', 'creator_face'], bg: '#E6F1EA', accent: '#2F8A57', tag: 'CREATOR', cta: 'Learn More', title: 'แกะกล่องลองใช้จริง 7 วันเป็นยังไง?' },
    ];

    const scale = days / 30;
    const items: CreativeItemRow[] = templates.map((t, i) => {
      const spend = Math.round(((c.spend30 * scale) / templates.length) * (1.7 - i * 0.14) * (0.85 + rng() * 0.3));
      const impressions = Math.round(spend * (16 + rng() * 10));
      const clicks = Math.round(impressions * (0.012 + rng() * 0.022));
      const video_3s = i % 3 === 2 ? 0 : Math.round(impressions * (0.24 + rng() * 0.2));
      const thruplays = video_3s > 0 ? Math.round(video_3s * (0.28 + rng() * 0.25)) : 0;
      const purchases = c.metric_type === 'ROAS' ? Math.max(1, Math.round((spend * c.perf30) / 880)) : 0;
      const messages = Math.max(2, Math.round(spend / Math.max(c.perf30, 95)));
      return {
        platform: i % 4 === 3 ? 'tiktok' : 'facebook',
        campaign_name: i < 3 ? 'Prospecting – Broad UGC' : i < 6 ? 'Advantage+ Conversion Scale' : 'Retargeting – 30D Engagers',
        ad_name: `${c.client.split(' ')[0]} · ${t.name}`,
        spend,
        impressions,
        clicks,
        link_clicks: Math.round(clicks * 0.72),
        messages,
        leads: Math.round(messages * 0.3),
        installs: 0,
        purchases,
        purchase_value: c.metric_type === 'ROAS' ? Math.round(spend * c.perf30 * (0.8 + rng() * 0.45)) : 0,
        conversions: purchases || messages,
        video_3s,
        thruplays,
        first_day: isoDateDaysAgo(Math.min(days, 6 + i * 5)),
        last_day: i === templates.length - 1 ? isoDateDaysAgo(6) : AS_OF,
        active_days: Math.max(4, Math.min(days, 8 + i * 3)),
        active_recent: i !== templates.length - 1,
        thumb: makeMockThumb(t.name, t.bg, t.accent, t.tag),
        stage: t.stage,
        pillar: t.pillar,
        traits: t.traits,
        why: `Strong ${t.pillar} angle targeting ${t.stage.replace('_', ' ')} buyers with clear visual hook.`,
        copy_title: t.title,
        copy_body: `${t.title}\nโปรโมชันพิเศษสำหรับลูกค้าใหม่ ทักแชทรับคำแนะนำฟรีและส่วนลดทันทีวันนี้!`,
        copy_cta: t.cta,
      };
    });

    items.sort((a, b) => b.spend - a.spend);
    return {
      client: c.client,
      days,
      as_of_date: AS_OF,
      total_spend: items.reduce((s, x) => s + x.spend, 0),
      total_ads: items.length,
      tagged_ads: items.length,
      thumb_ads: items.length,
      items,
    };
  },

  async getClientMessages(clientName: string, days = 30): Promise<ClientMessagesResponse> {
    const c = findSeed(clientName);
    const rng = seededRng(SEED_CLIENTS.indexOf(c) * 83 + days);
    const scale = days / 30;

    const daily: DailyMessageRow[] = Array.from({ length: Math.min(days, 60) }, (_, i) => {
      const ad_messages = Math.round((75 + rng() * 55) * (c.spend30 / 500000));
      const crm_chats = c.hasLeadCrm ? Math.round(ad_messages * (0.85 + rng() * 0.2)) : 0;
      return {
        day: isoDateDaysAgo(Math.min(days, 60) - 1 - i),
        ad_messages,
        ad_leads: Math.round(ad_messages * 0.25),
        crm_chats,
        crm_bought: Math.round(crm_chats * 0.055),
        form_submissions: Math.round(rng() * 8),
      };
    });

    const totalChats = daily.reduce((s, d) => s + d.crm_chats, 0);
    const dimensions: CrmDimensionRow[] = c.hasLeadCrm
      ? [
          { dimension: 'lead_stage', label: 'awareness', conversations: Math.round(totalChats * 0.34) },
          { dimension: 'lead_stage', label: 'consideration', conversations: Math.round(totalChats * 0.36) },
          { dimension: 'lead_stage', label: 'intent', conversations: Math.round(totalChats * 0.22) },
          { dimension: 'lead_stage', label: 'purchase', conversations: Math.round(totalChats * 0.08) },
          { dimension: 'lead_quality', label: 'genuine', conversations: Math.round(totalChats * 0.68) },
          { dimension: 'lead_quality', label: 'low_quality', conversations: Math.round(totalChats * 0.23) },
          { dimension: 'lead_quality', label: 'spam', conversations: Math.round(totalChats * 0.09) },
          { dimension: 'price_given', label: 'yes', conversations: Math.round(totalChats * 0.74) },
          { dimension: 'reply_time', label: 'under 5 sec', conversations: Math.round(totalChats * 0.14) },
          { dimension: 'reply_time', label: '5-60 sec', conversations: Math.round(totalChats * 0.22) },
          { dimension: 'reply_time', label: '1-5 min', conversations: Math.round(totalChats * 0.28) },
          { dimension: 'reply_time', label: '5-60 min', conversations: Math.round(totalChats * 0.19) },
          { dimension: 'reply_time', label: 'over 1 hour', conversations: Math.round(totalChats * 0.11) },
          { dimension: 'reply_time', label: 'no reply', conversations: Math.round(totalChats * 0.06) },
          { dimension: 'reply_bought', label: 'under 5 sec', conversations: Math.round(totalChats * 0.14 * 0.11) },
          { dimension: 'reply_bought', label: '5-60 sec', conversations: Math.round(totalChats * 0.22 * 0.1) },
          { dimension: 'reply_bought', label: '1-5 min', conversations: Math.round(totalChats * 0.28 * 0.08) },
          { dimension: 'reply_bought', label: '5-60 min', conversations: Math.round(totalChats * 0.19 * 0.05) },
          { dimension: 'reply_bought', label: 'over 1 hour', conversations: Math.round(totalChats * 0.11 * 0.02) },
          { dimension: 'reply_bought', label: 'no reply', conversations: 0 },
          { dimension: 'blocker', label: 'silent_after_price', conversations: Math.round(280 * scale) },
          { dimension: 'blocker', label: 'price_comparison', conversations: Math.round(165 * scale) },
          { dimension: 'blocker', label: 'slow_admin_reply', conversations: Math.round(112 * scale) },
          { dimension: 'blocker', label: 'out_of_area', conversations: Math.round(74 * scale) },
          { dimension: 'blocker', label: 'needs_family_consent', conversations: Math.round(58 * scale) },
          { dimension: 'blocker_bought', label: 'price_comparison', conversations: Math.round(19 * scale) },
          { dimension: 'blocker_bought', label: 'needs_family_consent', conversations: Math.round(8 * scale) },
          { dimension: 'buying_signal_group', label: 'ถามแล้วหาย', conversations: Math.round(totalChats * 0.38) },
          { dimension: 'buying_signal_group', label: 'สนใจสูง/กำลังคุย', conversations: Math.round(totalChats * 0.31) },
          { dimension: 'buying_signal_group', label: 'พร้อมซื้อ', conversations: Math.round(totalChats * 0.18) },
          { dimension: 'buying_signal_group', label: 'พร้อมจอง', conversations: Math.round(totalChats * 0.09) },
          { dimension: 'buying_signal_group', label: 'นอกเขตบริการ', conversations: Math.round(totalChats * 0.04) },
          { dimension: 'concern', label: 'pricing_and_promo', conversations: Math.round(310 * scale) },
          { dimension: 'concern', label: 'shipping_and_cod', conversations: Math.round(190 * scale) },
          { dimension: 'concern', label: 'branch_location', conversations: Math.round(135 * scale) },
          { dimension: 'concern', label: 'warranty_and_aftercare', conversations: Math.round(92 * scale) },
          { dimension: 'concern', label: 'installment_options', conversations: Math.round(64 * scale) },
        ]
      : [];

    const forms: FormCampaignRow[] = [
      { campaign: 'Prospecting – Higher Intent Form', submissions: Math.round(64 * scale) },
      { campaign: 'Retargeting – Free Consult Form', submissions: Math.round(31 * scale) },
    ];

    const line_daily: LineDailyRow[] = Array.from({ length: Math.min(days, 30) }, (_, i) => {
      const cli = Math.round(rng() * 14);
      const stf = Math.round(cli * (0.6 + rng() * 0.45));
      return {
        day: isoDateDaysAgo(Math.min(days, 30) - 1 - i),
        client_messages: cli,
        staff_messages: stf,
        total_messages: cli + stf,
        sentiment_max: i === 27 && c.sentiment && c.sentiment >= 3 ? c.sentiment : 1.0,
      };
    });

    return {
      client: c.client,
      days,
      as_of_date: AS_OF,
      has_lead_crm: c.hasLeadCrm,
      total_ad_messages: daily.reduce((s, d) => s + d.ad_messages, 0),
      total_ad_leads: daily.reduce((s, d) => s + d.ad_leads, 0),
      total_form_submissions: forms.reduce((s, f) => s + f.submissions, 0),
      daily,
      dimensions,
      forms,
      line_daily,
    };
  },

  async listAlerts(params?: { status?: string; severity?: string; category?: string; owner?: string }): Promise<AlertRow[]> {
    const mode = params?.status || 'active';
    return LIVE_ALERTS.filter((a) => {
      if (mode === 'active' && a.status !== 'open' && a.status !== 'acknowledged') return false;
      if (mode !== 'active' && mode !== 'all' && a.status !== mode) return false;
      if (params?.severity && params.severity !== 'all' && a.severity !== params.severity) return false;
      if (params?.category && params.category !== 'all' && a.category !== params.category) return false;
      if (params?.owner && params.owner !== 'all' && (a.owner || a.pm) !== params.owner) return false;
      return true;
    }).map((a) => ({ ...a }));
  },

  async ackAlert(client: string, code: string, actor: string, note?: string): Promise<AlertRow> {
    const a = LIVE_ALERTS.find((x) => x.client === client && x.code === code);
    if (!a) throw new Error('Alert not found');
    a.status = 'acknowledged';
    a.ack_by = actor;
    a.ack_at = '2026-11-27 10:25';
    a.ack_note = note || a.ack_note;
    a.snooze_until = null;
    return { ...a };
  },

  async snoozeAlert(client: string, code: string, actor: string, snoozeDays = 7, note?: string): Promise<AlertRow> {
    const a = LIVE_ALERTS.find((x) => x.client === client && x.code === code);
    if (!a) throw new Error('Alert not found');
    a.status = 'snoozed';
    a.ack_by = actor;
    a.ack_at = '2026-11-27 10:25';
    a.ack_note = note || a.ack_note;
    a.snooze_until = isoDateDaysAgo(-snoozeDays);
    return { ...a };
  },

  async resolveAlert(client: string, code: string, actor: string, note?: string): Promise<AlertRow> {
    const a = LIVE_ALERTS.find((x) => x.client === client && x.code === code);
    if (!a) throw new Error('Alert not found');
    a.status = 'resolved';
    a.resolved_at = AS_OF;
    a.ack_by = actor;
    a.ack_at = '2026-11-27 10:25';
    a.ack_note = note || a.ack_note;
    return { ...a };
  },

  async reopenAlert(client: string, code: string): Promise<AlertRow> {
    const a = LIVE_ALERTS.find((x) => x.client === client && x.code === code);
    if (!a) throw new Error('Alert not found');
    a.status = 'open';
    a.resolved_at = null;
    a.snooze_until = null;
    return { ...a };
  },

  async getComplaints(days = 30): Promise<ComplaintsFeedResponse> {
    const replied = MOCK_COMPLAINTS.filter((i) => i.team_replied).length;
    return {
      days,
      total_complaints: MOCK_COMPLAINTS.length,
      red_count: MOCK_COMPLAINTS.filter((i) => i.severity === 'red').length,
      replied_count: replied,
      awaiting_reply_count: MOCK_COMPLAINTS.length - replied,
      items: MOCK_COMPLAINTS,
      kpi_comments: MOCK_KPI_COMMENTS,
    };
  },

  async getCoverage(): Promise<CoverageResponse> {
    return {
      as_of_date: AS_OF,
      primary_kpi_sources: [
        { source_used: 'ad_daily', count: 4 },
        { source_used: 'client_outcome', count: 3 },
        { source_used: 'combo', count: 2 },
        { source_used: 'google_custom_conv', count: 2 },
        { source_used: 'sheet_fallback', count: 1 },
      ],
      all_kpi_sources: [
        { source_used: 'ad_daily', count: 16 },
        { source_used: 'client_outcome', count: 8 },
        { source_used: 'combo', count: 5 },
        { source_used: 'sheet_fallback', count: 2 },
      ],
      outcome_status_counts: [
        { source_used: 'ok', count: 11 },
        { source_used: 'no_access', count: 1 },
      ],
      outcome_issues: [
        {
          tracker_row: 'Sirin-17',
          client: 'Pim Home Garden',
          platform: 'Facebook',
          kpi_metric: 'ROAS',
          source_sheet_id: 'DEMO_SHEET_ID_PLACEHOLDER',
          source_tab: 'Datalink - KPI Tracker',
          parse_mode: 'sumifs_indirect',
          status: 'no_access',
          detail: 'Demo HTTP 403 — share sheet as Viewer to enable live sync',
          rows_loaded: 0,
          last_day: null,
        },
      ],
      ad_detail_summary: [{ source_used: 'ok', count: 12 }],
      ad_detail_issues: [],
      freshness: [
        { source: 'client_health_daily', max_day: AS_OF, row_count: 12 },
        { source: 'ad_daily', max_day: AS_OF, row_count: 42800 },
        { source: 'ad_daily_ad', max_day: AS_OF, row_count: 185400 },
      ],
      service_account_email: 'demo-service-account@example-project.iam.gserviceaccount.com',
    };
  },

  async getDataDirectory(): Promise<DataDirectoryResponse> {
    const tables = [
      ['client_health_latest', 12],
      ['alert_state', LIVE_ALERTS.length],
      ['kpi_performance_daily', 31],
      ['kpi_definition', 48],
      ['client_outcome_daily', 3420],
      ['outcome_sync_status', 12],
      ['google_custom_conversion_daily', 14800],
      ['ad_daily', 42800],
      ['ad_daily_ad', 185400],
      ['audience_daily', 52400],
      ['region_daily', 124600],
      ['adset_audience', 48],
      ['ad_thumb', 96],
      ['creative_tag', 96],
      ['creative_copy', 96],
      ['marketplace_daily', 18200],
      ['line_activity_daily', 3600],
      ['line_sentiment_daily', 420],
      ['slack_sentiment_watch', MOCK_COMPLAINTS.length],
      ['slack_sentiment_reply', 2],
      ['kpi_person_latest', MOCK_KPI_COMMENTS.length],
      ['lead_crm_daily', 18400],
      ['form_submit_daily', 640],
      ['kpi_met_month', 48],
      ['client_registry', 12],
    ] as const;

    return {
      as_of_date: AS_OF,
      database: 'company_brain (UX Sandbox Mock)',
      schema: 'public',
      freshness: tables.map(([source, row_count]) => ({ source, max_day: AS_OF, row_count })),
      tables: tables.map(([table_name, approx_rows]) => ({
        table_name,
        table_type: table_name === 'client_health_latest' ? 'view' : 'table',
        comment: 'Simulated demo table matching production Postgres schema.',
        approx_rows,
      })),
      columns: [
        { table_name: 'client_health_latest', column_name: 'client', data_type: 'text', is_nullable: 'NO' },
        { table_name: 'client_health_latest', column_name: 'pm', data_type: 'text', is_nullable: 'YES' },
        { table_name: 'client_health_latest', column_name: 'risk_level', data_type: 'text', is_nullable: 'NO' },
        { table_name: 'client_health_latest', column_name: 'churn_risk_score', data_type: 'integer', is_nullable: 'NO' },
        { table_name: 'client_health_latest', column_name: 'primary_pacing_pct', data_type: 'numeric', is_nullable: 'YES' },
        { table_name: 'client_health_latest', column_name: 'spend_30d_thb', data_type: 'numeric', is_nullable: 'YES' },
      ],
    };
  },
};
