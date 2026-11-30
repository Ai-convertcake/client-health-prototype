export interface ClientHealthRow {
  as_of_date: string;
  client: string;
  industry: string | null;
  sub_industry: string | null;
  pm: string | null;
  ad_op_1: string | null;
  ad_op_2: string | null;
  is_paid_media: boolean;
  months_billed: number | null;
  first_90_days: boolean;
  primary_tracker_row: string | null;
  primary_kpi_metric: string | null;
  primary_platform: string | null;
  primary_metric_type: string | null;
  primary_source_used: string | null;
  primary_target_30d: number | null;
  primary_perf_30d: number | null;
  primary_perf_14d: number | null;
  primary_perf_base28: number | null;
  primary_delta_pct: number | null;
  primary_pacing_pct: number | null;
  primary_data_asof: string | null;
  kpi_months_checked_3m: number;
  kpi_months_missed_3m: number;
  kpi_consecutive_miss_months: number;
  spend_30d_thb: number | null;
  spend_prev30d_thb: number | null;
  spend_mom_pct: number | null;
  budget_monthly_limit: number | null;
  budget_mtd_spend: number | null;
  budget_pace_pct: number | null;
  days_since_new_ad: number | null;
  last_line_day: string | null;
  last_client_line_day: string | null;
  last_staff_line_day: string | null;
  client_msgs_14d: number;
  staff_msgs_14d: number;
  line_sentiment_max_14d: number | null;
  line_sentiment_latest_14d: number | null;
  risk_level: 'red' | 'yellow' | 'green';
  churn_risk_score: number;
  active_alert_count: number;
  red_alert_count: number;
  unacked_alert_count: number;
  worst_alert_code: string | null;
  worst_alert_days_open: number;
  risk_reasons: string[];
  has_logo?: boolean;
}

export interface ClientListItem extends ClientHealthRow {
  sparkline: number[];
  kpi_sparkline?: number[];
}

export interface AlertRow {
  client: string;
  code: string;
  category: string;
  status: 'open' | 'acknowledged' | 'snoozed' | 'resolved';
  severity: 'red' | 'yellow';
  first_seen_at: string;
  last_seen_at: string;
  days_open: number;
  resolved_at: string | null;
  summary: string;
  detail: Record<string, unknown> | null;
  owner: string | null;
  ack_by: string | null;
  ack_at: string | null;
  ack_note: string | null;
  snooze_until: string | null;
  pm: string | null;
  industry: string | null;
}

export interface PmScorecardRow {
  pm: string;
  total_clients: number;
  red_count: number;
  yellow_count: number;
  green_count: number;
  first_90_count: number;
  unacked_alerts: number;
  spend_30d_thb: number;
  avg_risk_score: number;
}

export interface AlertCategoryCount {
  code: string;
  category: string;
  severity: 'red' | 'yellow';
  open_count: number;
  acked_count: number;
}

export interface OverviewResponse {
  as_of_date: string;
  total_active: number;
  paid_media_count: number;
  red_count: number;
  yellow_count: number;
  green_count: number;
  first_90_total: number;
  first_90_at_risk: number;
  repeat_miss_count: number;
  total_open_alerts: number;
  total_red_alerts: number;
  total_unacked_alerts: number;
  total_spend_30d_thb: number;
  pm_scorecard: PmScorecardRow[];
  alert_breakdown: AlertCategoryCount[];
  top_risks: ClientHealthRow[];
  recent_alerts: AlertRow[];
}

export interface KpiPerfRow {
  tracker_row: string;
  kpi_level: string | null;
  platform: string | null;
  kpi_metric: string | null;
  metric_type: string | null;
  source_kind: string;
  source_used: string;
  target_30d: number | null;
  spend_14d: number | null;
  value_14d: number | null;
  perf_14d: number | null;
  spend_base28: number | null;
  value_base28: number | null;
  perf_base28: number | null;
  spend_30d: number | null;
  value_30d: number | null;
  perf_30d: number | null;
  sheet_perf_30d: number | null;
  delta_14d_pct: number | null;
  pacing_30d_pct: number | null;
  data_asof: string | null;
}

