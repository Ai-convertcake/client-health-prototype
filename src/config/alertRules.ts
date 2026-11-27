/**
 * Human-readable Thai + English alert definitions.
 * Zero cryptic internal codes on CEO screens — executive copy first,
 * technical code kept strictly for Data Directory & engineering reference.
 */

export interface AlertRuleDoc {
  code: string;
  title: string;
  titleTh: string;
  shortTh: string;
  category: 'performance' | 'churn' | 'complaint' | 'creative' | 'budget';
  defaultSeverity: 'red' | 'yellow';
  triggerRule: string;
  whyItMatters: string;
  recommendedAction: string;
  sourceFile: string;
}

export const ALERT_RULES: Record<string, AlertRuleDoc> = {
  P1: {
    code: 'P1',
    title: '14D Performance Drop',
    titleTh: 'ผลงาน 14 วันล่าสุดดรอปจากค่าเฉลี่ย',
    shortTh: 'ผลงาน 14 วันดรอป',
    category: 'performance',
    defaultSeverity: 'red',
    triggerRule: 'Main KPI 14 วันล่าสุดแย่ลง ≥ 30% เทียบ 28 วันก่อนหน้า (Red, +18) หรือ 15–29% (Yellow, +10)',
    whyItMatters: 'ช่วยจับสัญญาณแคมเปญร่วงได้ก่อนปิดรอบรายงานรายเดือน',
    recommendedAction: 'ตรวจแคมเปญ/ชิ้นงานที่ CPA พุ่ง หรือตรวจสอบ Tracking กับ Ad Op',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  P2: {
    code: 'P2',
    title: 'Behind 30D KPI Target',
    titleTh: 'Main KPI 30 วันต่ำกว่าเป้าหมาย',
    shortTh: 'KPI ต่ำกว่าเป้า',
    category: 'performance',
    defaultSeverity: 'red',
    triggerRule: 'Main KPI 30 วันทำได้ < 75% ของเป้า หรือลูกค้าใหม่ ≤90 วัน < 90% (Red, +20) / 75–89% (Yellow, +12)',
    whyItMatters: 'ผลงานไม่ถึงเป้าคือสาเหตุหลักอันดับ 1 ของการยกเลิกสัญญา (34%+)',
    recommendedAction: 'เปิดดูแคมเปญที่กินงบแต่ไม่เกิดผลในหน้าลูกค้า และวางแผนปรับปรุงกับ Ad Op',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  K1_CHURN: {
    code: 'K1_CHURN',
    title: 'Repeat Monthly KPI Miss',
    titleTh: 'พลาด KPI ต่อเนื่อง (≥2 ใน 3 เดือน)',
    shortTh: 'พลาด KPI 2+ เดือน',
    category: 'churn',
    defaultSeverity: 'red',
    triggerRule: 'พลาด KPI รายเดือน ≥ 2 จาก 3 เดือนล่าสุด (Red, +30)',
    whyItMatters: 'จากข้อมูลย้อนหลัง ลูกค้ากลุ่มนี้มีโอกาสหลุดสูงกว่าปกติถึง 3.4 เท่า',
    recommendedAction: 'PM + Head of Media ควรรีวิวยุทธศาสตร์และนัดคุยลูกค้าเชิงรุกก่อนรอบต่อสัญญา',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  K2_FIRST90: {
    code: 'K2_FIRST90',
    title: 'First-90-Day Risk',
    titleTh: 'ลูกค้าใหม่ไม่เกิน 90 วันมีความเสี่ยง',
    shortTh: 'ลูกค้าใหม่ ≤90 วันเสี่ยง',
    category: 'churn',
    defaultSeverity: 'red',
    triggerRule: 'ลูกค้าใหม่ (≤ 3 เดือน) ที่ KPI ต่ำกว่าเป้าหรือมีคอมเมนต์ไม่พอใจ (Red, +30)',
    whyItMatters: '45% ของลูกค้าที่หลุดทั้งหมดเกิดขึ้นในช่วง 3 เดือนแรก',
    recommendedAction: 'ติดตาม Onboarding, Tracking QA และชิ้นงาน Quick-win รายสัปดาห์',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  K3_SPEND_DROP: {
    code: 'K3_SPEND_DROP',
    title: 'Ad Spend Drop (MoM)',
    titleTh: 'งบโฆษณาลดลงชัดเจนเทียบเดือนก่อน',
    shortTh: 'งบโฆษณาลดฮวบ',
    category: 'churn',
    defaultSeverity: 'red',
    triggerRule: 'งบ 30 วันลดลง ≥ 50% เทียบ 30 วันก่อนหน้า (Red, +25) หรือ 30–49% (Yellow, +15) บนฐาน ≥ ฿10k',
    whyItMatters: 'การลดงบเงียบๆ มักเป็นสัญญาณนำก่อนลูกค้าแจ้งหยุดบริการ',
    recommendedAction: 'เช็กกับ PM ว่าลดงบตามฤดูกาลหรือลูกค้าเริ่มลดความเชื่อมั่น',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  R1: {
    code: 'R1',
    title: 'LINE Dissatisfaction',
    titleTh: 'ลูกค้าแสดงความไม่พอใจใน LINE',
    shortTh: 'ไม่พอใจใน LINE',
    category: 'complaint',
    defaultSeverity: 'red',
    triggerRule: 'คะแนน Sentiment 14 วันล่าสุด ≥ 3/5 และค่าล่าสุดยัง ≥ 3/5 (Red, +25)',
    whyItMatters: 'สัญญาณแจ้งเตือนตรงจากห้องแชทลูกค้าที่ต้องรีบตอบสนอง',
    recommendedAction: 'อ่านสรุปเคสและคำตอบของทีมในแท็บ เคส & คอมเมนต์',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  R2_SILENCE: {
    code: 'R2_SILENCE',
    title: 'LINE Unanswered / Quiet',
    titleTh: 'กลุ่ม LINE เงียบผิดปกติ / รอทีมตอบ',
    shortTh: 'LINE เงียบ / รอตอบ',
    category: 'complaint',
    defaultSeverity: 'yellow',
    triggerRule: 'ลูกค้าทัก ≥ 3 ข้อความใน 5 วันโดยยังไม่มีทีมตอบ (เฉพาะกลุ่มที่มี Staff tag) หรือเงียบ ≥ 21 วัน (Yellow, +10)',
    whyItMatters: 'การปล่อยแชทค้างหรือเงียบนานมักนำไปสู่การหลุดแบบไม่บอกล่วงหน้า',
    recommendedAction: 'ให้ PM ทักอัปเดตสถานะในกลุ่ม LINE ของลูกค้า',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  C3: {
    code: 'C3',
    title: 'Creative Fatigue',
    titleTh: 'ไม่มีชิ้นงานโฆษณาใหม่นานเกินกำหนด',
    shortTh: 'ชิ้นงานเก่าเกินรอบ',
    category: 'creative',
    defaultSeverity: 'yellow',
    triggerRule: 'ไม่มีแอดใหม่ ≥ 35 วัน (Red) หรือ ≥ 21 วัน (Yellow; ≥ 14 วันสำหรับลูกค้าใหม่ ≤90 วัน) (+8)',
    whyItMatters: 'แอดซ้ำเดิมทำให้ CTR ตกและต้นทุนต่อผลลัพธ์สูงขึ้นต่อเนื่อง',
    recommendedAction: 'ส่ง Brief ทำชิ้นงานใหม่ร่วมกับทีม Creative / Graphic',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  B1: {
    code: 'B1',
    title: 'Budget Overpacing',
    titleTh: 'ใช้งบเร็วกว่าแผนรายเดือน',
    shortTh: 'งบวิ่งเร็วกว่าแผน',
    category: 'budget',
    defaultSeverity: 'yellow',
    triggerRule: 'ตั้งแต่วันที่ 8 ของเดือน: ยอดใช้จ่ายสะสม ≥ 110% ของเพดานงบรายเดือน (Yellow, +5)',
    whyItMatters: 'ป้องกันปัญหางบเกินเพดานและการโต้แย้งเรื่องบิลปลายเดือน',
    recommendedAction: 'ปรับเพดานงบรายวันหรือแจ้งขอยืนยันงบเพิ่มเติมกับลูกค้า',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
};

export const CATEGORY_META: Record<string, { label: string; labelTh: string; fg: string; bg: string }> = {
  performance: { label: 'Performance', labelTh: 'ผลงาน KPI', fg: '#1677E5', bg: '#EEF5FE' },
  churn: { label: 'Churn Risk', labelTh: 'ความเสี่ยงหลุด', fg: '#C83A40', bg: '#FDF2F2' },
  complaint: { label: 'Client Comms', labelTh: 'เสียงลูกค้า', fg: '#B86214', bg: '#FEF6EC' },
  creative: { label: 'Creative', labelTh: 'ชิ้นงานแอด', fg: '#4B5563', bg: '#F3F4F6' },
  budget: { label: 'Budget', labelTh: 'งบโฆษณา', fg: '#1D7A4E', bg: '#EEF9F3' },
};

export function getAlertRule(code: string): AlertRuleDoc {
  return (
    ALERT_RULES[code] ?? {
      code,
      title: code,
      titleTh: code,
      shortTh: code,
      category: 'performance',
      defaultSeverity: 'yellow',
      triggerRule: 'Computed by company-brain/tools/compute_client_health.py',
      whyItMatters: 'รายการติดตามสถานะลูกค้า',
      recommendedAction: 'ตรวจสอบรายละเอียดในหน้าลูกค้า',
      sourceFile: 'company-brain/tools/compute_client_health.py',
    }
  );
}
