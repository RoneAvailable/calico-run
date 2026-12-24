import type { Point } from './track.ts';

// ที่เก็บของเบราว์เซอร์มีราว 5 ล้านตัวอักษร เก็บจุดเป็น JSON ตรง ๆ เต็มที่ราว 340 รอบ (รอบละ 5 กม.)
// จึงเก็บเฉพาะส่วนต่างจากจุดก่อนหน้าเป็นเลขฐาน 36: "ละติจูด,ลองจิจูด,เวลา" คั่นด้วย ; และขึ้นต้น ! เมื่อเป็นจุดแรกหลังพัก
const UNIT = 1e6; // addFix ปัดพิกัดไว้ 6 ตำแหน่งแล้ว จึงคืนค่าได้เท่าเดิม
const START = [0, 0, 0];

export function packPoints(points: Point[]) {
  let last = START;
  return points
    .map(({ lat, lng, t, gap }) => {
      const now = [Math.round(lat * UNIT), Math.round(lng * UNIT), Math.round(t)];
      const step = now.map((n, i) => (n - last[i]).toString(36)).join();
      last = now;
      return (gap ? '!' : '') + step;
    })
    .join(';');
}

/** ข้อความเสียจะได้ NaN ให้ตัวตรวจรอบวิ่งใน store เป็นคนทิ้ง */
export function unpackPoints(text: string): Point[] {
  if (!text) return [];
  let last = START;
  return text.split(';').map((item) => {
    const gap = item.startsWith('!');
    const step = item.slice(gap ? 1 : 0).split(',');
    last = START.map((_, i) => last[i] + parseInt(step[i] ?? '', 36)); // คำว่า undefined อ่านเป็นเลขฐาน 36 ได้
    const [lat, lng, t] = last;
    return { lat: lat / UNIT, lng: lng / UNIT, t, ...(gap && { gap }) };
  });
}
