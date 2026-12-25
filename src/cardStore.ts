import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleanTemp, readShow, type Show } from './cardDetails.ts';
import { readLayout, readLibrary, type Change, type Layout, type Library } from './library.ts';
import { DAY_MS, RECENT_DAYS } from './report.ts';
import { readStickers, type Sticker } from './stickers.ts';

export type Photo = { uri: string; width: number; height: number };
/** รูปที่ผู้ใช้เอามาเป็นสติกเกอร์ ใช้ได้กับทุกการ์ด */
export type Cutout = Photo & { id: string };
// x, y คือจุดบนรูป (0-1) ที่อยู่กลางกรอบ ตำแหน่งจึงคงเดิมเมื่อเปลี่ยนแบบการ์ด
export type Framing = { x: number; y: number; zoom: number };

/** การ์ดที่แต่งไว้ของรอบหนึ่ง แบบและขนาดเก็บเป็นชื่อ */
export type Design = {
  template: string;
  format: string;
  title: string;
  place: string;
  stickers: Sticker[];
  show: Show;
  when: string;
  temp: string;
  framing: Framing;
  mine: string; // id ของแบบของฉันที่ใส่อยู่ '' คือจัดเอง
  kept: { [mine: string]: Layout }; // ที่จัดไว้กับแบบอื่น แตะกลับไปแล้วยังอยู่
};

const DESIGN = 'calico:card:';
const TIDIED = 'calico:tidied'; // เวลาที่ล้างครั้งก่อน
const LIBRARY = 'calico:library';
const LONGEST = 2160; // พิกเซล การ์ดกว้าง 1080 จึงยังซูมได้โดยไม่แตก
const SHORTEST = 1920; // ด้านสั้นยังเต็มความสูงสตอรี่ ไม่งั้นพาโนรามาเบลอ
const MOST = 16_000_000; // พิกเซลทั้งรูป เกิน 4096x4096 แล้ว canvas ของ iOS ว่างเปล่า
const PHOTO_WAIT = 5000; // ms ปกติราว 100
const CUTOUT = 'cutout:'; // อยู่กล่องเดียวกับรูปบนการ์ด ซึ่งใช้เลขของรอบวิ่งเป็นชื่อ จึงไม่ต้องขึ้นรุ่นฐานข้อมูล
const CUTOUT_SIZE = 640; // พิกเซลด้านยาว

// ที่ลงเครื่องไม่สำเร็จ กดกลับแล้วเปิดใหม่ยังอยู่ จนกว่าจะปิดแอป
const texts = new Map<string, string>();
const photos = new Map<string, Photo>();
const cutouts = new Map<string, Cutout>();
let library: Library | null = null;

const finite = (...values: unknown[]) => values.every(Number.isFinite);

/** ค่าไหนเสีย หาย หรือใช้ไม่ได้แล้ว ใช้ของการ์ดเปล่าแทนเฉพาะค่านั้น */
export function readDesign(text: string | null, blank: Design, templates: string[], formats: string[], pets: string[]): Design {
  let old: any = null;
  try {
    old = JSON.parse(text ?? 'null');
  } catch {}
  const pick = <T,>(ok: boolean, value: T, or: T) => (ok ? value : or);
  const { framing, when } = old ?? {};
  const template = old?.template === 'สติกเกอร์' ? 'จัดเอง' : old?.template; // ชื่อเดิมของแบบนี้
  return {
    template: pick(templates.includes(template), template, blank.template),
    format: pick(formats.includes(old?.format), old?.format, blank.format),
    title: pick(typeof old?.title === 'string', old?.title, blank.title),
    place: pick(typeof old?.place === 'string', old?.place, blank.place),
    stickers: readStickers(old?.stickers, blank.stickers, pets),
    show: readShow(old?.show, blank.show),
    when: pick(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(when) && finite(Date.parse(when)), when, blank.when),
    temp: pick(typeof old?.temp === 'string', cleanTemp(String(old?.temp)), blank.temp),
    // x, y เลยขอบได้นิดหน่อยตอนลากสุดทาง หน้าการ์ดดันกลับเข้ามาเอง
    framing: finite(framing?.x, framing?.y) && framing.zoom >= 1 && framing.zoom <= 4 ? { x: framing.x, y: framing.y, zoom: framing.zoom } : blank.framing,
    mine: pick(typeof old?.mine === 'string', old?.mine, blank.mine),
    kept: Object.fromEntries(
      Object.entries(old?.kept ?? {}).flatMap(([id, value]) => {
        const layout = readLayout(value, pets);
        return layout ? [[id, layout]] : [];
      }),
    ),
  };
}

export const loadDesign = async (id: string) => texts.get(id) ?? (await AsyncStorage.getItem(DESIGN + id));

export async function saveDesign(id: string, design: Design) {
  const text = JSON.stringify({ ...design, savedAt: Date.now() });
  texts.set(id, text);
  await AsyncStorage.setItem(DESIGN + id, text);
  texts.delete(id);
}

