import AsyncStorage from '@react-native-async-storage/async-storage';

export type Entry = { t: number; event: string; detail: string };

const KEY = 'calico:log';
const MAX = 300;

async function load(): Promise<Entry[]> {
  try {
    const saved: unknown = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
    return Array.isArray(saved) ? saved.filter((e) => Number.isFinite(e?.t) && typeof e.event === 'string') : [];
  } catch {
    return [];
  }
}

let entries = load();

const keep = (next: Entry[]) => {
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {}); // log เต็มหรือเขียนไม่ได้ ต้องไม่ทำให้แอปสะดุด
  return next;
};

/** จดเหตุการณ์ไว้อ่านย้อนหลัง อยู่ในเครื่องเท่านั้น ห้ามใส่พิกัด ชื่อสถานที่ หรือข้อความที่ผู้ใช้พิมพ์ */
export function log(event: string, detail: unknown = '') {
  const entry = { t: Date.now(), event, detail: detail instanceof Error ? `${detail.name}: ${detail.message}` : String(detail) };
  entries = entries.then((list) => keep([...list, entry].slice(-MAX)));
}

export const readLog = () => entries;

export function clearLog() {
  entries = entries.then(() => keep([]));
}
