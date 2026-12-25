import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHOW } from './cardDetails.ts';
import * as lib from './library.ts';
import type { Library, Mine } from './library.ts';
import { FACTS, KCAL, LINES, MEDAL, nextLine, type Sticker } from './stickers.ts';

const stickers = FACTS.map((kind): Sticker => ({ id: kind, x: 0.2, y: 0.3, size: 1, turn: 0, kind, on: kind !== 'pace' }));
const mine = (id: string, name: string): Mine => ({ id: `mine:${id}`, name, stickers, show: SHOW });
const NAMES = ['จัดเอง', 'สามสี', 'โพลารอยด์', 'เส้นทาง', 'เรียบ', 'ตั๋วรถไฟ', 'ป้ายสถานี', 'หนังสือพิมพ์', 'โปสการ์ด'];
const library: Library = {
  ...lib.EMPTY,
  mine: [mine('a', 'วิ่งเช้า กับน้อง'), mine('b', 'Night Run')],
  ratings: { สามสี: { stars: 3, note: '' }, 'mine:b': { stars: 5, note: 'ชอบ' }, เรียบ: { stars: 3, note: ' ' } },
  uses: { สามสี: { count: 9, at: 10 }, 'mine:a': { count: 1, at: 30 }, ตั๋วรถไฟ: { count: 9, at: 20 } },
};
const items = [...NAMES.map((name) => ({ key: name, name })), ...library.mine.map(({ id, name }) => ({ key: id, name }))];
const names = (list: { name: string }[]) => list.map(({ name }) => name).join();
const read = (value: unknown) => lib.readLibrary(value, ['snow']);

test('ของแต่งล่าสุดสี่ชิ้น จำทั้งคำและกรอบ กู้เติมท้าย ไม่เก็บข้อมูลเสีย', () => {
  const train = { decor: 'little-train' } as const;
  const a = { decor: 'cheer-easy', words: 'วิ่ง' } as const;
  const b = { ...a, words: 'เดิน' };
  const c = { ...a, decor: 'cheer-food' } as const;
  const file = read({ recentDecor: [null, {}, { decor: 'หาย' }, { ...train, words: 'x' }, { ...a, words: 1 }, { ...a, words: ' ' },
    { ...a, words: ' วิ่ง  ', id: 7 }, a, train, b, c, { decor: 'medal' }] });
  assert.deepEqual(file.recentDecor, [a, train, b, c]);
  const now = lib.rememberDecor(train)(file);
  assert.deepEqual(now.recentDecor, [train, a, b, c]);
  assert.deepEqual(lib.rememberDecor({ decor: 'medal' })(now).recentDecor, [{ decor: 'medal' }, train, a, b]);
  assert.deepEqual(lib.merge(lib.rememberDecor(train)(read({})), file, []), now);
  assert.deepEqual(lib.merge(now, read({ recentDecor: {} }), []), now);
});

test('หมวด: ล่าสุดเรียงตามเวลา ใช้บ่อยเรียงตามจำนวนครั้ง เท่ากันเอาอันที่เพิ่งใช้', () => {
  const group = (name: string, from = library) => names(lib.inGroup(items, name, from));
  assert.equal(group('ล่าสุด'), 'วิ่งเช้า กับน้อง,ตั๋วรถไฟ,สามสี');
  assert.equal(group('ใช้บ่อย'), 'ตั๋วรถไฟ,สามสี,วิ่งเช้า กับน้อง');
  assert.equal(group('ของฉัน'), 'วิ่งเช้า กับน้อง,Night Run');
  assert.equal(group('สติกเกอร์'), 'จัดเอง,วิ่งเช้า กับน้อง,Night Run');
  assert.equal(group('รถไฟ'), 'ตั๋วรถไฟ,ป้ายสถานี,หนังสือพิมพ์,โปสการ์ด');
  assert.equal(group('เรียบ'), 'สามสี,โพลารอยด์,เรียบ');
  assert.equal(group('เส้นทาง'), 'เส้นทาง');
  assert.equal(group('ทั้งหมด'), names(items));
  assert.equal(group('ล่าสุด', lib.EMPTY) + group('ใช้บ่อย', lib.EMPTY), '');
});

