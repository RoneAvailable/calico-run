import { arabic } from './cardDetails.ts';

// นับก้าวจากแรงสั่นของมือถือ โดยหาจังหวะที่ซ้ำกันในสี่วินาทีล่าสุด ไม่ได้นับยอดคลื่นทีละยอด
// ก้าวที่มีสองยอด หรือเท้าซ้ายขวาแรงไม่เท่ากัน จึงยังนับถูก

const TICK = 20; // มิลลิวินาที เครื่องส่งค่ามาไม่สม่ำเสมอ จึงเกลี่ยลงช่องเวลาเท่ากันก่อน
const WINDOW = 200; // ช่อง = 4 วินาที
const HOP = 25; // คิดใหม่ทุกครึ่งวินาที
const MAX_GAP = 500; // ขาดนานกว่านี้คือล็อกจอหรือสลับแอป เดาก้าวระหว่างนั้นไม่ได้
const SMOOTH = 80; // มิลลิวินาที กรองสองชั้น เหลือแต่จังหวะตัวขึ้นลง ไม่เอาแรงกระแทกแหลมกับเสียงมอเตอร์

// เกณฑ์ข้างล่างเลือกจากสัญญาณจำลองใน steps.test.ts กับข้อมูลเดิน วิ่ง และอยู่นิ่งจาก iPhone จริง 24 คน (ชุดข้อมูล MotionSense)
const FASTEST = 27; // ช่องต่อสองก้าว = 222 ก้าว/นาที
const SLOWEST = 73; // = 82 ก้าว/นาที
const MIN_SHAKE = 0.35; // เมตร/วินาที² หลังกรอง วางบนลู่ก็สั่นตามจังหวะเท้า แต่เบากว่าถือหรือพกไว้กับตัว
const RHYTHM = 0.4; // 1 คือซ้ำกันเป๊ะ
const STEP_SHAKE = 0.7; // แรงเฉพาะส่วนที่ซ้ำทุกก้าว ยอดที่สองของคนเดินช้าที่ถือเครื่องไว้เบากว่านี้
const RUN_SHAKE = 3; // แรงขนาดนี้คือวิ่ง คนเดินช้าไปไม่ถึง

export type Beat = { steps: number; cadence: number }; // steps เป็นเศษได้ ปัดตอนแสดง · cadence ก้าวต่อนาที

/** ความเหมือนกันของคลื่นกับตัวมันเองเมื่อเลื่อนไป lag ช่อง -1 ถึง 1 */
function likeness(wave: number[], lag: number) {
  let both = 0;
  let early = 0;
  let late = 0;
  for (let i = lag; i < wave.length; i++) {
    both += wave[i] * wave[i - lag];
    early += wave[i - lag] ** 2;
    late += wave[i] ** 2;
  }
  return both / Math.sqrt(early * late || 1);
}

const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

function shake(values: number[]) {
  const middle = average(values);
  return Math.sqrt(average(values.map((v) => (v - middle) ** 2)));
}