/** คิวที่ทำทีละอย่างตามลำดับที่สั่ง */
export function queue() {
  let last: Promise<unknown> = Promise.resolve();
  return <T,>(work: () => Promise<T>) => {
    const mine = last.then(work);
    last = mine.catch(() => {});
    return mine;
  };
}

const inTurn = queue(); // งานของรูป ลบหรือเปิดใหม่ระหว่างที่ยังย่อรูปอยู่จึงไม่แซงกัน
const inTray = queue(); // งานของรูปสติกเกอร์ แยกคิวจะได้ไม่ต้องรอรูปบนการ์ด
const inOrder = queue(); // งานของแบบกับดาว แยกคิวเพราะรูปอาจช้าหลายวินาที

export async function loadLibrary(pets: string[]): Promise<Library> {
  if (library) return library;
  const text = await AsyncStorage.getItem(LIBRARY);
  let old: unknown = null;
  try {
    old = JSON.parse(text ?? 'null');
  } catch {}
  return readLibrary(old, pets);
}

/** แก้จากของล่าสุดในเครื่องเสมอ เปิดแอปไว้สองแท็บจึงไม่เขียนทับแบบของกันและกัน */
export const changeLibrary = (change: Change, pets: string[]) =>
  inOrder(async () => {
    const next = change(await loadLibrary(pets));
    library = next;
    await AsyncStorage.setItem(LIBRARY, JSON.stringify(next));
    library = null;
  });

const answer = <T,>(request: IDBRequest<T>) =>
  new Promise<T>((done, fail) => {
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });

