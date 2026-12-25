// แบบของฉัน ดาว โน้ต และจำนวนครั้งที่ใช้ เป็นข้อมูลล้วน อ่านเขียนเครื่องอยู่ใน cardStore.ts
// แบบของแอปใช้ชื่อเป็น key แบบของฉันใช้ id เป็น key จึงเปลี่ยนชื่อได้โดยดาวไม่หาย
import type { Cutout } from './cardStore.ts';
import { readShow, SHOW, type Show } from './cardDetails.ts';
import { seasonAt } from './season.ts';
import { cleanWords, isBubble, isDecor, type DecorPick } from './decorList.ts';
import { FACTS, KCAL, MEDAL, readStickers, type Sticker } from './stickers.ts';

/** หน้าตาของการ์ดแบบ "จัดเอง" ไม่มีรูปถ่ายและข้อความที่พิมพ์ จึงใช้กับรอบไหนก็ได้ */
export type Layout = { stickers: Sticker[]; show: Show };
export type Mine = Layout & { id: string; name: string };
export type Rating = { stars: number; note: string };
export type Use = { count: number; at: number };
export type Library = {
  recentDecor: DecorPick[];
  mine: Mine[]; // ใหม่อยู่หน้า
  ratings: { [key: string]: Rating };
  uses: { [key: string]: Use };
  more: boolean; // กาง "แต่งเพิ่ม" ค้างไว้
  dragged: boolean; // เคยลากของบนการ์ดแล้ว ไม่ต้องสอนซ้ำ
  told: string; // รอบล่าสุดที่บอกไปแล้วว่าเซฟ
};
export type Change = (old: Library) => Library;
export type Named = { key: string; name: string };
export type Order = 'stars' | 'recent';

export const ALL = 'ทั้งหมด';
export const GROUPS = [ALL, 'ล่าสุด', 'ใช้บ่อย', 'ของฉัน', 'สติกเกอร์', 'เส้นทาง', 'รถไฟ', 'ของสะสม', 'เทศกาล', 'เรียบ'];
export const MOST_MINE = 30; // แบบละไม่เกินราว 7 KB รวมแล้วยังเหลือที่ให้รอบวิ่ง
export const LONGEST_NAME = 24;
export const LONGEST_NOTE = 200;
export const EMPTY: Library = { recentDecor: [], mine: [], ratings: {}, uses: {}, more: false, dragged: false, told: '' };

const MINE = 'mine:';
const NO_NAME = 'แบบของฉัน';
// แบบใหม่ที่ยังไม่อยู่ในนี้ได้หมวด "เรียบ" และค้นด้วยชื่อไทยได้อย่างเดียว
const KINDS: { [name: string]: string | undefined } = {
  คริสต์มาส: 'เทศกาล',
  ข้ามปี: 'เทศกาล',
  วิ่งแล้วกิน: 'ของสะสม',
  ฟ้าหลังวิ่ง: 'เรียบ',
  ริมหน้าต่าง: 'รถไฟ',
  จัดเอง: 'สติกเกอร์',
  เส้นทาง: 'เส้นทาง',
  เส้นใส: 'เส้นทาง',
  นีออน: 'เส้นทาง',
  รอยเท้า: 'เส้นทาง',
  แถบข้อมูล: 'เส้นทาง',
  ตั๋วรถไฟ: 'รถไฟ',
  ป้ายสถานี: 'รถไฟ',
  หนังสือพิมพ์: 'รถไฟ',
  โปสการ์ด: 'รถไฟ',
  ปฏิทินรถไฟ: 'รถไฟ',
  ใบเสร็จ: 'ของสะสม',
  เครื่องเล่นเพลง: 'ของสะสม',
  สมุดภาพ: 'ของสะสม',
  ป้ายเลขวิ่ง: 'ของสะสม',
};
const ENGLISH: { [name: string]: string | undefined } = {
  คริสต์มาส: 'christmas xmas snow santa',
  ข้ามปี: 'new year countdown fireworks',
  วิ่งแล้วกิน: 'food cafe coffee drink tea boba เดินแล้วกิน กาแฟ ชาไทย ชานมไข่มุก',
  ฟ้าหลังวิ่ง: 'sky sunrise sunset clouds night ดาว เมฆ',
  ริมหน้าต่าง: 'train window countryside วิว',
  จัดเอง: 'custom free sticker',
  สามสี: 'calico cat plain',
  โพลารอยด์: 'polaroid plain',
  เส้นทาง: 'route map',
  เส้นใส: 'route clear line white transparent story',
  นีออน: 'route neon night glow light',
  รอยเท้า: 'route paw footprint map trail picnic',
  แถบข้อมูล: 'route data stats bar strip story',
  เรียบ: 'plain simple minimal',
  ตั๋วรถไฟ: 'train ticket',
  ป้ายสถานี: 'train station sign',
  หนังสือพิมพ์: 'newspaper news train',
  โปสการ์ด: 'postcard train',
  ปฏิทินรถไฟ: 'train calendar summary month year total',
  ใบเสร็จ: 'receipt bill shop split paper',
  เครื่องเล่นเพลง: 'music player song playlist',
  สมุดภาพ: 'scrapbook diary journal photo route map tape paper',
  ป้ายเลขวิ่ง: 'race bib number marathon event',
};

