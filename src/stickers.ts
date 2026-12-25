import { cleanWords, isBubble, isDecor, type DecorId } from './decorList.ts';

// ของที่แปะบนการ์ดแบบ "จัดเอง" เป็นรายการเดียว เรียงจากล่างขึ้นบน
// ในรายการไม่มีข้อความหรือข้อมูลของรอบวิ่ง จึงยกทั้งรายการไปใช้กับการ์ดใบไหนก็ได้

// ของใหม่ต่อท้ายเสมอ ลำดับท้ายต้องตรงกับ STICKERS การ์ดเก่าที่ถูกเติมของใหม่จะได้ยังเท่ากับแบบเดิม
export const FACTS = ['route', 'distance', 'title', 'place', 'time', 'pace', 'date', 'clock', 'temp', 'medal', 'stack', 'kcal'] as const;
/** สีหน้าของน้อง ตรงกับชื่อไฟล์ใน assets/pets/moods */
export const FACES = ['normal', 'happy', 'love', 'funny', 'shocked', 'sleepy', 'sad'] as const;
/** แบบเส้นของสติกเกอร์เส้นทาง ไม่มีค่าคือเส้นสีของน้องขอบขาวแบบแรกสุด */
export const LINES = ['white', 'neon', 'paws', 'dashes'] as const;
export type Fact = (typeof FACTS)[number];
export type Line = (typeof LINES)[number];
export type Face = (typeof FACES)[number];

export const SMALLEST = 0.4;
export const BIGGEST = 3;
export const MOST = 12; // น้องไม่เกินเท่านี้ รูปที่เอามาเองก็ไม่เกินเท่านี้ วิดีโอถ่ายทีละชิ้น ยิ่งมากยิ่งช้า
const SNAP = 6; // องศา หมุนเกือบตรงแล้วให้ตรงเลย
const STEP = 15; // องศาต่อหนึ่งแตะ

export type Box = { width: number; height: number };
type Point = { x: number; y: number };
// x, y คือสัดส่วนของที่ว่างในการ์ด: 0 ชิดซ้ายหรือบน 1 ชิดขวาหรือล่าง
// ค่าในช่วงนี้จึงอยู่ในการ์ดเสมอ แม้เปลี่ยนขนาดการ์ดหรือชื่อยาวขึ้น
export type Spot = Point & { size: number; turn: number };
type What =
  | { kind: Fact; on: boolean; line?: Line }
  | { kind: 'pet'; pet: string; face: Face }
  | { kind: 'cutout'; cutout: string }
  | { kind: 'decor'; decor: DecorId; words?: string };
export type Sticker = Spot & { id: string } & What;
export type Extra = Exclude<What, { on: boolean }>;

/** ตราสถิติ อยู่ที่เดียวกันทั้งการ์ดเปล่า การ์ดเก่า และแบบของฉันที่เก็บไว้ก่อนมีตรา ไม่งั้นการ์ดที่ไม่ได้แตะจะดูเหมือนถูกแก้จากแบบ */
export const MEDAL: Sticker = { id: 'medal', kind: 'medal', on: true, x: 0.08, y: 0.53, size: 0.8, turn: 0 };

export const KCAL = { id: 'kcal', kind: 'kcal', on: false, x: 0.48, y: 0.405, size: 1, turn: 0 } satisfies Sticker;

// แบบจำตำแหน่ง ส่วนการเปิดแคลเป็นสิทธิ์ของการ์ดแต่ละใบ
export const withKcal = (stickers: Sticker[], on: boolean) =>
  stickers.map((s) => s.kind === 'kcal' && s.on !== on ? { ...s, on } : s);

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** ความกว้างและความสูงของชิ้นนี้กินที่ในการ์ดเท่าไร ส่วนที่ขยายเกินขนาดปกติล้นขอบการ์ดได้ จึงไม่นับ */
export function lean({ size, turn }: Pick<Spot, 'size' | 'turn'>) {
  const angle = (turn * Math.PI) / 180;
  const kept = Math.min(1, size);
  return { along: kept * Math.abs(Math.cos(angle)), across: kept * Math.abs(Math.sin(angle)) };
}