/** จำนวนช่องต่อหนึ่งก้าว กับช่องแรกและช่องสุดท้ายที่มีแรงก้าว หรือ null เมื่อไม่ใช่จังหวะก้าว */
function findSteps(raw: number[]) {
  const force = shake(raw);
  if (force < MIN_SHAKE) return null;
  // ก้าวมีแรงทุกวินาที ถ้ามีวินาทีที่เงียบคือกระแทกเป็นครั้ง ๆ หรือเพิ่งเริ่มหรือเพิ่งหยุด
  for (let i = 0; i < WINDOW; i += WINDOW / 4) if (shake(raw.slice(i, i + WINDOW / 4)) < force * 0.4) return null;

  const middle = average(raw);
  const wave = raw.map((v) => v - middle);
  const at = new Map<number, number>();
  const like = (lag: number) => {
    if (!at.has(lag)) at.set(lag, likeness(wave, lag));
    return at.get(lag)!;
  };
  const near = (lag: number) => Math.max(like(lag - 1), like(lag), like(lag + 1));
  // หาคาบของสองก้าว (ซ้ายกับขวา) เพราะพกข้างเดียว สองข้างแรงไม่เท่ากัน
  for (let pair = FASTEST; pair <= SLOWEST; pair++) {
    const [before, top, after] = [like(pair - 1), like(pair), like(pair + 1)];
    if (top < RHYTHM || top < before || top < after) continue;
    // เลื่อนครึ่งคาบคือเทียบเท้าสองข้าง ถ้าไม่คล้ายกันเลย อาจเป็นแขนที่แกว่งทับจังหวะก้าว หรือเป็นก้าวเดียวของคนเดินช้าซึ่งจะนับเกินเท่าตัว
    // อย่างหลังมีแรงทุกครึ่งคาบแค่เบา ๆ หรือเลื่อนไปอีกก้าวจนเจอเท้าเดิมแล้วคล้ายขึ้น
    const same = near(Math.round(pair / 2));
    const faint = (force ** 2 * (1 + same)) / 2 < STEP_SHAKE ** 2;
    if (same < -0.1 && (faint || (force < RUN_SHAKE && near(2 * pair) > top + 0.03))) continue;
    const period = (pair + (before - after) / (2 * (before - 2 * top + after) || 1)) / 2;
    const loud = (v: number) => Math.abs(v) > force / 2;
    return { period, first: wave.findIndex(loud), last: wave.findLastIndex(loud) };
  }
  return null;
}

/** คืนฟังก์ชันที่ป้อนค่าความเร่งรวมแรงโน้มถ่วงทีละค่า (t เป็นมิลลิวินาที) ได้ก้าวที่เพิ่งนับเพิ่ม หรือ null */
export function stepCounter() {
  let wave: number[] = [];
  let last: { t: number; once: number; v: number } | null = null; // กรองแล้วหนึ่งชั้น และสองชั้น
  let next = 0; // เวลาของช่องถัดไป
  let counted = 0; // นับก้าวถึงเวลานี้แล้ว

  return function add(t: number, x: number, y: number, z: number): Beat | null {
    // ขนาดรวมไม่ขึ้นกับว่าถือเครื่องหันทางไหน
    const force = Math.hypot(x, y, z);
    if (!Number.isFinite(t + force) || (last && t <= last.t)) return null;
    if (!last || t - last.t > MAX_GAP) {
      wave = [];
      last = { t, once: force, v: force };
      next = counted = t;
      return null;
    }
    const share = 1 - Math.exp((last.t - t) / SMOOTH);
    const once = last.once + (force - last.once) * share;
    const v = last.v + (once - last.v) * share;
    let steps = 0;
    let cadence = 0;
    for (; next <= t; next += TICK) {
      wave.push(last.v + ((v - last.v) * (next - last.t)) / (t - last.t));
      if (wave.length < WINDOW + HOP) {
        if (wave.length !== WINDOW) continue;
      } else wave = wave.slice(HOP);
      const found = findSteps(wave);
      if (!found) continue;
      // เจอจังหวะแล้วนับย้อนรวมสี่วินาทีแรกที่ยังไม่กล้านับ ไม่รวมช่วงยืนนิ่งที่หัวหรือท้าย
      const start = next - WINDOW * TICK;
      const from = Math.max(counted, start + found.first * TICK);
      const to = Math.max(from, start + (found.last + 1) * TICK);
      steps += (to - from) / (found.period * TICK);
      cadence = 60_000 / (found.period * TICK);
      counted = to;
    }
    last = { t, once, v };
    return steps > 0 ? { steps, cadence } : null;
  };
}

