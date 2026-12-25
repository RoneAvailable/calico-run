import { arabic } from './cardDetails.ts';
import { metersBetween, type Run } from './track.ts';

export type Body = { kg: number; cm?: number; age?: number };

export function readBody(weight: string, height = '', years = ''): Body | string {
  const [w, h, a] = [weight, height, years].map((s) => arabic(s).trim());
  const kg = Number(w);
  if (!/^\d+(\.\d)?$/.test(w) || kg < 25 || kg > 250) return 'ใส่น้ำหนัก 25 ถึง 250 กก. ทศนิยมได้หนึ่งตำแหน่งนะ';
  if (h && (!/^\d+$/.test(h) || +h < 100 || +h > 230)) return 'ใส่ส่วนสูงเป็นจำนวนเต็ม 100 ถึง 230 ซม. หรือเว้นว่างไว้นะ';
  if (a && (!/^\d+$/.test(a) || +a < 10 || +a > 100)) return 'ใส่อายุเป็นจำนวนเต็ม 10 ถึง 100 ปี หรือเว้นว่างไว้นะ';
  return { kg, ...(h && { cm: +h }), ...(a && { age: +a }) };
}

export function isBody(v: any): v is Body {
  return typeof v?.kg === 'number' && (v.cm === undefined || typeof v.cm === 'number') &&
    (v.age === undefined || typeof v.age === 'number') && Object.keys(v).every((k) => ['kg', 'cm', 'age'].includes(k)) &&
    typeof readBody(String(v.kg), String(v.cm ?? ''), String(v.age ?? '')) !== 'string';
}

function runningShare({ points, indoor, steps, walked, distance, activeMs }: Run) {
  let total = 0;
  let fast = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (b.gap || b.t <= a.t) continue;
    const m = metersBetween(a, b);
    total += m;
    if (m * 1000 > 2 * (b.t - a.t)) fast += m;
  }
  // จุดที่เก็บถูกปัดพิกัด ใช้แค่สัดส่วนแล้วคิดจากระยะจริงของรอบ
  if (total > 0) return fast / total;
  if (indoor && steps && Number.isFinite(steps) && typeof walked === 'number' && walked >= 0 && walked <= steps) return 1 - walked / steps;
  return activeMs > 0 && distance * 1000 > 2 * activeMs ? 1 : 0;
}

export function kcal(run: Run, { kg, cm = 163, age = 30 }: Body) {
  const moving = (0.1 * (1 + runningShare(run)) * run.distance * kg) / 200;
  // ไม่ถามเพศ จึงใช้ค่าเฉลี่ยของค่าคงที่ทั้งสองในสูตร Mifflin-St Jeor
  const resting = (10 * kg + 6.25 * cm - 5 * age - 78) / 1440;
  return moving + resting * (run.activeMs / 60_000);
}

export const totalKcal = (runs: Run[], body: Body) => runs.reduce((sum, run) => sum + kcal(run, body), 0);
export const formatKcal = (value: number) => Math.round(value).toLocaleString('en-US');