export interface DailySpendPlatformRow {
  day: string;
  platform: string;
  spend_thb: number;
  impressions: number;
  clicks: number;
  results: number;
  revenue: number;
}

export interface DailyKpiPoint {
  day: string;
  spend: number;
  value: number;
  perf: number | null;
  rolling7: number | null;
}

export interface CampaignRow {
  platform: string;
  campaign_name: string;
  spend_thb: number;
  impressions: number;
  clicks: number;
  messages: number;
  leads: number;
  conversions: number;
  purchases: number;
  purchase_value: number;
  last_day: string | null;
  active_recent: boolean;
}

export interface AdHierarchyRow {
  platform: string;
  campaign_name: string;
  ad_set: string;
  ad_name: string;
  spend: number;
  impressions: number;
  clicks: number;
  messages: number;
  leads: number;
  conversions: number;
  purchases: number;
  purchase_value: number;
  last_day: string | null;
  active_recent: boolean;
}

export interface LineDailyRow {
  day: string;
  client_messages: number;
  staff_messages: number;
  total_messages: number;
  sentiment_max: number | null;
}

export interface KpiMonthHistoryRow {
  month: string;
  category: string | null;
  person: string | null;
  kpi_met: boolean | null;
}

export interface LeadCrmSummaryRow {
  dimension: string;
  label: string;
  conversations_30d: number;
  conversations_7d: number;
}

export interface TeamRoster {
  pm: string | null;
  ad_op_1: string | null;
  ad_op_2: string | null;
  pl1_ao: string | null;
  pl2_ae: string | null;
  creative_1: string | null;
  graphic_1: string | null;
  copy_1: string | null;
  seo_1: string | null;
  effort: string | null;
  ad_spending_type: string | null;
}

export interface ClientDetailResponse {
  health: ClientHealthRow;
  roster: TeamRoster | null;
  kpis: KpiPerfRow[];
  primary_kpi_series: DailyKpiPoint[];
  primary_kpi_series_source: string;
  daily_spend: DailySpendPlatformRow[];
  campaigns_30d: CampaignRow[];
  ad_hierarchy_30d: AdHierarchyRow[];
  line_daily: LineDailyRow[];
  kpi_history: KpiMonthHistoryRow[];
  lead_crm: LeadCrmSummaryRow[];
  alerts: AlertRow[];
  complaints: ComplaintItem[];
  kpi_comments: KpiCommentRow[];
}

export interface SourceMixRow {
  source_used: string;
  count: number;
}

export interface OutcomeSyncRow {
  tracker_row: string;
  client: string | null;
  platform: string | null;
  kpi_metric: string | null;
  source_sheet_id: string | null;
  source_tab: string | null;
  parse_mode: string | null;
  status: string;
  detail: string | null;
  rows_loaded: number;
  last_day: string | null;
}

export interface AdDetailSyncRow {
  client: string;
  status: string | null;
  detail: string | null;
  ad_rows: number | null;
  synced_at: string | null;
}

export interface DataFreshnessRow {
  source: string;
  max_day: string | null;
  row_count: number;
}

export interface CoverageResponse {
  as_of_date: string;
  primary_kpi_sources: SourceMixRow[];
  all_kpi_sources: SourceMixRow[];
  outcome_status_counts: SourceMixRow[];
  outcome_issues: OutcomeSyncRow[];
  ad_detail_summary: SourceMixRow[];
  ad_detail_issues: AdDetailSyncRow[];
  freshness: DataFreshnessRow[];
  service_account_email: string;
}

export interface TableColumnMeta {
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: string;
}