// ก้าวละกี่เมตร: วิ่งเหยาะ 8 กม./ชม. ใช้ 1,951 ก้าวต่อไมล์ (Hoeger และคณะ, ACSM's Health & Fitness Journal 12(1), 2008)
// ไม่ผูกกับจังหวะก้าว เพราะในงานเดียวกัน วิ่ง 8 ถึง 12 กม./ชม. จังหวะเพิ่มแค่ราว 7% แต่ก้าวยาวขึ้นราว 40%
export const STEP_LENGTH = 1609.344 / 1951;

/** ของที่จำจากระยะที่ลู่เคยบอก · step: ก้าววิ่งกี่เมตร · walk: ก้าวเดินยาวเป็นกี่เท่าของคนทั่วไป */
export type Stride = { step?: number; walk?: number; cm?: number };

const WALK_BELOW = 140; // ก้าวต่อนาที
export const isWalk = (cadence: number) => cadence < WALK_BELOW;
export const isStepLength = (v: unknown): v is number => typeof v === 'number' && v >= 0.3 && v <= 1.8;
export const isWalkFit = (v: unknown): v is number => typeof v === 'number' && v >= 0.6 && v <= 1.6;

/**
 * ก้าวนี้กี่เมตร คนเดินเร็วขึ้นก้าวก็ยาวขึ้นด้วย ใช้ก้าววิ่งกับคนเดินระยะจะเกินราวหนึ่งในสี่
 * จากงานเดียวกัน: ก้าวต่อไมล์ = 1,949 (ชาย 1,916) + 63.4 x นาทีต่อไมล์ - 14.1 x ส่วนสูงเป็นนิ้ว คิดที่ 163 ซม. กึ่งกลางชายหญิง
 */
export const strideAt = (cadence: number, { cm = 163, step = STEP_LENGTH * (cm / 163), walk = cm / 163 }: Stride) =>
  isWalk(cadence) ? 1.56 * (1 - 63.4 / cadence) * walk : step;

/** ก้าวจริงของคนนี้จากระยะที่ลู่บอก หรือ null เมื่อวิ่งสั้นไปหรือนับก้าวได้ไม่ตลอดรอบ */
export function learnStepLength(meters: number, steps: number, activeMs: number, lostMs: number) {
  const length = meters / steps;
  const cadence = steps / (activeMs / 60_000);
  // ก้าวยาวเกินเมตรแต่จังหวะแค่เดิน คือนับได้ครึ่งเดียว จำไว้แล้วรอบหน้าระยะจะเกินเท่าตัว
  const halved = cadence < 130 && length > 1;
  const heard = cadence >= 80 && !halved && lostMs <= activeMs * 0.05;
  return steps >= 500 && heard && isStepLength(length) ? length : null;
}

/** จำจากรอบที่เดินหรือวิ่งเกือบทั้งรอบเท่านั้น รอบที่ปนกันบอกไม่ได้ว่าก้าวไหนที่กะผิด · guess: ระยะที่กะไว้ด้วย known */
export function learnStride(meters: number, guess: number, steps: number, walked: number, activeMs: number, lostMs: number, known: Stride): Stride {
  const length = learnStepLength(meters, steps, activeMs, lostMs);
  if (!length) return known;
  if (walked <= steps * 0.1) return { ...known, step: length };
  const walk = ((known.walk ?? (known.cm ?? 163) / 163) * meters) / guess;
  return walked >= steps * 0.9 && isWalkFit(walk) ? { ...known, walk } : known;
}

export type Unit = 'เมตร' | 'กม.';

/** ระยะที่พิมพ์มา รับ 5 5.2 5,2 และเลขไทย คืนเป็นเมตร หรือ null เมื่ออ่านไม่ออกหรือไม่อยู่ใน 10 เมตรถึง 100 กม. */
export function readDistance(text: string, unit: Unit) {
  const plain = arabic(text).trim().replace(',', '.');
  const meters = /^(\d+\.?\d*|\.\d+)$/.test(plain) ? Math.round(Number(plain) * (unit === 'กม.' ? 1000 : 1)) : NaN;
  return meters >= 10 && meters <= 100_000 ? meters : null;
}
