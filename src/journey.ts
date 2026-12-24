export type Station = { name: string; km: number };

// ทางรถไฟสายเหนือ ระยะจากกรุงเทพ
export const STATIONS: Station[] = [
  { name: 'กรุงเทพ', km: 0 },
  { name: 'สามเสน', km: 4.8 },
  { name: 'ชุมทางบางซื่อ', km: 7.5 },
  { name: 'ดอนเมือง', km: 22.2 },
  { name: 'รังสิต', km: 29.8 },
  { name: 'อยุธยา', km: 71.1 },
  { name: 'ลพบุรี', km: 132.8 },
  { name: 'นครสวรรค์', km: 246 },
  { name: 'พิษณุโลก', km: 389.3 },
  { name: 'อุตรดิตถ์', km: 485.2 },
  { name: 'เด่นชัย', km: 533.9 },
  { name: 'นครลำปาง', km: 642.3 },
  { name: 'ขุนตาน', km: 683.1 },
  { name: 'ลำพูน', km: 729.2 },
  { name: 'เชียงใหม่', km: 751.4 },
];

export const totalOf = (runs: { distance: number }[]) => runs.reduce((sum, run) => sum + run.distance, 0);

/** ระยะที่เหลือเป็นกิโลเมตร ไม่ขึ้น 0.0 ทั้งที่ยังไม่ถึง */
export const kmLeft = (meters: number) => (Math.max(100, meters) / 1000).toFixed(1);

/** at คือสถานีล่าสุดที่ถึง toNext เป็นเมตร ถึงเชียงใหม่แล้ว next เป็น null และ ratio เป็น 1 */
export function progress(totalMeters: number) {
  const i = STATIONS.findIndex((s) => s.km * 1000 > totalMeters);
  if (i < 0) return { at: STATIONS[STATIONS.length - 1], next: null, toNext: 0, ratio: 1 };
  const at = STATIONS[i - 1];
  const next = STATIONS[i];
  return {
    at,
    next,
    toNext: next.km * 1000 - totalMeters,
    ratio: (totalMeters / 1000 - at.km) / (next.km - at.km),
  };
}

/** สถานีที่เพิ่งถึงในรอบนี้ รอบเดียวผ่านได้หลายสถานี */
export const reached = (beforeMeters: number, afterMeters: number) =>
  STATIONS.filter((s) => s.km * 1000 > beforeMeters && s.km * 1000 <= afterMeters);
