import assert from 'node:assert/strict';
import { test } from 'node:test';
import { centerOf, covers, FACTS, follow, followPet, LINES, MOST, nextLine, nextTurn, readStickers, withKcal, reshape, resized, type Fingers, type Spot, type Sticker } from './stickers.ts';

const card = { width: 1080, height: 1920 };
const box = { width: 400, height: 100 };
const one = (x: number, y: number): Fingers => ({ count: 1, x, y, gap: 0, angle: 0 });
/** สองนิ้วจากพิกัดจริง */
const two = (ax: number, ay: number, bx: number, by: number): Fingers => ({
  count: 2,
  x: (ax + bx) / 2,
  y: (ay + by) / 2,
  gap: Math.hypot(ax - bx, ay - by),
  angle: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI,
});
const near = (a: { x: number; y: number }, b: { x: number; y: number }, what = '') =>
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.01, `${what} ${JSON.stringify([a, b])}`);
const middle: Spot = { x: 0.5, y: 0.5, size: 1, turn: 0 };

test('นิ้วเดียวลากตามนิ้ว สุดขอบแล้วกลับมาตรงนิ้ว ไม่หลุดการ์ด', () => {
  const from = { ...middle, x: 0.2 };
  const start = centerOf(from, box, card);
  near(centerOf(follow(from, one(0, 0), one(30, -90), box, card), box, card), { x: start.x + 30, y: start.y - 90 });
  assert.deepEqual(follow(from, one(0, 0), one(-5000, 9000), box, card), { ...from, x: 0, y: 1 });
  near(follow(from, one(7, 7), one(7, 7), box, card), from);
});

test('สองนิ้ว: จุดที่นิ้วจับไว้ยังอยู่ใต้นิ้วทั้งตอนขยายและหมุน', () => {
  const start = two(500, 960, 700, 960); // นิ้วแรกอยู่บนสติกเกอร์ นิ้วที่สองอยู่นอกสติกเกอร์
  const grown = follow(middle, start, two(500, 960, 900, 960), box, card);
  assert.equal(grown.size, 2);
  near(centerOf(grown, box, card), { x: 580, y: 960 }, 'ห่างจากนิ้วแรกเป็นสองเท่าของเดิม');
  const turned = follow(middle, start, two(500, 960, 500, 1160), box, card);
  assert.equal(Math.round(turned.turn), 90);
  near(centerOf(turned, box, card), { x: 500, y: 1000 }, 'หมุนรอบนิ้วแรก');
});

test('ขนาดอยู่ระหว่าง 0.4 ถึง 3 และหมุนเกือบตรงแล้วตรงเลย', () => {
  const start = two(440, 960, 640, 960);
  assert.equal(follow(middle, start, two(0, 960, 1080, 960), box, card).size, 3);
  assert.equal(follow(middle, start, two(539, 960, 541, 960), box, card).size, 0.4);
  assert.equal(follow(middle, start, two(440, 955, 640, 965), box, card).turn, 0);
  assert.ok(follow(middle, start, two(440, 940, 640, 980), box, card).turn > 6);
  assert.equal(follow({ ...middle, turn: 170 }, start, two(440, 900, 640, 1020), box, card).turn < 0, true, 'เกิน 180 วนเป็นลบ');
  assert.equal(resized(2.9, 1.2), 3);
  assert.equal(resized(0.41, 1 / 1.2), 0.4);
});

test('ปุ่มหมุนครบรอบกลับมาตรง และปุ่มขนาดไม่ทำให้จุดกลางขยับ', () => {
  let turn = 7.3;
  for (let i = 0; i < 24 && turn; i++) turn = nextTurn(turn);
  assert.equal(turn, 0);
  const at = { ...middle, x: 0.3, y: 0.4 };
  for (const size of [0.4, 2]) near(centerOf(reshape(at, { size }, box, card), box, card), centerOf(at, box, card), String(size));
  near(centerOf(reshape(at, { turn: 90 }, box, card), box, card), centerOf(at, box, card));
});

test('หมุนตั้งหรือย่อแล้วยังชิดขอบได้ และไม่ล้นออกไป', () => {
  const upright = follow({ ...middle, turn: 90 }, one(0, 0), one(-5000, 0), box, card);
  near(centerOf(upright, box, card), { x: 50, y: 960 }, 'ตั้งแล้วกว้างแค่ความสูงเดิม');
  const small = follow({ ...middle, size: 0.5 }, one(0, 0), one(5000, 5000), box, card);
  near(centerOf(small, box, card), { x: 1080 - 100, y: 1920 - 25 });
});