function room(spot: Spot, box: Box): Box {
  const { along, across } = lean(spot);
  return { width: along * box.width + across * box.height, height: across * box.width + along * box.height };
}

export function centerOf(spot: Spot, box: Box, card: Box): Point {
  const own = room(spot, box);
  return { x: own.width / 2 + spot.x * (card.width - own.width), y: own.height / 2 + spot.y * (card.height - own.height) };
}

/** วางให้จุดกลางอยู่ที่ at หรือใกล้ที่สุดที่ยังอยู่ในการ์ด */
function centerAt<T extends Spot>(spot: T, at: Point, box: Box, card: Box): T {
  const own = room(spot, box);
  const share = (n: number, used: number, all: number) => clamp((n - used / 2) / Math.max(1, all - used), 0, 1);
  return { ...spot, x: share(at.x, own.width, card.width), y: share(at.y, own.height, card.height) };
}

/** เปลี่ยนขนาดหรือมุมโดยจุดกลางอยู่ที่เดิม */
export const reshape = <T extends Spot>(spot: T, change: Partial<Pick<Spot, 'size' | 'turn'>>, box: Box, card: Box): T =>
  centerAt({ ...spot, ...change }, centerOf(spot, box, card), box, card);

/** เหลือ -180 ถึง 180 และดูดเข้าหา 0 */
function settle(turn: number) {
  const short = turn - 360 * Math.round(turn / 360);
  return Math.abs(short) <= SNAP ? 0 : short;
}

export const nextTurn = (turn: number) => settle((Math.round(turn / STEP) + 1) * STEP);
export const resized = (size: number, times: number) => clamp(size * times, SMALLEST, BIGGEST);

/** แบบเส้นถัดไป ครบแล้ววนกลับมาแบบแรกสุด ซึ่งไม่มีฟิลด์นี้ จะได้เทียบกับแบบที่เก็บไว้ก่อนหน้านี้แล้วเท่ากัน */
export function nextLine(sticker: Sticker): Sticker {
  if (!('on' in sticker)) return sticker;
  const { line, ...old } = sticker;
  const next = LINES[line ? LINES.indexOf(line) + 1 : 0];
  return next ? { ...old, line: next } : old;
}

/** นิ้วบนการ์ด: จุดกลาง ระยะห่าง และมุมเป็นองศา นิ้วเดียวมี gap เป็น 0 */
export type Fingers = Point & { count: number; gap: number; angle: number };

/** จุดนี้อยู่บนสติกเกอร์ไหม spare คือระยะเผื่อรอบตัว */
export function covers(spot: Spot, at: Point, box: Box, card: Box, spare: number) {
  const center = centerOf(spot, box, card);
  const angle = (spot.turn * Math.PI) / 180;
  const [right, down] = [at.x - center.x, at.y - center.y];
  return (
    Math.abs(right * Math.cos(angle) + down * Math.sin(angle)) <= (box.width * spot.size) / 2 + spare &&
    Math.abs(down * Math.cos(angle) - right * Math.sin(angle)) <= (box.height * spot.size) / 2 + spare
  );
}

/**
 * จุดบนสติกเกอร์ที่นิ้วจับไว้ตอนเริ่ม ต้องอยู่ใต้นิ้วเสมอ
 * นิ้วเดียวที่ขยับไม่เกิน slop คือแตะเฉย ๆ พ้นแล้วเร่งตามจนทันนิ้ว จะได้ไม่กระโดด
 */
export function follow<T extends Spot>(from: T, start: Fingers, now: Fingers, box: Box, card: Box, slop = 0): T {
  const two = start.gap > 0 && now.gap > 0;
  const away = Math.hypot(now.x - start.x, now.y - start.y);
  const share = two ? 1 : away > slop ? Math.min(1, 1.2 * (1 - slop / away)) : 0;
  if (!share) return from;
  const size = two ? resized(from.size, now.gap / start.gap) : from.size;
  const turn = two ? settle(from.turn + now.angle - start.angle) : from.turn;
  const old = centerOf(from, box, card);
  const angle = ((turn - from.turn) * Math.PI) / 180;
  const [right, down] = [old.x - start.x, old.y - start.y].map((n) => (n * size) / from.size);
  const at = {
    x: start.x + (now.x - start.x) * share + right * Math.cos(angle) - down * Math.sin(angle),
    y: start.y + (now.y - start.y) * share + right * Math.sin(angle) + down * Math.cos(angle),
  };
  return centerAt({ ...from, size, turn }, at, box, card);
}