test('แถวแบบใต้การ์ด: ยังไม่เคยใช้เรียงตามที่ตั้งไว้ ใช้แล้วอันที่ใช้บ่อยมาก่อน ไม่เกินหกแบบ', () => {
  const all = ['ปฏิทินรถไฟ', 'เส้นใส', 'สามสี', 'รอยเท้า', 'จัดเอง', 'ใบเสร็จ', 'โพลารอยด์', 'ป้ายเลขวิ่ง', 'เรียบ', 'เส้นทาง', 'ตั๋วรถไฟ'].map((name) => ({ key: name, name }));
  const row = (route: boolean, from = lib.EMPTY, fresh?: string[]) => names(lib.shortList(all, from, route, fresh));
  assert.equal(row(true), 'เส้นใส,สามสี,รอยเท้า,จัดเอง,ใบเสร็จ,โพลารอยด์');
  assert.equal(row(false), 'สามสี,ใบเสร็จ,จัดเอง,โพลารอยด์,ป้ายเลขวิ่ง,เรียบ');
  const used = { ...lib.EMPTY, uses: { เรียบ: { count: 3, at: 1 }, สามสี: { count: 1, at: 9 }, โปสการ์ด: { count: 9, at: 9 } } };
  assert.equal(row(true, used), 'เรียบ,สามสี,เส้นใส,รอยเท้า,จัดเอง,ใบเสร็จ', 'แบบที่ยังล็อกไม่อยู่ใน items');
  assert.equal(row(true, lib.EMPTY, ['ตั๋วรถไฟ']), 'เส้นใส,ตั๋วรถไฟ,สามสี,รอยเท้า,จัดเอง,ใบเสร็จ');
});

test('การ์ดใบใหม่ของรอบที่มีเส้นทาง เริ่มที่แบบที่เห็นเส้นทางเสมอ', () => {
  const uses = (...keys: string[]) => ({ ...lib.EMPTY, uses: Object.fromEntries(keys.map((key, i) => [key, { count: 9 - i, at: 1 }])) });
  const first = (route: boolean, ...keys: string[]) => lib.firstPick([...items, { key: 'เส้นใส', name: 'เส้นใส' }], uses(...keys), route);
  assert.deepEqual([first(true), first(false)], ['เส้นใส', 'สามสี']);
  assert.deepEqual([first(true, 'สามสี', 'จัดเอง'), first(false, 'เรียบ', 'จัดเอง')], ['จัดเอง', 'เรียบ']);
  assert.deepEqual([first(true, 'mine:a', 'เรียบ'), first(false, 'mine:a')], ['เส้นใส', 'สามสี'], 'แบบของฉันอาจปิดเส้นทางไว้');
  assert.equal(first(true, 'สามสี', 'โพลารอยด์', 'เรียบ', 'ตั๋วรถไฟ', 'ป้ายสถานี', 'หนังสือพิมพ์'), 'เส้นใส');
});

test('ค้นได้ทั้งไทยและอังกฤษ ไม่สนตัวใหญ่ตัวเล็กกับช่องว่าง', () => {
  const find = (text: string) => names(lib.search(items, text));
  assert.equal(find('  '), names(items));
  assert.equal(find('TICKET'), 'ตั๋วรถไฟ');
  assert.equal(find('ตั๋ว รถ ไฟ'), 'ตั๋วรถไฟ');
  assert.equal(find('วิ่งเช้ากับ'), 'วิ่งเช้า กับน้อง');
  assert.equal(find('nightrun'), 'Night Run');
  assert.equal(find('night  RUN'), 'Night Run');
  assert.equal(find('train'), find('รถไฟ'));
  assert.equal(find('รถไฟ'), 'ตั๋วรถไฟ,ป้ายสถานี,หนังสือพิมพ์,โปสการ์ด');
  assert.equal(find('ไม่มีแบบนี้'), '');
  assert.equal(names(lib.search([{ key: 'mine:c', name: 'น้ำตก' }], 'น\u0e49\u0e4d\u0e32ตก')), 'น้ำตก', 'สระอำพิมพ์สองแบบ');
});

