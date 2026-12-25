import { isCutout, type Cutout } from './cardStore.ts';
import { isBody, type Body } from './kcal.ts';
import { isTrip, isUnchosen, type Trip } from './journey.ts';
import { cutoutsOf, readLibrary, type Library } from './library.ts';
import { isStepLength, isWalkFit, type Stride } from './steps.ts';
import type { Run } from './track.ts';

// ไฟล์สำรองเป็น JSON ล้วน เผื่อวันหนึ่งต้องเปิดอ่านเองโดยไม่มีแอป
const APP = 'calico-run';

const numbers = (...values: unknown[]) => values.every(Number.isFinite);

/** ใช้ทั้งตอนอ่านจากเครื่องและจากไฟล์สำรอง รอบที่เสียต้องไม่ทำให้ทั้งแอปเปิดไม่ขึ้น */
export const isRun = (v: any): v is Run =>
  typeof v?.id === 'string' &&
  numbers(v.startedAt, v.distance, v.activeMs, v.lostMs) &&
  Array.isArray(v.points) &&
  v.points.every((p: any) => numbers(p?.lat, p?.lng, p?.t));

/** แบบของฉัน ดาว และรูปสติกเกอร์ที่แบบใช้ ไฟล์ที่ทำก่อน 0.6.0 ไม่มี */
export type Extras = { library: Library; cutouts: Cutout[] };

/** best: เมตรที่เคยวิ่งมาทั้งหมด · pet: น้องที่เลือกเอง ไฟล์ที่ทำก่อน 0.8.0 ไม่มี และก่อน 0.8.1 ไม่มี walk */
export type Own = { best?: number; pet?: string; body?: Body } & Pick<Stride, 'step' | 'walk'>;

export const packRuns = (runs: Run[], now: number, extras?: Extras, trip?: Trip, { best, step, walk, pet, body }: Own = {}) =>
  JSON.stringify({ app: APP, version: 1, savedAt: now, runs, trip, best, step, walk, pet, body, ...(extras && { library: extras.library, cutouts: cutoutsOf(extras.library, extras.cutouts) }) });

/** คืนเฉพาะรอบที่ยังไม่มีในเครื่อง ไฟล์ที่ไม่ใช่ของแอปนี้ได้ null */
export function unpackRuns(text: string, have: Run[]) {
  let file: any;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  if (file?.app !== APP || !Array.isArray(file.runs)) return null;
  const ids = new Set(have.map((run) => run.id));
  const fresh = new Map<string, Run>();
  for (const run of file.runs) if (isRun(run) && !ids.has(run.id)) fresh.set(run.id, run);
  return [...fresh.values()];
}

/** ใช้หลัง unpackRuns บอกแล้วว่าเป็นไฟล์ของแอปนี้ */
export function unpackExtras(text: string, pets: string[]): Extras {
  const file = JSON.parse(text);
  const library = readLibrary(file.library, pets);
  return { library, cutouts: cutoutsOf(library, (Array.isArray(file.cutouts) ? file.cutouts : []).filter(isCutout)) };
}

/** ค่าไหนเสียหรือไม่มีได้ undefined เฉพาะค่านั้น */
export function unpackOwn(text: string, pets: string[]): Own {
  const { best, step, walk, pet, body } = JSON.parse(text);
  return {
    best: numbers(best) ? best : undefined,
    step: isStepLength(step) ? step : undefined,
    walk: isWalkFit(walk) ? walk : undefined,
    pet: pets.includes(pet) ? pet : undefined,
    ...(isBody(body) && { body }),
  };
}

/** ทริปที่เลือกเอง ไม่ได้เลือกหรือไฟล์ที่ไม่มีได้ null */
export function unpackTrip(text: string) {
  const { trip } = JSON.parse(text);
  return isTrip(trip) && !isUnchosen(trip) ? trip : null;
}
