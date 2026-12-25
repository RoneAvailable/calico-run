export type Fix = {
  lat: number;
  lng: number;
  t: number;
  accuracy: number | null;
  speed: number | null;
};

// gap: จุดแรกหลังกดพัก ไม่ลากเส้นและไม่นับระยะจากจุดก่อนหน้า
export type Point = { lat: number; lng: number; t: number; gap?: true };

export type Track = {
  points: Point[];
  distance: number; // เมตร
  since: number; // เวลาที่เริ่มหรือกดวิ่งต่อครั้งล่าสุด
  seenAt: number; // เวลาของสัญญาณที่ใช้ได้ครั้งล่าสุด
  lostMs: number; // เวลารวมที่สัญญาณขาดเกิน LOST_AFTER_MS
};

/** ยอดของทั้งเดือนหรือทั้งปี bars เป็นเมตรต่อวันหรือต่อเดือน far คือระยะของรอบที่ไกลสุด */
export type Period = { span: 'month' | 'year'; key: string; name: string; bars: number[]; count: number; far: number };

export type Run = {
  id: string;
  startedAt: number;
  distance: number;
  activeMs: number;
  lostMs: number;
  points: Point[];
  // มีเฉพาะรอบบนลู่วิ่ง points ว่าง และ steps ไม่มีเมื่อเครื่องนับก้าวไม่ได้
  indoor?: true;
  steps?: number;
  walked?: number;
  period?: Period; // มีเฉพาะการ์ดสรุป (periodRun ใน report.ts) ไม่ใช่รอบจริง
};

export const hasRoute = (run: Run) => run.points.length > 1 && run.distance > 0;

type Dot = { x: number; y: number };

const MAX_ACCURACY = 30; // เมตร
// เมตร เลือกจากการจำลอง: 10 นับเกินเพราะ GPS แกว่ง 20 ขึ้นไปตัดโค้งจนนับขาด
const MIN_STEP = 15;
const MAX_SPEED = 8; // เมตร/วินาที
const STILL_SPEED = 0.3; // เมตร/วินาที
export const LOST_AFTER_MS = 20_000;
const PACE_WINDOW_MS = 30_000;

const rad = (deg: number) => (deg * Math.PI) / 180;

export function metersBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6_371_008.8 * Math.asin(Math.sqrt(h));
}

export function startTrack(now: number): Track {
  return { points: [], distance: 0, since: now, seenAt: now, lostMs: 0 };
}

export function resumeTrack(track: Track, now: number): Track {
  return { ...track, since: now, seenAt: now };
}

/** ปิดช่วงวิ่ง ถ้าสัญญาณ (หรือก้าวบนลู่) หายอยู่ตอนกดพัก จะไม่มีสัญญาณถัดไปมานับให้ จึงต้องนับตรงนี้ */
export function pauseTrack(track: Track, now: number): Track {
  const silence = now - track.seenAt;
  return silence > LOST_AFTER_MS ? { ...track, lostMs: track.lostMs + silence } : track;
}

// 6 ตำแหน่งละเอียดราว 10 ซม. และทำให้ไฟล์รอบวิ่งเล็กลงหนึ่งในสี่
const round = (degrees: number) => Math.round(degrees * 1e6) / 1e6;

export function missingMeters(before: Track, activeMs: number, after: Track, indoor: boolean) {
  const silence = after.seenAt - before.seenAt;
  const counted = activeMs - before.lostMs;
  if (silence <= 60_000 || counted < 120_000 || before.distance < 200) return 0;
  const line = indoor ? 0 : after.distance - before.distance;
  // กลับมาที่เดิมอาจแค่หยุดพัก
  if (!indoor && line < 30) return 0;
  const missing = (before.distance * silence) / counted - line;
  return missing < 30 ? 0 : Math.min(missing, (4 * silence) / 1000);
}

export function addFix(track: Track, fix: Fix): Track {
  // iOS ส่งตำแหน่งเก่าที่จำไว้มาก่อนเสมอ และส่ง accuracy ติดลบเมื่อค่าใช้ไม่ได้
  if (fix.t < track.since || fix.t < track.seenAt) return track;
  if (fix.accuracy === null || fix.accuracy <= 0 || fix.accuracy > MAX_ACCURACY) return track;

  const silence = fix.t - track.seenAt;
  const seen = {
    ...track,
    seenAt: fix.t,
    lostMs: track.lostMs + (silence > LOST_AFTER_MS ? silence : 0),
  };
  const point: Point = { lat: round(fix.lat), lng: round(fix.lng), t: fix.t };
  const last = track.points.at(-1);
  if (!last) return { ...seen, points: [point] };
  if (last.t < track.since) return { ...seen, points: [...track.points, { ...point, gap: true }] };

  // speed เป็น -1 เมื่อเครื่องไม่รู้ความเร็ว จึงต้องไม่นับว่าหยุดนิ่ง
  if (fix.speed !== null && fix.speed >= 0 && fix.speed < STILL_SPEED) return seen;
  const step = metersBetween(last, fix);
  if (step < MIN_STEP || step / ((fix.t - last.t) / 1000) > MAX_SPEED) return seen;
  return { ...seen, points: [...track.points, point], distance: track.distance + step };
}