test('แบบของสะสมอยู่หมวดของตัวเอง ค้นเจอด้วยคำอังกฤษ', () => {
  const paper = ['ใบเสร็จ', 'เครื่องเล่นเพลง', 'สมุดภาพ', 'ป้ายเลขวิ่ง'].map((name) => ({ key: name, name }));
  const all = [...items, ...paper];
  assert.ok(lib.GROUPS.includes('ของสะสม'));
  assert.equal(names(lib.inGroup(all, 'ของสะสม', library)), names(paper));
  for (const other of ['รถไฟ', 'เรียบ', 'สติกเกอร์']) assert.equal(names(lib.inGroup(all, other, library)), names(lib.inGroup(items, other, library)), other);
  for (const [text, name] of [['Receipt', 'ใบเสร็จ'], ['music', 'เครื่องเล่นเพลง'], ['diary', 'สมุดภาพ'], ['BIB', 'ป้ายเลขวิ่ง']]) assert.equal(names(lib.search(all, text)), name);
});

test('เรียงตามดาวหรือที่ใช้ล่าสุด ที่ไม่มีอยู่ท้ายและคงลำดับเดิม', () => {
  assert.equal(names(lib.ordered(items, 'stars', library).slice(0, 4)), 'Night Run,สามสี,เรียบ,จัดเอง');
  assert.equal(names(lib.ordered(items, 'recent', library).slice(0, 4)), 'วิ่งเช้า กับน้อง,ตั๋วรถไฟ,สามสี,จัดเอง');
  assert.equal(lib.ordered(items, null, library), items);
});

test('ชื่อแบบของฉัน 1 ถึง 24 ตัว ห้ามซ้ำแม้ต่างช่องว่างหรือตัวใหญ่ตัวเล็ก', () => {
  const others = items.map(({ name }) => name);
  for (const bad of ['', '   ', 'night RUN', 'สาม สี', 'ก'.repeat(25)]) assert.ok(lib.nameProblem(bad, others), bad);
  for (const good of ['ก', 'ก'.repeat(24), '  วิ่งเย็น  ']) assert.equal(lib.nameProblem(good, others), null, good);
  assert.equal(lib.tidyName('  วิ่ง   เย็น '), 'วิ่ง เย็น');
});

test('เก็บ แก้ ลบ: ลบแล้วดาวกับจำนวนครั้งไปด้วย ของแบบอื่นอยู่ครบ', () => {
  const run = (...changes: lib.Change[]) => changes.reduce((old, change) => change(old), library);
  assert.equal(names(run(lib.addMine(mine('c', 'ใหม่'))).mine), 'ใหม่,วิ่งเช้า กับน้อง,Night Run');
  assert.equal(names(run(lib.editMine('mine:a', { name: 'เปลี่ยน' })).mine), 'เปลี่ยน,Night Run');
  const gone = run(lib.dropMine('mine:b'), lib.dropMine('mine:a'));
  assert.deepEqual([gone.mine, Object.keys(gone.ratings), Object.keys(gone.uses)], [[], ['สามสี', 'เรียบ'], ['สามสี', 'ตั๋วรถไฟ']]);
  assert.deepEqual(run(lib.rate('เส้นทาง', { stars: 4 }), lib.rate('เส้นทาง', { note: 'ดี' }), lib.rate('เส้นทาง', { stars: 2 })).ratings.เส้นทาง, { stars: 2, note: 'ดี' });
  assert.equal('สามสี' in run(lib.unrate('สามสี')).ratings, false);
  assert.deepEqual(run(lib.countUse('สามสี', 50), lib.countUse('เรียบ', 60)).uses, { ...library.uses, สามสี: { count: 10, at: 50 }, เรียบ: { count: 1, at: 60 } });
});