test('นิ้วสั่นตอนแตะไม่ขยับชิ้นเลย พ้นระยะแล้วตามจนทันนิ้วโดยไม่กระโดด', () => {
  const from = { ...middle, x: 0.123456 };
  const start = centerOf(from, box, card);
  const moved = (dx: number) => centerOf(follow(from, one(0, 0), one(dx, 0), box, card, 10), box, card).x - start.x;
  assert.equal(follow(from, one(0, 0), one(6, -8), box, card, 10), from, 'ต้องเป็นค่าเดิมเป๊ะ ไม่งั้นขึ้นว่าแก้แบบแล้ว');
  let last = 0;
  for (let dx = 1; dx <= 100; dx++) {
    const now = moved(dx);
    assert.ok(now >= last && now - last < 1.5, `${dx} ขยับ ${now - last}`);
    last = now;
  }
  assert.ok(Math.abs(moved(60) - 60) < 0.01 && Math.abs(moved(-70) + 70) < 0.01);
  assert.ok(follow(middle, two(400, 960, 600, 960), two(398, 960, 602, 960), box, card, 10).size > 1, 'สองนิ้วไม่ต้องรอ');
});

test('รู้ว่าจุดอยู่บนชิ้นไหม ทั้งตอนย่อ ขยาย และเอียง', () => {
  const on = (spot: Spot, dx: number, dy: number, spare = 0) => covers(spot, { x: 540 + dx, y: 960 + dy }, box, card, spare);
  assert.deepEqual([on(middle, 199, 49), on(middle, 201, 0), on(middle, 0, 51), on(middle, 210, 60, 12)], [true, false, false, true]);
  assert.deepEqual([on({ ...middle, size: 0.5 }, 101, 0), on({ ...middle, size: 2 }, 390, 90)], [false, true]);
  const upright = { ...middle, turn: 90 };
  assert.deepEqual([on(upright, 0, 190), on(upright, 190, 0)], [true, false]);
  const slanted = { ...middle, turn: 45 };
  assert.deepEqual([on(slanted, 120, 120), on(slanted, 120, -120)], [true, false], 'หมุนตามเข็ม ปลายขวาอยู่ล่าง');
});

test('น้องที่มากับการ์ดเปล่าเปลี่ยนตามน้องที่เลือก ตัวที่ถูกแตะหรือแปะเองไม่เปลี่ยน', () => {
  const now: Sticker = { id: 'pet', kind: 'pet', pet: 'coco', face: 'normal', x: 0.99, y: 0.64, size: 1, turn: 0 };
  const route: Sticker = { ...middle, id: 'route', kind: 'route', on: true };
  const old: Sticker = { ...now, pet: 'rotduan' };
  assert.deepEqual(followPet([old, route], [route, now]), [now, route]);
  for (const touched of [{ x: 0.98 }, { y: 0.6 }, { size: 1.2 }, { turn: 15 }, { face: 'love' }, { id: 'k3j2' }] as Partial<Sticker>[]) {
    const mine = { ...old, ...touched } as Sticker;
    assert.deepEqual(followPet([mine], [now]), [mine], JSON.stringify(touched));
  }
});

const BLANK = FACTS.map((kind): Sticker => ({ ...middle, id: kind, kind, on: kind !== 'stack' && kind !== 'kcal' }));
const find = (list: Sticker[], id: string) => list.find((s) => s.id === id)!;

test('แบบเส้นวนครบทุกแบบแล้วกลับมาเหมือนไม่เคยแตะ', () => {
  const route = find(BLANK, 'route');
  const seen: Sticker[] = [route];
  for (let i = 0; i <= LINES.length; i++) seen.push(nextLine(seen.at(-1)!));
  assert.deepEqual(seen.map((s) => 'line' in s && s.line), [false, ...LINES, false]);
  assert.deepEqual(seen.at(-1), route, 'ไม่มีฟิลด์ line ค้าง ไม่งั้นแบบของฉันจะขึ้นว่าแก้แล้ว');
  assert.deepEqual({ ...nextLine({ ...route, x: 0.2, size: 1.5, turn: 30 }), line: undefined }, { ...route, x: 0.2, size: 1.5, turn: 30, line: undefined }, 'ที่วาง ขนาด และมุมคงเดิม');
  const dog: Sticker = { ...middle, id: 'pet', kind: 'pet', pet: 'snow', face: 'sad' };
  assert.equal(nextLine(dog), dog);
});