export const isMine = (key: string) => key.startsWith(MINE);
export const newId = () => MINE + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const kindOf = ({ key }: Named) => (isMine(key) ? 'สติกเกอร์' : (KINDS[key] ?? 'เรียบ'));

// NFKC ทำให้สระอำที่พิมพ์สองแบบเป็นตัวเดียวกัน
const plain = (text: string) => text.normalize('NFKC').toLowerCase();
const tight = (text: string) => plain(text).replace(/\s/g, '');

/** แบบของเทศกาลที่กำลังฉลองอยู่ */
export function seasonCard(now = Date.now()) {
  const season = seasonAt(now);
  return season && (season === 'christmas' ? 'คริสต์มาส' : 'ข้ามปี');
}

export function inGroup<T extends Named>(items: T[], group: string, library: Library, now = Date.now()): T[] {
  const { uses } = library;
  const used = () => ordered(items.filter(({ key }) => uses[key]), 'recent', library);
  if (group === ALL) {
    const first = items.find((item) => item.key === seasonCard(now));
    if (!first) return items;
    const rest = items.filter((item) => item !== first);
    // การ์ดสรุปเปิดมาที่ปฏิทินเสมอ ช่องแรกจึงต้องเป็นปฏิทินต่อไป
    return rest[0]?.key === 'ปฏิทินรถไฟ' ? [rest[0], first, ...rest.slice(1)] : [first, ...rest];
  }
  if (group === 'ล่าสุด') return used();
  if (group === 'ใช้บ่อย') return used().sort((a, b) => uses[b.key].count - uses[a.key].count);
  if (group === 'ของฉัน') return items.filter(({ key }) => isMine(key));
  return items.filter((item) => kindOf(item) === group);
}

// แถวแบบใต้การ์ดตอนยังไม่เคยใช้อะไร แบบอื่นเข้าแถวได้เมื่อถูกใช้
const WITH_ROUTE = ['เส้นใส', 'สามสี', 'รอยเท้า', 'จัดเอง', 'ใบเสร็จ', 'โพลารอยด์'];
const NO_ROUTE = ['สามสี', 'ใบเสร็จ', 'จัดเอง', 'โพลารอยด์', 'ป้ายเลขวิ่ง', 'เรียบ'];
export const FEW = 6; // แถวยาวกว่านี้คนเลื่อนหาไม่เจอ

/** แถวแบบใต้การ์ด ใช้บ่อยมาก่อน · items มีเฉพาะแบบที่ใช้ได้แล้ว fresh คือแบบที่เพิ่งได้ ต้องเห็นโดยไม่ต้องเลื่อน */
export function shortList<T extends Named>(items: T[], library: Library, route: boolean, fresh: string[] = []): T[] {
  const [first, ...rest] = [...inGroup(items, 'ใช้บ่อย', library).map(({ key }) => key), ...(route ? WITH_ROUTE : NO_ROUTE)];
  return [...new Set([first, ...fresh, ...rest])].flatMap((key) => items.find((item) => item.key === key) ?? []).slice(0, FEW);
}

/** แบบของแอปที่การ์ดใบใหม่เริ่มใช้ รอบที่มีเส้นทางต้องเห็นเส้นทางตั้งแต่แรก */
export function firstPick(items: Named[], library: Library, route: boolean) {
  const drawn = (item: Named) => !route || item.key === 'จัดเอง' || kindOf(item) === 'เส้นทาง';
  return shortList(items, library, route).find((item) => !isMine(item.key) && drawn(item))?.key ?? (route ? WITH_ROUTE : NO_ROUTE)[0];
}

