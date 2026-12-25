import { metersBetween, type Run } from './track.ts';

export type Split = { from: number; to: number; ms: number };

const sum = (all: number[]) => all.reduce((a, b) => a + b, 0);

/** เวลาของแต่ละกิโลเต็มเป็น ms ช่วงที่กดพักไม่นับ ไม่มีเส้นทางหรือไม่ถึงกิโลได้ [] */
export function splits({ points, distance }: Pick<Run, 'points' | 'distance'>): number[] {
  const legs = points.flatMap((p, i) => (i === 0 || p.gap ? [] : [{ meters: metersBetween(points[i - 1], p), ms: p.t - points[i - 1].t }]));
  // พิกัดที่เก็บไว้ถูกปัดเศษ ผลรวมจึงไม่เท่าระยะที่บันทึกพอดี ไม่ปรับให้ตรงกันแล้วกิโลสุดท้ายอาจหาย
  const share = distance / sum(legs.map(({ meters }) => meters));
  const each: number[] = [];
  let [far, clock, last] = [0, 0, 0];
  for (const leg of legs) {
    const meters = leg.meters * share;
    for (let mark = (each.length + 1) * 1000; mark <= distance && far + meters >= mark - 1e-3; mark += 1000) {
      const at = clock + leg.ms * Math.min(1, (mark - far) / meters);
      each.push(at - last);
      last = at;
    }
    far += meters;
    clock += leg.ms;
  }
  return each;
}

/** each มาจาก splits ได้ไม่เกิน most บรรทัด วิ่งไกลกว่านั้นรวมทีละ 2, 5, 10 กิโล */
export function splitLines(each: number[], most: number): Split[] {
  const size = [1, 2, 5, 10, 20, 50, 100].find((n) => each.length <= n * most) ?? each.length;
  return Array.from({ length: Math.ceil(each.length / size) }, (_, i) => {
    const group = each.slice(i * size, (i + 1) * size);
    return { from: i * size + 1, to: i * size + group.length, ms: sum(group) };
  });
}

/** ที่เหลือหลังกิโลเต็ม still = แทบไม่ได้ขยับ (ช้ากว่าชั่วโมงละกิโล) ไม่เหลืออะไรให้บอกได้ undefined */
export function leftover({ distance, activeMs }: Pick<Run, 'distance' | 'activeMs'>, lines: Split[]) {
  const meters = distance % 1000;
  const ms = activeMs - sum(lines.map((line) => line.ms));
  if (!lines.length || (meters < 10 && ms < 10_000)) return undefined;
  return { meters, ms, still: meters < 10 || ms > meters * 3600 };
}

/** บรรทัดที่เพซดีที่สุด ทุกบรรทัดเท่ากันบนจอ (หรือมีบรรทัดเดียว) ไม่มีอันไหนไวกว่า */
export function fastest(lines: Split[]) {
  const pace = ({ from, to, ms }: Split) => ms / (to - from + 1);
  const seconds = new Set(lines.map((line) => Math.floor(pace(line) / 1000)));
  return seconds.size < 2 ? undefined : lines.reduce((a, b) => (pace(b) < pace(a) ? b : a));
}