test('อ่านแบบเส้นกลับมาได้ ค่าเสียกลายเป็นแบบแรกสุดโดยที่วางยังอยู่ และชิ้นอื่นไม่มีฟิลด์นี้', () => {
  const back = (change: object, id = 'route') => find(readStickers(JSON.parse(JSON.stringify(BLANK.map((s) => (s.id === id ? { ...s, x: 0.2, ...change } : s)))), BLANK, []), id);
  for (const line of LINES) assert.deepEqual(back({ line }), { ...find(BLANK, 'route'), x: 0.2, line });
  for (const line of ['rainbow', '', 0, null, {}, ['neon']]) assert.deepEqual(back({ line }), { ...find(BLANK, 'route'), x: 0.2 }, JSON.stringify(line));
  assert.deepEqual(back({ line: 'neon' }, 'distance'), { ...find(BLANK, 'distance'), x: 0.2 });
});

test('การ์ดที่เก็บไว้ก่อนมี stack ได้ stack ปิดอยู่ท้ายสุด ของเดิมไม่ขยับ', () => {
  const old = BLANK.filter(({ id }) => id !== 'stack').map((s) => ({ ...s, x: 0.3 }));
  assert.deepEqual(readStickers(old, BLANK, []), [...old, find(BLANK, 'stack')]);
  for (const missing of [['kcal'], ['stack', 'kcal'], ['medal', 'stack', 'kcal']]) assert.deepEqual(readStickers(BLANK.filter(({ id }) => !missing.includes(id)), BLANK, []), BLANK, 'การ์ดเปล่าของรุ่นก่อนยังเป็นการ์ดเปล่า');
  // รุ่นแรกสุดเก็บเป็น { ชื่อ: ที่วาง }
  const first = readStickers({ route: { on: true, x: 0.1, y: 0.9 }, pace: { on: false, x: 0, y: 0 } }, BLANK, []);
  assert.deepEqual([find(first, 'route'), find(first, 'stack')], [{ ...find(BLANK, 'route'), x: 0.1, y: 0.9 }, find(BLANK, 'stack')]);
});

test('สติกเกอร์ตกแต่ง: ของเสียทิ้งเฉพาะชิ้น จำกัด 12 ชิ้น ตัดคำยาว และบอลลูนเปล่าอยู่ได้', () => {
  const decor = (id: string, name: string, extra: object = {}) => ({ ...middle, id, kind: 'decor', decor: name, ...extra });
  const input = [
    ...BLANK,
    decor('d1', 'running-shoe'),
    decor('bad-id', 'sweat-towel'),
    decor('bad-extra', 'paw-stamp'),
    decor('bad-obj-words', 'running-shoe', { words: 'ไม่ควรมี' }),
    decor('bad-type', 'cheer-done', { words: 123 }),
    decor('empty-ok', 'cheer-easy', { words: '   ' }),
    decor('no-words-ok', 'cheer-tired'),
    decor('trim-ok', 'cheer-fight', { words: '  ' + 'กู้'.repeat(30) + '  ' }),
  ];
  const got = readStickers(input, BLANK, []);
  const decors = got.filter((s) => s.kind === 'decor');
  assert.deepEqual(decors.map((s) => s.id), ['d1', 'empty-ok', 'no-words-ok', 'trim-ok']);
  assert.equal('words' in decors[1], false);
  assert.equal('words' in decors[2], false);
  assert.equal(decors[3].kind === 'decor' && decors[3].words, 'กู้'.repeat(24));
  // ชิ้นเก่าทั้งหมดไม่ขยับและไม่ถูกแก้
  assert.deepEqual(got.slice(0, BLANK.length), BLANK);

  // ของเสียไม่กินโควตา 12 ชิ้น และเกิน 12 ชิ้นตัดที่ 12
  const many = [
    ...BLANK,
    decor('bad-before', 'unknown-id'),
    decor('bad-words-before', 'cheer-done', { words: null }),
    ...Array.from({ length: MOST + 3 }, (_, i) => decor(`m${i}`, 'little-train')),
  ];
  const kept = readStickers(many, BLANK, []).filter((s) => s.kind === 'decor');
  assert.equal(kept.length, MOST);
  assert.deepEqual(kept.map((s) => s.id), Array.from({ length: MOST }, (_, i) => `m${i}`));
});

test('เปลี่ยนแบบตามตำแหน่งเดิมของแบบ แต่เปิดแคลตามที่กดในใบนี้เท่านั้น', () => {
  const mine = withKcal(BLANK, true);
  assert.deepEqual(withKcal(mine, false), BLANK);
  assert.deepEqual(find(mine, 'kcal'), { ...find(BLANK, 'kcal'), on: true });
});
