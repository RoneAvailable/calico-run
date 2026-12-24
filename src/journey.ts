import { provinceOf, route, STATIONS } from './railway.ts';
import type { Run } from './track.ts';

export { STATIONS };

/** from กับ to เป็นชื่อสถานี since คือเวลาที่กดเลือก นับเฉพาะรอบที่เริ่มวิ่งหลังจากนั้น */
export type Trip = { from: string; to: string; since: number };

export const FIRST_TRIP: Trip = { from: 'กรุงเทพ', to: 'เชียงใหม่', since: 0 };

export const isTrip = (v: any): v is Trip => {
  const [from, to] = [provinceOf(v?.from), provinceOf(v?.to)];
  return from !== undefined && to !== undefined && from !== to && Number.isFinite(v.since);
};

/** เลือกเส้นตอนนาฬิกาเครื่องเดินเร็ว since จะอยู่ในอนาคตและไม่มีรอบไหนถูกนับ จึงดึงกลับมาเป็นตอนนี้ */
export const notAhead = (trip: Trip, now: number): Trip => (trip.since > now ? { ...trip, since: now } : trip);

/** เส้นแรกนับทุกรอบ ระยะบนเส้นจึงเท่าระยะรวมที่ใช้ปลดล็อกแบบการ์ด เส้นอื่นไม่เท่า */
export const isFirstTrip = ({ from, to, since }: Trip) =>
  from === FIRST_TRIP.from && to === FIRST_TRIP.to && since === FIRST_TRIP.since;

export const totalOf = (runs: { distance: number }[]) => runs.reduce((sum, run) => sum + run.distance, 0);

export const tripMeters = (runs: Pick<Run, 'startedAt' | 'distance'>[], trip: Trip) =>
  totalOf(runs.filter((run) => run.startedAt >= trip.since));

/** ระยะที่เหลือเป็นกิโลเมตร ปัดขึ้นเสมอ วิ่งครบตามที่บอกแล้วต้องถึงจริง ปัดเป็นเมตรก่อนกันเศษทศนิยมดันขึ้นเกิน */
export const kmLeft = (meters: number) => (Math.max(1, Math.ceil(Math.round(meters) / 100)) / 10).toFixed(1);

/** at คือสถานีล่าสุดที่ถึง toNext เป็นเมตร ถึงปลายทางแล้ว next เป็น null และ ratio เป็น 1 */
export function progress(totalMeters: number, stations = STATIONS) {
  const i = stations.findIndex((s) => s.km * 1000 > totalMeters);
  if (i < 0) return { at: stations[stations.length - 1], next: null, toNext: 0, ratio: 1 };
  const at = stations[i - 1];
  const next = stations[i];
  return {
    at,
    next,
    toNext: next.km * 1000 - totalMeters,
    ratio: (totalMeters / 1000 - at.km) / (next.km - at.km),
  };
}

/** สถานีที่เพิ่งถึงในรอบนี้ รอบเดียวผ่านได้หลายสถานี */
export const reached = (beforeMeters: number, afterMeters: number, stations = STATIONS) =>
  stations.filter((s) => s.km * 1000 > beforeMeters && s.km * 1000 <= afterMeters);

/** สถานีไกลสุดที่รอบนี้พาขบวนไปถึง รอบที่วิ่งก่อนเลือกเส้นทางนี้ไม่พาไปไหน */
export function arrivedBy(run: Run, runs: Run[], trip: Trip) {
  const before = tripMeters(runs.filter((r) => r.startedAt < run.startedAt), trip);
  return reached(before, before + tripMeters([run], trip), route(trip.from, trip.to)).at(-1);
}