test('ขยับแล้วรู้ว่าต่างจากแบบ ลำดับฟิลด์ไม่เกี่ยว ลำดับชั้นเกี่ยว', () => {
  const [first, ...rest] = stickers;
  const same = { stickers: [Object.fromEntries(Object.entries(first).reverse()) as Sticker, ...rest], show: SHOW };
  assert.ok(lib.sameLayout({ stickers, show: SHOW }, same));
  assert.ok(!lib.sameLayout({ stickers, show: SHOW }, { stickers: [...rest, first], show: SHOW }));
  assert.ok(!lib.sameLayout({ stickers, show: SHOW }, { stickers: [{ ...first, x: 0.21 }, ...rest], show: SHOW }));
  assert.ok(!lib.sameLayout({ stickers, show: SHOW }, { stickers, show: { ...SHOW, clock: true } }));
});

test('แบบเส้นทางใหม่อยู่หมวดเดียวกัน ค้นได้ทั้งไทยและอังกฤษ และไม่โผล่ในหมวดอื่น', () => {
  const routes = ['เส้นทาง', 'เส้นใส', 'นีออน', 'รอยเท้า', 'แถบข้อมูล'];
  const all = [...NAMES, ...routes.slice(1)].map((name) => ({ key: name, name }));
  assert.ok(lib.GROUPS.includes('เส้นทาง'));
  assert.equal(names(lib.inGroup(all, 'เส้นทาง', lib.EMPTY)), routes.join());
  assert.equal(names(lib.inGroup(all, 'เรียบ', lib.EMPTY)), 'สามสี,โพลารอยด์,เรียบ');
  const find = (text: string) => names(lib.search(all, text));
  assert.deepEqual([find('route'), find('เส้นทาง')], [routes.join(), routes.join()]);
  assert.deepEqual(['neon', 'PAW', 'stats', 'transparent', 'รอย เท้า'].map(find), ['นีออน', 'รอยเท้า', 'แถบข้อมูล', 'เส้นใส', 'รอยเท้า']);
});

test('แบบของฉันจากก่อนมี stack กับแบบเส้น อ่านแล้วไม่ขึ้นว่าแก้ เปลี่ยนแบบเส้นแล้วขึ้น วนกลับแล้วหาย', () => {
  const old = { ...mine('old', 'เก่า'), stickers: stickers.filter(({ id }) => id !== 'stack') };
  const kept = read({ ...lib.EMPTY, mine: [old] }).mine[0];
  const again = read(JSON.parse(JSON.stringify({ ...lib.EMPTY, mine: [kept] }))).mine[0];
  assert.deepEqual(kept.stickers.at(-1), { id: 'stack', kind: 'stack', on: false, x: 0.5, y: 0.5, size: 1, turn: 0 });
  assert.ok(lib.sameLayout(kept, again));
  let now = kept.stickers;
  const step = () => (now = now.map((s) => (s.id === 'route' ? nextLine(s) : s)));
  for (const line of LINES) assert.ok(!lib.sameLayout(kept, { ...kept, stickers: step() }), line);
  assert.ok(lib.sameLayout(kept, { ...kept, stickers: step() }));
});

test('เก็บแล้วอ่านกลับได้เหมือนเดิม', () => assert.deepEqual(read(JSON.parse(JSON.stringify(library))), library));

