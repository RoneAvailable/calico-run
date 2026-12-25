import AsyncStorage from '@react-native-async-storage/async-storage';
import { isBody, type Body } from './kcal.ts';
import { isRun } from './backup.ts';
import { queue } from './cardStore.ts';
import { newCode } from './feedback.ts';
import { packPoints, unpackPoints } from './pointPack.ts';
import { FIRST_TRIP, isTrip, notAhead, type Trip } from './journey.ts';
import type { Point, Run, Track } from './track.ts';
import { isStepLength, isWalkFit, type Stride } from './steps.ts';

// indoor steps walked มีเฉพาะรอบบนลู่วิ่ง walked คือก้าวที่เป็นจังหวะเดิน
export type Draft = { startedAt: number; activeMs: number; track: Track; indoor?: true; steps?: number; walked?: number };

/** indoor: ครั้งล่าสุดเลือกลู่วิ่ง */
export type Treadmill = { indoor: boolean } & Stride;

const RUN = 'calico:run:';
const DRAFT = 'calico:draft';
const SPARE = 'calico:spare';
const FEEDBACK = 'calico:feedback';
const FEEDBACK_DRAFT = 'calico:feedback-draft';
const UNSENT = 'calico:feedback-unsent';
const TREADMILL = 'calico:treadmill';
const VOICE = 'calico:voice';
const TRIP = 'calico:trip';
const BEST = 'calico:best';
const BODY = 'calico:body';

/**
 * code มีเฉพาะที่ส่งเข้าแบบฟอร์ม ส่งทางแอปอื่นหรือก่อนมีแบบฟอร์มไม่มี
 * reply: ไม่มี = ยังไม่เห็นในกล่องของคนทำแอป · '' = ได้รับแล้ว ยังไม่ตอบ
 * shared: ส่งแบบฟอร์มไม่รู้ผล แล้วหันไปส่งทางแอปอื่น · lost: ผ่านไปนานแล้วยังไม่เห็นในกล่อง
 */
export type Feedback = { t: number; text: string; code?: string; reply?: string; unread?: boolean; shared?: boolean; lost?: boolean };
type Unsent = { text: string; code: string };

const numbers = (...values: unknown[]) => values.every(Number.isFinite);
const isPoints = (v: any): v is Point[] =>
  Array.isArray(v) && v.every((p) => numbers(p?.lat, p?.lng, p?.t));
const isDraft = (v: any): v is Draft =>
  numbers(v?.startedAt, v?.activeMs, v?.track?.distance, v?.track?.since, v?.track?.seenAt, v?.track?.lostMs, v?.steps ?? 0, v?.walked ?? 0) &&
  isPoints(v.track.points);

const isMeters = (v: unknown): v is number => numbers(v) && (v as number) >= 0;

const isTreadmill = (v: any): v is Treadmill =>
  typeof v?.indoor === 'boolean' && (v.step === undefined || isStepLength(v.step)) && (v.walk === undefined || isWalkFit(v.walk));

const isSwitch = (v: unknown): v is boolean => typeof v === 'boolean';

const isFeedback = (v: any): v is Feedback =>
  numbers(v?.t) && typeof v.text === 'string' && [v.code, v.reply].every((s) => s === undefined || typeof s === 'string');

const isUnsent = (v: any): v is Unsent => typeof v?.text === 'string' && typeof v.code === 'string';

function parse<T>(text: string | null, ok: (v: unknown) => v is T) {
  try {
    const value: unknown = JSON.parse(text ?? 'null');
    return ok(value) ? value : null;
  } catch {
    return null;
  }
}

/** รอบที่เก็บก่อน 0.3.0 จุดยังเป็น array ปกติ */
function readRun(text: string | null) {
  const run = parse(text, (v): v is any => typeof v === 'object');
  if (typeof run?.points === 'string') run.points = unpackPoints(run.points);
  return isRun(run) ? run : null;
}

export async function loadRuns(): Promise<Run[]> {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(RUN));
  // อ่านทีละ key เพราะ multiGet ล้มทั้งชุดเมื่อมีไฟล์เสียแค่ไฟล์เดียว
  const texts = await Promise.all(keys.map((key) => AsyncStorage.getItem(key).catch(() => null)));
  return texts
    .map(readRun)
    .filter((run) => run !== null)
    .sort((a, b) => b.startedAt - a.startedAt);
}

export const saveRun = (run: Run) =>
  AsyncStorage.setItem(RUN + run.id, JSON.stringify({ ...run, points: packPoints(run.points) }));

// จองไว้ระหว่างกู้ไฟล์สำรอง พอสำหรับร่างกับรอบจริงของมาราธอนหนึ่งรอบ ถ้ากู้จนเต็ม รอบถัดไปจะกดจบไม่ได้
export const holdRoom = () => AsyncStorage.setItem(SPARE, ' '.repeat(450_000));

export const freeRoom = () => AsyncStorage.removeItem(SPARE);

export const deleteRun = (id: string) => AsyncStorage.removeItem(RUN + id);

/** ร่างที่ถูกบีบตอนที่เต็มก็เปิดได้ */
export async function loadDraft() {
  const draft = parse(await AsyncStorage.getItem(DRAFT), (v): v is any => typeof v === 'object');
  if (typeof draft?.track?.points === 'string') draft.track.points = unpackPoints(draft.track.points);
  return isDraft(draft) ? draft : null;
}

// ช่องว่างท้ายร่างคือที่จองไว้ให้รอบจริง รอบบนลู่ไม่มีจุดให้บีบ บีบร่างแล้วจึงต้องได้ที่จากตรงนี้
const ROOM = ' '.repeat(400);

