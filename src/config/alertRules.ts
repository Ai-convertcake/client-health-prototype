/**
 * Executive-friendly alert definitions in crisp global English.
 * Internal codes are never shown on executive screens (reserved for System Health only).
 */

export interface AlertRuleDoc {
  code: string;
  title: string;
  shortLabel: string;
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
    title: 'KPI ลดลงต่อเนื่องใน 14 วัน',
    shortLabel: 'KPI ตกใน 14 วัน',
    category: 'performance',
    defaultSeverity: 'red',
    triggerRule: 'KPI หลักแย่ลง >= 30% เทียบฐาน 28 วันก่อนหน้า (Critical) หรือ 15–29% (Watch)',
    whyItMatters: 'ช่วยตรวจจับแคมเปญที่ผลงานตกได้เร็ว ก่อนถึงรอบสรุปผลปลายเดือน',
    recommendedAction: 'ตรวจสอบแคมเปญที่ใช้งบสูงแต่ CPA/CPL พุ่ง และเช็ก Tracking กับทีม Ad Ops',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  P2: {
    code: 'P2',
    title: 'KPI 30 วันต่ำกว่าเป้าหมาย',
    shortLabel: 'KPI ต่ำกว่าเป้า',
    category: 'performance',
    defaultSeverity: 'red',
    triggerRule: 'KPI หลัก 30 วันทำได้ < 75% ของเป้า หรือ < 90% สำหรับลูกค้า 90 วันแรก (Critical); 75–89% (Watch)',
    whyItMatters: 'การทำ KPI หลักไม่ถึงเป้าเป็นสาเหตุอันดับ 1 ที่ทำให้ลูกค้ายกเลิกสัญญา (34%+)',
    recommendedAction: 'ทบทวนแคมเปญที่ไม่ทำผลงานกับทีม Ad Ops และวางแผนปรับปรุงร่วมกับ PM',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  K1_CHURN: {
    code: 'K1_CHURN',
    title: 'พลาดเป้า KPI ต่อเนื่องหลายเดือน',
    shortLabel: 'พลาดเป้า 2+ เดือน',
    category: 'churn',
    defaultSeverity: 'red',
    triggerRule: 'ทำ KPI รายเดือนไม่ถึงเป้าตั้งแต่ 2 เดือนขึ้นไปในรอบ 3 เดือนล่าสุด',
    whyItMatters: 'ข้อมูลย้อนหลังชี้ว่าลูกค้าที่พลาดเป้าซ้ำมีโอกาสยกเลิกสัญญาสูงขึ้น 3.4 เท่า',
    recommendedAction: 'นัดรีวิวแผนกลยุทธ์ร่วมกับ PM และ Head of Media เชิงรุกก่อนถึงรอบต่อสัญญา',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  K2_FIRST90: {
    code: 'K2_FIRST90',
    title: 'ความเสี่ยงช่วง 90 วันแรก',
    shortLabel: 'เสี่ยงช่วง 90 วันแรก',
    category: 'churn',
    defaultSeverity: 'red',
    triggerRule: 'ลูกค้าใหม่ (เปิดบิล <= 3 เดือน) ที่ KPI ต่ำกว่าเป้าหรือเริ่มมีสัญญาณไม่พอใจ',
    whyItMatters: '45% ของลูกค้าที่ยกเลิกสัญญาเกิดขึ้นในช่วง 90 วันแรกของการทำงาน',
    recommendedAction: 'เช็กการติดตั้ง Tracking ขึ้นครีเอทีฟชุดเร่งผล และเพิ่มรอบอัปเดตงานกับลูกค้าทุกสัปดาห์',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  K3_SPEND_DROP: {
    code: 'K3_SPEND_DROP',
    title: 'งบโฆษณาลดลงแรงเทียบเดือนก่อน',
    shortLabel: 'งบโฆษณาลดลงแรง',
    category: 'churn',
    defaultSeverity: 'red',
    triggerRule: 'งบ 30 วันลดลง >= 50% เทียบ 30 วันก่อนหน้า (Critical) หรือ 30–49% (Watch) จากฐาน >= ฿10K',
    whyItMatters: 'การลดงบเงียบๆ มักเป็นสัญญาณเตือนก่อนลูกค้าแจ้งยุติสัญญา',
    recommendedAction: 'สอบถาม PM เพื่อยืนยันว่าลดงบตามฤดูกาลหรือลูกค้าเริ่มไม่มั่นใจในผลลัพธ์',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  R1: {
    code: 'R1',
    title: 'ลูกค้าส่งสัญญาณไม่พอใจใน LINE',
    shortLabel: 'ลูกค้าไม่พอใจใน LINE',
    category: 'complaint',
    defaultSeverity: 'red',
    triggerRule: 'คะแนนความไม่พอใจใน LINE >= 3/5 ใน 14 วันล่าสุด และข้อความล่าสุดยัง >= 3/5',
    whyItMatters: 'เป็นสัญญาณร้องเรียนโดยตรงจากห้องแชทลูกค้าที่ต้องรีบตอบสนองทันที',
    recommendedAction: 'ตรวจสอบเธรดร้องเรียนใน Slack #team-updates และยืนยันว่าทีมตอบกลับแล้ว',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  R2_SILENCE: {
    code: 'R2_SILENCE',
    title: 'แชท LINE เงียบหรือรอทีมตอบ',
    shortLabel: 'LINE เงียบ / รอตอบ',
    category: 'complaint',
    defaultSeverity: 'yellow',
    triggerRule: 'ลูกค้าทัก >= 3 ข้อความใน 5 วันโดยทีมยังไม่ตอบ หรือห้องแชทเงียบเกิน 21 วัน',
    whyItMatters: 'การปล่อยแชทค้างหรือขาดการสื่อสารมักนำไปสู่การยกเลิกสัญญาแบบไม่ทันตั้งตัว',
    recommendedAction: 'ให้ PM ส่งอัปเดตผลงานและแผนสัปดาห์ถัดไปในกลุ่ม LINE ลูกค้าเชิงรุก',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  C3: {
    code: 'C3',
    title: 'ไม่มีชิ้นงานโฆษณาใหม่ (Creative Fatigue)',
    shortLabel: 'ไม่มีชิ้นงานใหม่',
    category: 'creative',
    defaultSeverity: 'yellow',
    triggerRule: 'ไม่มีแอดใหม่ >= 35 วัน (Critical) หรือ >= 21 วัน (Watch; >= 14 วันสำหรับลูกค้าใหม่)',
    whyItMatters: 'ชิ้นงานเก่าทำให้ CTR ตกและต้นทุนต่อผลลัพธ์แพงขึ้นต่อเนื่อง',
    recommendedAction: 'บรีฟทีม Creative และ Graphic เพื่อผลิตมุมมองและชิ้นงานโฆษณาชุดใหม่',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
  B1: {
    code: 'B1',
    title: 'การใช้งบโฆษณาเร็วกว่าแผนรายเดือน',
    shortLabel: 'ใช้งบเกินแผน',
    category: 'budget',
    defaultSeverity: 'yellow',
    triggerRule: 'หลังวันที่ 8 ของเดือน สัดส่วนการใช้งบสะสม >= 110% ของเพดานงบรายเดือน',
    whyItMatters: 'ช่วยป้องกันงบเกินกรอบและปัญหาการวางบิลปลายเดือนกับลูกค้า',
    recommendedAction: 'ปรับลดงบรายวันหรือขออนุมัติงบเพิ่มจากลูกค้าเป็นลายลักษณ์อักษร',
    sourceFile: 'company-brain/tools/compute_client_health.py',
  },
};

export const CATEGORY_META: Record<string, { label: string; fg: string; bg: string }> = {
  performance: { label: 'KPI Performance', fg: '#1D5BF5', bg: '#EEF3FF' },
  churn: { label: 'Retention Risk', fg: '#C42B30', bg: '#FEF2F2' },
  complaint: { label: 'Client Sentiment', fg: '#B45309', bg: '#FFFBEB' },
  creative: { label: 'Creative Freshness', fg: '#334155', bg: '#F1F3F6' },
  budget: { label: 'Budget Pacing', fg: '#047857', bg: '#ECFDF5' },
};

export function getAlertRule(code: string): AlertRuleDoc {
  return (
    ALERT_RULES[code] ?? {
      code,
      title: 'ต้องตรวจสอบเพิ่มเติม',
      shortLabel: 'ต้องตรวจสอบ',
      category: 'performance',
      defaultSeverity: 'yellow',
      triggerRule: 'คำนวณอัตโนมัติรายวันโดยระบบ Client Health',
      whyItMatters: 'ระบบแจ้งเตือนเพื่อให้ PM หรือผู้บริหารติดตามเพิ่มเติม',
      recommendedAction: 'ตรวจสอบผลงานแคมเปญและอัปเดตล่าสุดจากทีมที่ดูแล',
      sourceFile: 'company-brain/tools/compute_client_health.py',
    }
  );
}
