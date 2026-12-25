import { formatKm, formatTime, metersBetween, type Run } from './track.ts';

export const RECORDS = ['far', 'fast'] as const;
export type RecordKind = (typeof RECORDS)[number];
export const RECORD_NAMES: Record<RecordKind, string> = { far: 'ไกลสุด', fast: 'เร็วสุดต่อกิโล' };

const KM = 1000;
/**
 * เมตร/วินาที (ราว 2:34 นาที/กม.) addFix รับจุดที่ GPS กระโดดไกลทันทีที่เฉลี่ยแล้วต่ำกว่า 8 ช่วงแบบนั้นจึงเร็ว 6.5-8 เสมอ
 * ช่วงที่เร็วกว่านี้ไม่นับทั้งระยะและเวลา เหมือนช่วงพัก
 * shortcut: กระโดดสั้น ๆ (ไม่ถึง 40 ม.) ที่ช้ากว่านี้ยังปนอยู่ กิโลนั้นอาจเร็วเกินจริงได้หลายวินาที จะแยกออกต้องเก็บ accuracy ลงใน Point ด้วย
 */
const JUMP = 6.5;

const measured = new WeakMap<Run, number | null>(); // คิดรอบละครั้งเดียว มีหลายร้อยรอบก็ยังเปิดหน้าได้ทันที

/** เวลาน้อยสุดของหนึ่งกิโลติดกัน เป็นมิลลิวินาที ไม่มี GPS หรือวิ่งไม่ถึงกิโลได้ null */
export function fastestKm(run: Run) {
  let ms = measured.get(run);
  if (ms === undefined) measured.set(run, (ms = measure(run)));
  return ms;
}

function measure({ points }: Run) {
  // ระยะและเวลาสะสมถึงแต่ละจุด
  const far = [0];
  const time = [0];
  for (let i = 1; i < points.length; i++) {
    const step = metersBetween(points[i - 1], points[i]);
    const ms = points[i].t - points[i - 1].t;
    const counts = !points[i].gap && ms >= 0 && step * 1000 <= JUMP * ms;
    far.push(far[i - 1] + (counts ? step : 0));
    time.push(time[i - 1] + (counts ? ms : 0));
  }
  // ระหว่างสองจุดถือว่าวิ่งเร็วคงที่ กิโลที่เร็วสุดจึงเริ่มหรือจบตรงจุดใดจุดหนึ่งเสมอ
  const timeAt = (meters: number, i: number) => time[i] + ((time[i + 1] - time[i]) * (meters - far[i])) / (far[i + 1] - far[i]);
  let best = Infinity;
  let start = 0;
  let end = 0;
  for (let i = 0; i < far.length; i++) {
    while (end < far.length && far[end] < far[i] + KM) end++;
    if (end < far.length) best = Math.min(best, timeAt(far[i] + KM, end - 1) - time[i]);
    if (far[i] < KM) continue;
    while (far[start + 1] <= far[i] - KM) start++;
    best = Math.min(best, time[i] - timeAt(far[i] - KM, start));
  }
  return best < Infinity ? best : null;
}

/** คะแนนตามตัวเลขที่เห็นบนจอ มากกว่าคือดีกว่า 0 คือไม่มีสถิตินี้ */
const score = (kind: RecordKind, run: Run) => (kind === 'far' ? Math.floor(run.distance / 10) : 1 / Math.floor((fastestKm(run) ?? Infinity) / 1000));

export const recordValue = (kind: RecordKind, run: Run) => (kind === 'far' ? { value: formatKm(run.distance), unit: 'กม.' } : { value: formatTime(fastestKm(run) ?? 0), unit: 'นาที' });

/** รอบที่ถือสถิตินี้อยู่ เท่ากันเป็นของรอบที่วิ่งก่อน */
export function recordRun(kind: RecordKind, runs: Run[]) {
  let holder: Run | undefined;
  for (const run of runs) {
    const mine = score(kind, run);
    const most = holder ? score(kind, holder) : 0;
    if (mine > most || (holder && mine === most && run.startedAt < holder.startedAt)) holder = run;
  }
  return holder;
}

/** สถิติที่รอบนี้ทำลาย เทียบกับทุกรอบที่วิ่งก่อนหน้า ยังไม่เคยมีสถิติให้ทำลายก็ไม่นับ */
export function brokenBy(run: Run, runs: Run[]): RecordKind[] {
  if (run.period) return [];
  const earlier = runs.filter((r) => r.startedAt < run.startedAt);
  return RECORDS.filter((kind) => {
    const holder = recordRun(kind, earlier);
    return holder !== undefined && score(kind, run) > score(kind, holder);
  });
}
