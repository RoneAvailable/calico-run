import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Point, Run, Track } from './track';

export type Draft = { startedAt: number; activeMs: number; track: Track };

const RUN = 'calico:run:';
const DRAFT = 'calico:draft';
const FEEDBACK = 'calico:feedback';
const FEEDBACK_DRAFT = 'calico:feedback-draft';

export type Feedback = { t: number; text: string };

const numbers = (...values: unknown[]) => values.every(Number.isFinite);
const isPoints = (v: any): v is Point[] =>
  Array.isArray(v) && v.every((p) => numbers(p?.lat, p?.lng, p?.t));
const isRun = (v: any): v is Run =>
  typeof v?.id === 'string' &&
  numbers(v.startedAt, v.distance, v.activeMs, v.lostMs) &&
  isPoints(v.points);
const isDraft = (v: any): v is Draft =>
  numbers(v?.startedAt, v?.activeMs, v?.track?.distance, v?.track?.since, v?.track?.seenAt, v?.track?.lostMs) &&
  isPoints(v.track.points);

const isFeedback = (v: any): v is Feedback => numbers(v?.t) && typeof v.text === 'string';

function parse<T>(text: string | null, ok: (v: unknown) => v is T) {
  try {
    const value: unknown = JSON.parse(text ?? 'null');
    return ok(value) ? value : null;
  } catch {
    return null;
  }
}

export async function loadRuns(): Promise<Run[]> {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(RUN));
  // อ่านทีละ key เพราะ multiGet ล้มทั้งชุดเมื่อมีไฟล์เสียแค่ไฟล์เดียว
  const texts = await Promise.all(keys.map((key) => AsyncStorage.getItem(key).catch(() => null)));
  return texts
    .map((text) => parse(text, isRun))
    .filter((run) => run !== null)
    .sort((a, b) => b.startedAt - a.startedAt);
}

export const saveRun = (run: Run) => AsyncStorage.setItem(RUN + run.id, JSON.stringify(run));

export const deleteRun = (id: string) => AsyncStorage.removeItem(RUN + id);

export const loadDraft = async () => parse(await AsyncStorage.getItem(DRAFT), isDraft);

export const saveDraft = (d: Draft) => AsyncStorage.setItem(DRAFT, JSON.stringify(d));

export const clearDraft = () => AsyncStorage.removeItem(DRAFT);

export const loadFeedback = async () =>
  (parse(await AsyncStorage.getItem(FEEDBACK), Array.isArray) ?? []).filter(isFeedback).slice(0, 50);

export const loadFeedbackDraft = async () => (await AsyncStorage.getItem(FEEDBACK_DRAFT)) ?? '';

export const saveFeedbackDraft = (text: string) => AsyncStorage.setItem(FEEDBACK_DRAFT, text);

export const saveFeedback = (list: Feedback[]) =>
  AsyncStorage.setItem(FEEDBACK, JSON.stringify(list.slice(0, 50)));