export const saveDraft = (d: Draft) => AsyncStorage.setItem(DRAFT, JSON.stringify(d) + ROOM);

export const clearDraft = () => AsyncStorage.removeItem(DRAFT);

/**
 * เก็บรอบที่วิ่งจบ ที่เต็มก็บีบร่างซึ่งใหญ่กว่ารอบจริงหลายเท่า แล้วลองอีกครั้ง
 * ไม่ลบร่างก่อนรอบลงเครื่อง เพราะเขียนร่างคืนอาจพังด้วย พังหรือแอปถูกปิดจังหวะไหนรอบนี้จึงยังอยู่
 */
export async function finishRun(run: Run) {
  // จำนวนก้าวเดินอยู่ในร่างตอนพัก ถ้าร่างเก่าเกินไปให้ใช้ความเร็วเฉลี่ยแทน
  if (run.indoor && run.steps && run.walked === undefined) {
    const d = await loadDraft().catch(() => null);
    if (d?.indoor && d.startedAt === run.startedAt && Math.round(d.steps ?? 0) === run.steps && d.walked !== undefined) {
      run = { ...run, walked: Math.round(d.walked) };
    }
  }
  try {
    await saveRun(run);
  } catch (error) {
    const draft = await loadDraft();
    if (!draft) throw error;
    await AsyncStorage.setItem(DRAFT, JSON.stringify({ ...draft, track: { ...draft.track, points: packPoints(draft.track.points) } }));
    await saveRun(run);
  }
  return run;
}

export const loadBest = async () => parse(await AsyncStorage.getItem(BEST), isMeters) ?? 0;

/** มีแต่เพิ่ม เปิดไว้สองแท็บหรือเปิดรายการรอบเก่าไม่ได้ ค่าที่น้อยกว่าก็ไม่ทับ */
export async function raiseBest(meters: number) {
  if (meters > (await loadBest())) await AsyncStorage.setItem(BEST, String(meters));
}

export const loadBody = async () => parse(await AsyncStorage.getItem(BODY), isBody);
export const saveBody = (body: Body | null) => body ? AsyncStorage.setItem(BODY, JSON.stringify(body)) : AsyncStorage.removeItem(BODY);

export async function loadTreadmill(): Promise<Treadmill> {
  const saved = parse(await AsyncStorage.getItem(TREADMILL), isTreadmill) ?? { indoor: false };
  const body = await loadBody().catch(() => null);
  return { ...saved, cm: body?.cm };
}

// ส่วนสูงอยู่กับน้ำหนักที่เดียว ลบแล้วต้องไม่เหลือในค่าลู่วิ่ง
export const saveTreadmill = ({ indoor, step, walk }: Treadmill) => AsyncStorage.setItem(TREADMILL, JSON.stringify({ indoor, step, walk }));

/** เสียงบอกกิโลเปิดอยู่ไหม null คือยังไม่เคยเลือก */
export const loadVoice = async () => parse(await AsyncStorage.getItem(VOICE), isSwitch);

export const saveVoice = (on: boolean) => AsyncStorage.setItem(VOICE, JSON.stringify(on));

export async function loadTrip() {
  const stored = parse(await AsyncStorage.getItem(TRIP), isTrip) ?? FIRST_TRIP;
  const trip = notAhead(stored, Date.now());
  // บันทึกไม่ได้ก็ใช้เส้นนี้ไปก่อน เปิดครั้งหน้าค่อยแก้ใหม่
  if (trip !== stored) await saveTrip(trip).catch(() => {});
  return trip;
}

export const saveTrip = (trip: Trip) => AsyncStorage.setItem(TRIP, JSON.stringify(trip));

export const loadFeedback = async () =>
  (parse(await AsyncStorage.getItem(FEEDBACK), Array.isArray) ?? []).filter(isFeedback).slice(0, 50);

export const loadFeedbackDraft = async () => (await AsyncStorage.getItem(FEEDBACK_DRAFT)) ?? '';

export const saveFeedbackDraft = (text: string) => AsyncStorage.setItem(FEEDBACK_DRAFT, text);

const inOrder = queue();

/** ทีละงาน คำตอบที่เพิ่งมากับข้อความที่เพิ่งส่งจะได้ไม่เขียนทับกัน */
export const changeFeedback = (change: (old: Feedback[]) => Feedback[]) =>
  inOrder(async () => AsyncStorage.setItem(FEEDBACK, JSON.stringify(change(await loadFeedback()).slice(0, 50))));

let unsent: Unsent | null = null; // ที่เก็บเต็มก็ยังได้รหัสเดิม

/** รหัสของข้อความนี้ที่เคยส่งแล้วไม่รู้ผล */
export async function triedCode(text: string) {
  unsent ??= parse(await AsyncStorage.getItem(UNSENT).catch(() => null), isUnsent);
  return unsent?.text === text ? unsent.code : undefined;
}

/** ส่งไม่ผ่านแล้วกดส่งข้อความเดิมอีก ต้องได้รหัสเดิม เพราะครั้งก่อนอาจถึงแล้วแต่เครื่องไม่รู้ */
export async function codeFor(text: string) {
  const tried = await triedCode(text);
  if (tried) return tried;
  unsent = { text, code: newCode() };
  await AsyncStorage.setItem(UNSENT, JSON.stringify(unsent)).catch(() => {});
  return unsent.code;
}

export async function forgetCode() {
  unsent = null;
  await AsyncStorage.removeItem(UNSENT).catch(() => {});
}