test('ข้อมูลเสียไม่ทำให้พัง ทิ้งเฉพาะอันที่เสีย', () => {
  for (const bad of [null, undefined, 7, 'x', [], { mine: {}, ratings: 'abc', uses: null, group: 5 }, { mine: [null, 3, { id: 'mine:x' }, { id: 5, stickers: [] }, { id: 'เรียบ', stickers: [] }] }]) assert.deepEqual(read(bad), lib.EMPTY, JSON.stringify(bad));
  const half = read({
    mine: [{ ...mine('a', 'ก'), stickers: [{ ...stickers[0], x: 9 }, stickers[1], { id: 'p', kind: 'pet', pet: 'หายไป', face: 'sad', x: 0, y: 0, size: 1, turn: 0 }], show: 4 }, mine('a', 'id ซ้ำ'), { ...mine('b', ''), name: 8 }, mine('c', 'ก')],
    ratings: { สามสี: { stars: 6 }, เรียบ: { stars: 2.5 }, จัดเอง: { stars: 1, note: 'ย'.repeat(300) }, เส้นทาง: { stars: 4, note: 3 }, 'mine:หาย': { stars: 4, note: '' } },
    uses: { สามสี: { count: -1, at: 1 }, เรียบ: { count: 1, at: 'x' }, เส้นทาง: { count: 2, at: 3 } },
    group: 'รถไฟ', // รุ่นก่อน 0.10.0 จำหมวดที่แตะไว้
    more: 'ใช่',
    dragged: true,
    told: 7,
  });
  assert.equal(names(half.mine), 'ก,แบบของฉัน,ก 2');
  assert.deepEqual(half.mine[0].stickers.map(({ id, ...s }) => [id, 'on' in s && s.on]).slice(0, 2), [['distance', true], ['route', false]]);
  assert.deepEqual(half.mine[0].show, SHOW);
  assert.deepEqual(half.ratings, { จัดเอง: { stars: 1, note: 'ย'.repeat(200) }, เส้นทาง: { stars: 4, note: '' } });
  assert.deepEqual(half.uses, { เส้นทาง: { count: 2, at: 3 } });
  assert.deepEqual([half.more, half.dragged, half.told, 'group' in half], [false, true, '', false]);
});

test('รวมไฟล์สำรอง: ของในเครื่องชนะ ชื่อซ้ำเติมเลข เกินจำนวนไม่เข้า กู้ซ้ำแล้วเท่าเดิม', () => {
  const file: Library = {
    ...lib.EMPTY,
    mine: [mine('a', 'ชื่อเก่าในไฟล์'), mine('z', 'night run'), mine('y', 'สามสี')],
    ratings: { สามสี: { stars: 1, note: 'เก่า' }, โปสการ์ด: { stars: 4, note: '' }, 'mine:z': { stars: 2, note: '' } },
    uses: { สามสี: { count: 4, at: 99 }, เรียบ: { count: 2, at: 5 } },
    more: true,
  };
  const once = lib.merge(library, file, NAMES);
  assert.equal(names(once.mine), 'วิ่งเช้า กับน้อง,Night Run,night run 2,สามสี 2');
  assert.deepEqual(once.ratings, { ...library.ratings, โปสการ์ด: { stars: 4, note: '' }, 'mine:z': { stars: 2, note: '' } });
  assert.deepEqual(once.uses, { ...library.uses, สามสี: { count: 9, at: 99 }, เรียบ: { count: 2, at: 5 } });
  assert.equal(once.more, library.more);
  assert.deepEqual(lib.merge(once, file, NAMES), once);

  const full = { ...library, mine: Array.from({ length: lib.MOST_MINE - 1 }, (_, i) => mine(`${i}`, `แบบที่ ${i}`)) };
  const over = lib.merge(full, file, NAMES);
  assert.equal(over.mine.length, lib.MOST_MINE);
  assert.equal(over.mine.at(-1)!.name, 'ชื่อเก่าในไฟล์');
  assert.equal('mine:z' in over.ratings, false, 'แบบที่ไม่ได้เข้ามา ดาวก็ไม่ค้าง');
  const long = lib.merge({ ...lib.EMPTY, mine: [mine('1', 'ก'.repeat(24))] }, { ...lib.EMPTY, mine: [mine('2', 'ก'.repeat(24))] }, NAMES).mine[1].name;
  assert.equal(long, `${'ก'.repeat(22)} 2`);
});

test('ข้อความที่ส่งให้คนทำแอปมีเฉพาะแบบที่ให้ดาว ดาวเยอะอยู่บน', () => {
  assert.equal(lib.ratingText(items, library), 'ดาวของแบบการ์ด ⭐\n★★★★★ Night Run (แบบของฉัน) · ชอบ\n★★★☆☆ สามสี\n★★★☆☆ เรียบ');
});