export interface TableCatalogLive {
  table_name: string;
  table_type: string;
  comment: string | null;
  approx_rows: number;
}

export interface DataDirectoryResponse {
  as_of_date: string;
  database: string;
  schema: string;
  freshness: DataFreshnessRow[];
  tables: TableCatalogLive[];
  columns: TableColumnMeta[];
}

export interface AgeGenderRow {
  platform: string;
  age: string;
  gender: string;
  link_clicks: number;
  messages: number;
  leads: number;
  installs: number;
  purchases: number;
  video_views: number;
  thruplays: number;
}

export interface ProvinceRow {
  platform: string;
  region: string;
  impressions: number;
  link_clicks: number;
  messages: number;
  purchases: number;
  video_views: number;
  thruplays: number;
}

export interface AdsetAudienceRow {
  adset_name: string;
  audience_type: string;
  kinds: string[];
  interest_count: number;
  lifetime_spend: number;
}

export interface ClientAudiencesResponse {
  client: string;
  days: number;
  as_of_date: string;
  age_gender: AgeGenderRow[];
  provinces: ProvinceRow[];
  adset_audiences: AdsetAudienceRow[];
}

export interface CreativeItemRow {
  platform: string;
  campaign_name: string;
  ad_name: string;
  spend: number;
  impressions: number;
  clicks: number;
  link_clicks: number;
  messages: number;
  leads: number;
  installs: number;
  purchases: number;
  purchase_value: number;
  conversions: number;
  video_3s: number;
  thruplays: number;
  first_day: string | null;
  last_day: string | null;
  active_days: number;
  active_recent: boolean;
  thumb: string | null;
  stage: string | null;
  pillar: string | null;
  traits: string[];
  why: string | null;
  copy_title: string | null;
  copy_body: string | null;
  copy_cta: string | null;
}

export interface ClientCreativesResponse {
  client: string;
  days: number;
  as_of_date: string;
  total_spend: number;
  total_ads: number;
  tagged_ads: number;
  thumb_ads: number;
  items: CreativeItemRow[];
}

export interface DailyMessageRow {
  day: string;
  ad_messages: number;
  ad_leads: number;
  crm_chats: number;
  crm_bought: number;
  form_submissions: number;
}

export interface CrmDimensionRow {
  dimension: string;
  label: string;
  conversations: number;
}

export interface FormCampaignRow {
  campaign: string;
  submissions: number;
}

export interface ClientMessagesResponse {
  client: string;
  days: number;
  as_of_date: string;
  has_lead_crm: boolean;
  total_ad_messages: number;
  total_ad_leads: number;
  total_form_submissions: number;
  daily: DailyMessageRow[];
  dimensions: CrmDimensionRow[];
  forms: FormCampaignRow[];
  line_daily: LineDailyRow[];
}

export interface SlackReplyRow {
  post_ts: string;
  reply_ts: string;
  author_name: string;
  reply_at: string;
  text: string;
  matched_clients: string[];
}

export interface ComplaintItem {
  post_ts: string;
  post_date: string;
  posted_at: string;
  client_raw: string;
  client: string | null;
  source_type: 'line' | 'meeting' | string;
  severity: 'red' | 'yellow';
  owners: string[];
  reason: string | null;
  quote: string | null;
  permalink: string;
  reply_count: number;
  pm: string | null;
  risk_level: 'red' | 'yellow' | 'green' | null;
  replies: SlackReplyRow[];
  team_replied: boolean;
}

export interface KpiCommentRow {
  client: string;
  ad_op: string | null;
  platform: string | null;
  kpi_metric: string | null;
  kpi_level: string | null;
  comment_this_week: string | null;
  comment_last_week: string | null;
}

export interface ComplaintsFeedResponse {
  days: number;
  total_complaints: number;
  red_count: number;
  replied_count: number;
  awaiting_reply_count: number;
  items: ComplaintItem[];
  kpi_comments: KpiCommentRow[];
}