/** ที่ยังไม่มีดาวหรือไม่เคยใช้อยู่ท้าย เท่ากันเรียงตามเดิม */
export function ordered<T extends Named>(items: T[], by: Order | null, { ratings, uses }: Library): T[] {
  if (!by) return items;
  const rank = ({ key }: T) => (by === 'stars' ? ratings[key]?.stars : uses[key]?.at) ?? 0;
  return [...items].sort((a, b) => rank(b) - rank(a));
}

/** ต้องเจอทุกคำ คำไหนอยู่ในชื่อไทย ชื่ออังกฤษ หรือหมวดก็ได้ */
export function search<T extends Named>(items: T[], text: string): T[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    const all = [item.name, ENGLISH[item.key] ?? '', kindOf(item), isMine(item.key) ? 'ของฉัน mine sticker' : ''].map(tight);
    return words.every((word) => all.some((part) => part.includes(word)));
  });
}

export const tidyName = (name: string) => name.trim().replace(/\s+/g, ' ');
const taken = (name: string, others: string[]) => others.some((other) => tight(other) === tight(name));

/** เหตุที่ใช้ชื่อนี้ไม่ได้ ใช้ได้คืน null */
export function nameProblem(name: string, others: string[]) {
  const length = tidyName(name).length;
  if (!length) return 'ตั้งชื่อก่อนนะ';
  if (length > LONGEST_NAME) return `ชื่อยาวได้ไม่เกิน ${LONGEST_NAME} ตัว`;
  return taken(name, others) ? 'มีแบบชื่อนี้แล้ว ลองชื่ออื่นนะ' : null;
}

/** ชื่อจากไฟล์สำรองที่ซ้ำกับในเครื่อง เติมเลขต่อท้ายให้ */
function freeName(name: unknown, others: string[]) {
  const base = (typeof name === 'string' && tidyName(name).slice(0, LONGEST_NAME)) || NO_NAME;
  let free = base;
  for (let n = 2; taken(free, others); n++) free = `${base.slice(0, LONGEST_NAME - ` ${n}`.length)} ${n}`;
  return free;
}

const without = <T,>(all: { [key: string]: T }, gone: string) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== gone));

export const addMine = (mine: Mine): Change => (old) => ({ ...old, mine: [mine, ...old.mine] });
export const editMine = (id: string, change: Partial<Omit<Mine, 'id'>>): Change => (old) => ({ ...old, mine: old.mine.map((m) => (m.id === id ? { ...m, ...change } : m)) });
export const dropMine = (id: string): Change => (old) => ({ ...old, mine: old.mine.filter((m) => m.id !== id), ratings: without(old.ratings, id), uses: without(old.uses, id) });
export const rate = (key: string, rating: Partial<Rating>): Change => (old) => ({ ...old, ratings: { ...old.ratings, [key]: { ...(old.ratings[key] ?? { stars: 0, note: '' }), ...rating } } });
export const unrate = (key: string): Change => (old) => ({ ...old, ratings: without(old.ratings, key) });
export const countUse = (key: string, now: number): Change => (old) => ({ ...old, uses: { ...old.uses, [key]: { count: (old.uses[key]?.count ?? 0) + 1, at: now } } });

export function sameLayout(a: Layout, b: Layout) {
  // ลำดับของฟิลด์เปลี่ยนหลังอ่านกลับจากเครื่อง จึงเรียงก่อนเทียบ
  const flat = ({ stickers, show }: Layout) => JSON.stringify([...stickers, show].map((part) => Object.entries(part).sort()));
  return flat(a) === flat(b);
}

const OFF = FACTS.map((kind): Sticker => (kind === 'medal' ? MEDAL : kind === 'kcal' ? KCAL : { id: kind, kind, on: false, x: 0.5, y: 0.5, size: 1, turn: 0 }));

/** null คือเสียจนไม่เหลืออะไรให้ใช้ */
export const readLayout = (old: any, pets: string[]): Layout | null =>
  Array.isArray(old?.stickers) ? { stickers: readStickers(old.stickers, OFF, pets), show: readShow(old.show, SHOW) } : null;

const list = (value: unknown): any[] => (Array.isArray(value) ? value : []);