/** น้องที่มากับการ์ดเปล่าและยังไม่ถูกแตะ เปลี่ยนเป็นน้องที่เลือกอยู่ตอนนี้ · blank คือการ์ดเปล่าของตอนนี้ */
export function followPet(stickers: Sticker[], blank: Sticker[]): Sticker[] {
  const now = blank.find((s) => s.kind === 'pet')!;
  const same = (s: Sticker) => s.kind === 'pet' && s.id === now.id && s.face === 'normal' && s.x === now.x && s.y === now.y && s.size === now.size && s.turn === now.turn;
  return stickers.map((s) => (same(s) ? now : s));
}

const between = (n: unknown, min: number, max: number) => Number.isFinite(n) && (n as number) >= min && (n as number) <= max;

/** ชิ้นไหนเสียใช้ของการ์ดเปล่าแทนเฉพาะชิ้นนั้น น้องหรือรูปที่เสียไม่มีของแทน จึงทิ้งไป */
export function readStickers(old: any, blank: Sticker[], pets: string[]): Sticker[] {
  if (!Array.isArray(old)) {
    // การ์ดที่เก็บไว้ก่อนมีแบบ "จัดเอง" เป็น { ชื่อ: ที่วาง } มีน้องได้ตัวเดียวชื่อ cat ยังไม่มีขนาดกับมุม
    return blank.flatMap((sticker) => {
      const { on, x, y } = old?.[sticker.kind === 'pet' ? 'cat' : sticker.kind] ?? {};
      if (typeof on !== 'boolean' || !between(x, 0, 1) || !between(y, 0, 1)) return [sticker];
      if ('on' in sticker) return [{ ...sticker, on, x, y }];
      return on ? [{ ...sticker, x, y }] : [];
    });
  }
  const ids = new Set<string>();
  const left = { pet: MOST, cutout: MOST, decor: MOST };
  const what = (s: any): What | null => {
    if (FACTS.includes(s?.kind) && typeof s.on === 'boolean') return { kind: s.kind, on: s.on, ...(s.kind === 'route' && LINES.includes(s.line) && { line: s.line }) };
    if (s?.kind === 'pet' && pets.includes(s.pet) && FACES.includes(s.face) && left.pet-- > 0) return { kind: 'pet', pet: s.pet, face: s.face };
    if (s?.kind === 'cutout' && typeof s.cutout === 'string' && left.cutout-- > 0) return { kind: 'cutout', cutout: s.cutout };
    if (s?.kind === 'decor' && isDecor(s.decor)) {
      if (s.words !== undefined && (!isBubble(s.decor) || typeof s.words !== 'string')) return null;
      if (left.decor-- <= 0) return null;
      const words = typeof s.words === 'string' ? cleanWords(s.words) : '';
      return { kind: 'decor', decor: s.decor, ...(words && { words }) };
    }
    return null;
  };
  const kept = old.flatMap((s): Sticker[] => {
    const id = FACTS.includes(s?.kind) ? s.kind : s?.id;
    if (typeof id !== 'string' || ids.has(id)) return [];
    if (!between(s.x, 0, 1) || !between(s.y, 0, 1) || !between(s.size, SMALLEST, BIGGEST) || !between(s.turn, -180, 180)) return [];
    const mine = what(s);
    if (!mine) return [];
    ids.add(id);
    return [{ id, x: s.x, y: s.y, size: s.size, turn: s.turn, ...mine }];
  });
  if (!kept.length) return blank;
  return [...kept, ...blank.filter((s) => 'on' in s && !ids.has(s.id))];
}