test('ปฏิทินรถไฟอยู่หมวดรถไฟ และค้นด้วยคำอังกฤษเจอ', () => {
  const calendar = { key: 'ปฏิทินรถไฟ', name: 'ปฏิทินรถไฟ' };
  const all = [calendar, ...items];
  assert.equal(names(lib.inGroup(all, 'รถไฟ', library)), 'ปฏิทินรถไฟ,ตั๋วรถไฟ,ป้ายสถานี,หนังสือพิมพ์,โปสการ์ด');
  for (const word of ['calendar', 'Summary', 'month', 'YEAR', 'ปฏิทิน']) assert.equal(names(lib.search(all, word)), 'ปฏิทินรถไฟ', word);
});

test('แบบของฉันที่เก็บไว้ก่อนมีตราสถิติ อ่านแล้วได้ตราที่เดิมเสมอ จึงไม่ดูเหมือนถูกแก้', () => {
  const old = { ...mine('a', 'เก่า'), stickers: stickers.filter(({ kind }) => kind !== 'medal') };
  const layout = lib.readLayout(JSON.parse(JSON.stringify(old)), [])!;
  assert.deepEqual(layout.stickers, [...old.stickers, MEDAL]);
  assert.ok(lib.sameLayout(layout, { stickers: [...old.stickers, MEDAL], show: SHOW }));
  const off = { ...MEDAL, on: false, x: 0.7, turn: 30 } as Sticker;
  assert.deepEqual(lib.readLayout({ stickers: [off, ...old.stickers], show: SHOW }, [])!.stickers[0], off, 'ปิดหรือย้ายไว้แล้วต้องอยู่อย่างนั้น');
});

test('เทศกาลขึ้นต้นแถวทั้งหมดเฉพาะช่วง โดยไม่สลับรายการต้นฉบับ', () => {
  const cards = ['จัดเอง', 'คริสต์มาส', 'ข้ามปี'].map((key) => ({ key, name: key }));
  assert.equal(names(lib.inGroup(cards, lib.ALL, library, Date.parse('2026-12-25T12:00'))), 'คริสต์มาส,จัดเอง,ข้ามปี');
  assert.equal(names(lib.inGroup(cards, lib.ALL, library, Date.parse('2026-12-31T12:00'))), 'ข้ามปี,จัดเอง,คริสต์มาส');
  assert.equal(lib.inGroup(cards, lib.ALL, library, Date.parse('2027-01-15T12:00')), cards);
  const summary = [{ key: 'ปฏิทินรถไฟ', name: 'ปฏิทินรถไฟ' }, ...cards];
  assert.equal(names(lib.inGroup(summary, lib.ALL, library, Date.parse('2026-12-25T12:00'))), 'ปฏิทินรถไฟ,คริสต์มาส,จัดเอง,ข้ามปี');
  assert.equal(names(lib.inGroup(cards, 'เทศกาล', library)), 'คริสต์มาส,ข้ามปี');
  assert.deepEqual(['2026-12-25T12:00', '2026-12-31T12:00', '2027-01-15T12:00'].map((day) => lib.seasonCard(Date.parse(day))), ['คริสต์มาส', 'ข้ามปี', null]);
  assert.equal(names(lib.search(cards, 'christmas xmas snow santa')), 'คริสต์มาส');
  assert.equal(names(lib.search(cards, 'new year countdown fireworks')), 'ข้ามปี');
});

test('แบบเก่าเติมแคลปิดไว้ ไม่เปลี่ยนตำแหน่งของเดิม', () => {
  const old = { ...mine('old', 'เก่า'), stickers: stickers.filter(({ id }) => id !== 'kcal') };
  const kept = lib.readLibrary({ mine: [old] }, []).mine[0];
  assert.deepEqual(kept.stickers, [...old.stickers, KCAL]);
  assert.equal(KCAL.on, false);
});
