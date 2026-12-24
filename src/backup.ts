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

export const packRuns = (runs: Run[], now: number) => JSON.stringify({ app: APP, version: 1, savedAt: now, runs });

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