// ฐานข้อมูลที่ไม่ตอบเลยต้องไม่ขวางหน้าการ์ดและรูปถัดไป
function inTime<T>(work: Promise<T>) {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, stop) => {
    timer = setTimeout(() => stop(new Error(`รอรูปเกิน ${PHOTO_WAIT} ms`)), PHOTO_WAIT);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

// เปิดใหม่ทุกครั้ง เพราะ iOS ตัดฐานข้อมูลที่เปิดค้างไว้ตอนสลับแอป
async function photoBox<T>(mode: IDBTransactionMode, work: (box: IDBObjectStore) => IDBRequest<T>) {
  const opening = indexedDB.open('calico', 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore('photos');
  const db = await inTime(answer(opening));
  try {
    const change = db.transaction('photos', mode);
    // ที่เต็มอาจเพิ่งรู้ตอนลงเครื่องจริง ซึ่งช้ากว่าตอนที่คำสั่งตอบกลับ
    const written = new Promise<void>((done, fail) => {
      change.oncomplete = () => done();
      change.onabort = () => fail(change.error);
    });
    const [result] = await inTime(Promise.all([answer(work(change.objectStore('photos'))), written]));
    return result;
  } finally {
    db.close();
  }
}

const openImage = (uri: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => fail(new Error('อ่านรูปไม่ได้'));
    image.src = uri;
  });

/** ขนาดรูปที่เก็บลงเครื่อง ไม่ขยายเกินของเดิม */
export function storedSize(width: number, height: number) {
  const enough = Math.max(LONGEST / Math.max(width, height), SHORTEST / Math.min(width, height));
  const scale = Math.min(1, enough, Math.sqrt(MOST / (width * height)));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

async function shrink(uri: string, back: string) {
  const image = await openImage(uri);
  const canvas = document.createElement('canvas');
  const { width, height } = Object.assign(canvas, storedSize(image.naturalWidth, image.naturalHeight));
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = back; // JPEG ไม่มีพื้นใส ไม่ทาก่อนจะกลายเป็นสีดำ
  paint.fillRect(0, 0, width, height);
  paint.drawImage(image, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
  if (!blob) throw new Error('ย่อรูปไม่ได้');
  return blob.arrayBuffer(); // Safari โหมดส่วนตัวเก็บ Blob ลง IndexedDB ไม่ได้ เก็บได้แต่ไบต์
}

/** back คือสีพื้นหลังรูปบนการ์ด */
export const savePhoto = (id: string, photo: Photo, back: string) =>
  inTurn(async () => {
    photos.set(id, photo);
    const bytes = await shrink(photo.uri, back);
    await photoBox('readwrite', (box) => box.put(bytes, id));
    photos.delete(id);
  });

export const loadPhoto = (id: string) =>
  inTurn(async (): Promise<Photo | null> => {
    const held = photos.get(id);
    if (held) return held;
    const bytes = await photoBox<ArrayBuffer | undefined>('readonly', (box) => box.get(id));
    if (!bytes) return null;
    const uri = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
    const { naturalWidth: width, naturalHeight: height } = await openImage(uri);
    return { uri, width, height };
  });

/** เลิกใช้รูปนี้บนจอแล้ว คืนหน่วยความจำ เว้นแต่ยังไม่ได้ลงเครื่อง */
export const dropPhoto = (id: string, photo: Photo) =>
  inTurn(async () => {
    if (photos.get(id) !== photo) URL.revokeObjectURL(photo.uri);
  });

/** ย่อรูปที่เลือกมาเป็นสติกเกอร์ PNG พื้นใสจึงยังใส และเป็น data: จึงวาดได้ตอนไม่มีเน็ต */
export async function makeCutout(uri: string): Promise<Cutout> {
  const image = await openImage(uri).finally(() => URL.revokeObjectURL(uri));
  const { naturalWidth, naturalHeight } = image;
  const scale = Math.min(1, CUTOUT_SIZE / Math.max(naturalWidth, naturalHeight));
  const canvas = document.createElement('canvas');
  const { width, height } = Object.assign(canvas, { width: Math.max(1, Math.round(naturalWidth * scale)), height: Math.max(1, Math.round(naturalHeight * scale)) });
  const paint = canvas.getContext('2d')!;
  paint.imageSmoothingQuality = 'high';
  paint.drawImage(image, 0, 0, width, height);
  return { id: CUTOUT + Date.now(), uri: canvas.toDataURL('image/png'), width, height };
}

export const isCutout = (v: any): v is Cutout =>
  typeof v?.id === 'string' && v.id.startsWith(CUTOUT) && String(v.uri).startsWith('data:image/') && v.width > 0 && v.height > 0;

export const saveCutout = (cutout: Cutout) =>
  inTray(async () => {
    cutouts.set(cutout.id, cutout);
    await photoBox('readwrite', (box) => box.put(cutout, cutout.id));
    cutouts.delete(cutout.id);
  });

/** มี trouble คือเปิดกล่องไม่ได้ ได้แค่รูปที่ยังไม่ลงเครื่อง ห้ามนับว่ารูปอื่นถูกเอาออกไปแล้ว */
export const loadCutouts = () =>
  inTray(async () => {
    let trouble: unknown;
    const saved = await photoBox<Cutout[]>('readonly', (box) => box.getAll(IDBKeyRange.bound(CUTOUT, `${CUTOUT}~`))).catch((error) => {
      trouble = error;
      return [];
    });
    // รูปที่ลงเครื่องช้าเกินเวลาอยู่ทั้งสองที่
    const all = new Map([...saved.filter(isCutout), ...cutouts.values()].map((cutout) => [cutout.id, cutout]));
    return { cutouts: [...all.values()], trouble };
  });

export const removeCutout = (id: string) =>
  inTray(async () => {
    cutouts.delete(id);
    await photoBox('readwrite', (box) => box.delete(id));
  });

export async function removeCard(id: string) {
  texts.delete(id);
  const photoGone = inTurn(async () => {
    const held = photos.get(id);
    if (held) URL.revokeObjectURL(held.uri);
    photos.delete(id);
    await photoBox('readwrite', (box) => box.delete(id));
  });
  await Promise.all([AsyncStorage.removeItem(DESIGN + id), photoGone]);
}

/** ล้างแบบและรูปที่ไม่ได้แต่งต่อครบ 30 วัน คืนจำนวนใบ รอบวิ่งเก็บอยู่คนละ key จึงไม่ถูกแตะ */
export async function tidyCards(now = Date.now()) {
  const before = Number(await AsyncStorage.getItem(TIDIED));
  await AsyncStorage.setItem(TIDIED, String(now));
  // เวลาถอยหลังหรือข้ามไปเกิน 30 วัน นาฬิกาอาจเพี้ยน วันที่บนการ์ดเชื่อไม่ได้ ทุกใบเริ่มนับใหม่วันนี้
  const steady = before <= now && before >= now - RECENT_DAYS * DAY_MS;
  const designs = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(DESIGN)).map((key) => key.slice(DESIGN.length));
  // รูปที่ไม่มีแบบคู่กันเพราะตอนนั้นที่เก็บเต็ม ก็ต้องเริ่มนับวันด้วย ไม่งั้นค้างในเครื่องตลอดไป
  const photoIds = await inTurn(() => photoBox('readonly', (box) => box.getAllKeys())).catch(() => []);
  let gone = 0;
  let trouble: unknown;
  // รูปสติกเกอร์ไม่ใช่ของการ์ดใบไหน อยู่จนกว่าจะเอาออกจากถาดเอง
  for (const id of new Set([...designs, ...photoIds.map(String).filter((key) => !key.startsWith(CUTOUT))])) {
    try {
      let old: any = null;
      try {
        old = JSON.parse((await AsyncStorage.getItem(DESIGN + id)) ?? 'null');
      } catch {}
      // แต่งไว้ก่อนมีวันที่กำกับก็เริ่มนับวันนี้
      if (!steady || !finite(old?.savedAt)) await AsyncStorage.setItem(DESIGN + id, JSON.stringify({ ...old, savedAt: now }));
      else if (old.savedAt < now - RECENT_DAYS * DAY_MS) {
        await removeCard(id);
        gone++;
      }
    } catch (error) {
      trouble = error; // ใบอื่นยังต้องได้ล้างต่อ ใบนี้ลองใหม่ตอนเปิดแอปครั้งหน้า
    }
  }
  if (trouble) throw trouble;
  return gone;
}