function recentDecor(items: unknown): DecorPick[] {
  const kept: DecorPick[] = [];
  for (const item of list(items)) {
    if (!isDecor(item?.decor)) continue;
    const decor = item.decor;
    const words = typeof item.words === 'string' ? cleanWords(item.words) : '';
    if (isBubble(decor) ? !words : item.words !== undefined) continue;
    if (kept.some((p) => p.decor === decor && (p.words ?? '') === words)) continue;
    kept.push(words ? { decor, words } : { decor });
    if (kept.length === 4) break;
  }
  return kept;
}

export const rememberDecor = (pick: DecorPick): Change => (old) => ({ ...old, recentDecor: recentDecor([pick, ...old.recentDecor]) });

/** ใช้ทั้งกับของในเครื่องและไฟล์สำรอง อันไหนเสียทิ้งเฉพาะอันนั้น */
export function readLibrary(old: any, pets: string[]): Library {
  const mine: Mine[] = [];
  for (const m of list(old?.mine)) {
    const layout = readLayout(m, pets);
    if (!layout || typeof m.id !== 'string' || !isMine(m.id) || mine.some(({ id }) => id === m.id) || mine.length >= MOST_MINE) continue;
    mine.push({ id: m.id, name: freeName(m.name, mine.map(({ name }) => name)), ...layout });
  }
  const pick = <T,>(all: any, read: (value: any) => T | null) =>
    Object.fromEntries(
      Object.entries(all ?? {}).flatMap(([key, value]) => {
        const good = isMine(key) && !mine.some(({ id }) => id === key) ? null : read(value); // แบบถูกลบไปแล้ว ดาวไม่ต้องค้าง
        return good ? [[key, good]] : [];
      }),
    ) as { [key: string]: T };
  return {
    mine,
    recentDecor: recentDecor(old?.recentDecor),
    ratings: pick(old?.ratings, (r) => (Number.isInteger(r?.stars) && r.stars >= 1 && r.stars <= 5 ? { stars: r.stars, note: typeof r.note === 'string' ? r.note.slice(0, LONGEST_NOTE) : '' } : null)),
    uses: pick(old?.uses, (u) => (Number.isInteger(u?.count) && u.count > 0 && Number.isFinite(u.at) ? { count: u.count, at: u.at } : null)),
    more: old?.more === true,
    dragged: old?.dragged === true,
    told: typeof old?.told === 'string' ? old.told : '',
  };
}

/** รวมของจากไฟล์สำรอง ของในเครื่องชนะเสมอ กู้ไฟล์เดิมซ้ำจึงไม่มีอะไรเพิ่ม · names คือชื่อแบบของแอป */
export function merge(have: Library, file: Library, names: string[]): Library {
  const mine = [...have.mine];
  for (const m of file.mine) {
    if (mine.length < MOST_MINE && !mine.some(({ id }) => id === m.id)) mine.push({ ...m, name: freeName(m.name, [...names, ...mine.map(({ name }) => name)]) });
  }
  const kept = <T,>(all: { [key: string]: T }) => Object.entries(all).filter(([key]) => !isMine(key) || mine.some(({ id }) => id === key));
  const uses = { ...have.uses };
  // ใช้ค่าที่มากกว่า ไม่บวกกัน เพราะไฟล์สำรองนับรอบเดิมไว้แล้ว
  for (const [key, use] of kept(file.uses)) uses[key] = { count: Math.max(use.count, uses[key]?.count ?? 0), at: Math.max(use.at, uses[key]?.at ?? 0) };
  return { ...have, mine, uses, recentDecor: recentDecor([...have.recentDecor, ...file.recentDecor]), ratings: { ...Object.fromEntries(kept(file.ratings)), ...have.ratings } };
}

/** รูปสติกเกอร์ที่แบบของฉันใช้อยู่ */
export const cutoutsOf = (library: Library, cutouts: Cutout[]) =>
  cutouts.filter(({ id }) => library.mine.some(({ stickers }) => stickers.some((s) => s.kind === 'cutout' && s.cutout === id)));

/** ข้อความที่ฝากไว้ในหน้าความคิดเห็น คนส่งได้อ่านก่อนส่ง */
export const ratingText = (items: Named[], library: Library) =>
  [
    'ดาวของแบบการ์ด ⭐',
    ...ordered(items, 'stars', library).flatMap(({ key, name }) => {
      const rating = library.ratings[key];
      const note = rating?.note.trim();
      return rating ? [`${'★'.repeat(rating.stars)}${'☆'.repeat(5 - rating.stars)} ${name}${isMine(key) ? ' (แบบของฉัน)' : ''}${note ? ` · ${note}` : ''}`] : [];
    }),
  ].join('\n');