/** วินาทีต่อกิโลเมตร หรือ null เมื่อยังวิ่งสั้นเกินกว่าจะบอกได้ */
export function pace(distance: number, ms: number) {
  return distance < 50 || ms <= 0 ? null : ms / distance;
}

/** เพซช่วง 30 วินาทีล่าสุด คนเดินได้จุดใหม่ช้า ถ้ายังไม่ครบสองช่วงจุดจึงมองย้อนถึง 60 วินาที */
export function recentPace(points: Point[], now: number) {
  let distance = 0;
  let from = now;
  for (let i = points.length - 1; i > 0; i--) {
    if (points[i].gap || points[i - 1].t < now - (distance < 2 * MIN_STEP ? 2 * PACE_WINDOW_MS : PACE_WINDOW_MS)) break;
    distance += metersBetween(points[i - 1], points[i]);
    from = points[i - 1].t;
  }
  if (distance < 20) return null;
  // จุดใหม่มาทุก MIN_STEP เมตร ระหว่างรอจุดถัดไปจึงวิ่งเพิ่มได้ไม่เกินนั้น ค่าหลังทำให้เพซช้าลงเมื่อหยุดยืน
  return Math.max((points[points.length - 1].t - from) / distance, (now - from) / (distance + MIN_STEP));
}

/** เมตรต่อวินาที ของสองจุดติดกันที่เร็วที่สุด ไม่นับข้ามช่วงพัก */
export const topSpeed = (points: Point[]) =>
  points.reduce((top, p, i) => (i === 0 || p.gap ? top : Math.max(top, (metersBetween(points[i - 1], p) * 1000) / (p.t - points[i - 1].t))), 0);

/** พิกัดบนกรอบ width x height เหนืออยู่บน แยกเส้นตามช่วงที่กดพัก */
export function routeShape(points: Point[], width: number, height: number, pad: number) {
  if (points.length < 2) return null;
  const k = Math.cos(rad(points[0].lat));
  const xs = points.map((p) => p.lng * k);
  const ys = points.map((p) => -p.lat);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  if (spanX === 0 && spanY === 0) return null;
  const scale = Math.min(
    spanX ? (width - 2 * pad) / spanX : Infinity,
    spanY ? (height - 2 * pad) / spanY : Infinity,
  );
  const at = (i: number) => ({
    x: width / 2 + (xs[i] - minX - spanX / 2) * scale,
    y: height / 2 + (ys[i] - minY - spanY / 2) * scale,
  });
  const d = points
    .map((p, i) => `${i === 0 || p.gap ? 'M' : 'L'}${at(i).x.toFixed(1)} ${at(i).y.toFixed(1)}`)
    .join('');
  const lines: Dot[][] = [];
  points.forEach((p, i) => (i === 0 || p.gap ? lines.push([at(i)]) : lines.at(-1)!.push(at(i))));
  return { d, lines, start: at(0), end: at(points.length - 1) };
}

/** จุดที่ห่างกัน gap ไปตามเส้น พร้อมทิศที่กำลังไปเป็นเรเดียน */
export function stepsAlong(lines: Dot[][], gap: number) {
  return lines.flatMap((line) => {
    const steps = [line[0]];
    let left = gap;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const long = Math.hypot(b.x - a.x, b.y - a.y);
      let gone = 0;
      for (; long - gone >= left; left = gap) {
        gone += left;
        steps.push({ x: a.x + ((b.x - a.x) * gone) / long, y: a.y + ((b.y - a.y) * gone) / long });
      }
      left -= long - gone;
    }
    // วัดทิศจากก้าวก่อนถึงก้าวถัดไป GPS แกว่งแล้วรอยเท้าจะได้ไม่บิดไปมา
    return steps.map((step, i) => {
      const [a, b] = [steps[i - 1] ?? step, steps[i + 1] ?? (i ? step : line.at(-1)!)];
      return { ...step, turn: Math.atan2(b.y - a.y, b.x - a.x) };
    });
  });
}

export const formatKm = (meters: number) => (Math.floor(meters / 10) / 100).toFixed(2);

export function formatTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** 6:24 หรือ -:-- เมื่อยังไม่มีค่าหรือช้ากว่า 30 นาทีต่อกิโล */
export function formatPace(secPerKm: number | null) {
  return secPerKm === null || secPerKm > 1800 ? '-:--' : formatTime(secPerKm * 1000);
}
