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

/** ทริปแรกแบบสั้น อยู่บนทางไปเชียงใหม่อยู่แล้ว ถึงแล้วจึงไปต่อได้โดยไม่ต้องเริ่มนับใหม่ */
export const SHORT_TRIP: Trip = { ...FIRST_TRIP, to: 'อยุธยา' };

/** ทริปแรกนับทุกรอบ ระยะบนทางจึงเท่าระยะรวมที่ใช้ปลดล็อกแบบการ์ด ทริปอื่นไม่เท่า */
export const isFirstTrip = ({ from, to, since }: Trip) =>
  from === FIRST_TRIP.from && (to === FIRST_TRIP.to || to === SHORT_TRIP.to) && since === FIRST_TRIP.since;

/** ยังไม่เคยเลือกทริปเอง ของจากไฟล์สำรองมาแทนได้ */
export const isUnchosen = (trip: Trip) => isFirstTrip(trip) && trip.to === FIRST_TRIP.to;

/** ทริปที่จะได้เมื่อกดออกเดินทาง meters คือที่วิ่งมาแล้วบนทริปเดิม ทริปแรกสลับสั้นกับยาวได้ถ้ายังไปไม่ถึง */
export function nextTrip(old: Trip, meters: number, from: string, to: string, now: number): Trip {
  const onward = { from, to, since: old.since };
  return isFirstTrip(old) && isFirstTrip(onward) && meters < route(from, to).at(-1)!.km * 1000 ? onward : { from, to, since: now };
}

/** ระยะทั้งทริปบนจอ ทริปสั้นปัดเป็นเลขเต็มแล้วขัดกับระยะที่วิ่งได้ ถึงแล้วแต่ขึ้นว่า 6.60 / 7 กม. */
export const tripKm = (km: number) => (km < 100 ? km : Math.round(km));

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

/** รอบนี้พาขบวนไปกี่เมตรและผ่านสถานีไหน วิ่งก่อนเลือกทริปนี้หรือขบวนจอดปลายทางแล้วไม่ขยับ */
function moveOf(run: Run, runs: Run[], trip: Trip) {
  const stops = route(trip.from, trip.to);
  const end = stops[stops.length - 1].km * 1000;
  const before = tripMeters(runs.filter((r) => r.startedAt < run.startedAt), trip);
  const after = before + tripMeters([run], trip);
  return { meters: Math.min(after, end) - Math.min(before, end), passed: reached(before, after, stops) };
}

/** สถานีไกลสุดที่รอบนี้พาขบวนไปถึง */
export const arrivedBy = (run: Run, runs: Run[], trip: Trip) => moveOf(run, runs, trip).passed.at(-1);

/** ประโยคหลังวิ่งจบ รอบที่ไม่พาขบวนไปไหนได้ '' */
export function movedText(run: Run, runs: Run[], trip: Trip) {
  const { meters, passed } = moveOf(run, runs, trip);
  return meters > 0 ? `รอบนี้ขบวนขยับ ${(Math.max(100, meters) / 1000).toFixed(1)} กม.${passed.length ? ` ผ่าน ${passed.length} สถานี` : ''}` : '';
}

/** best คือเมตรที่เคยวิ่งมาทั้งหมด */
export const lockText = ({ km, name }: { km: number; name: string }, best: number) => `วิ่งสะสมอีก ${kmLeft(km * 1000 - best)} กม. ได้แบบ${name}`;
