import AsyncStorage from '@react-native-async-storage/async-storage';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeLibrary, loadCutouts, loadLibrary, loadPhoto, readDesign, saveCutout, saveDesign, savePhoto, storedSize, tidyCards, type Design } from './cardStore.ts';
import { countUse, rate } from './library.ts';
import { FACTS, MEDAL, type Fact } from './stickers.ts';

Object.assign(AsyncStorage, (AsyncStorage as any).default); // node หุ้มแพ็กเกจแบบเก่าไว้อีกชั้น Metro ไม่หุ้ม

const blank = {
  template: 'จัดเอง',
  format: 'สตอรี่',
  title: '',
  place: '',
  stickers: [
    { id: 'route', kind: 'route', on: true, x: 0.9, y: 0.3, size: 1, turn: 0 },
    { id: 'pet', kind: 'pet', pet: 'snow', face: 'normal', x: 0.5, y: 0.5, size: 1, turn: 0 },
  ],
  show: { day: true, month: true, year: true, clock: false, temp: false },
  when: '2026-12-24T06:10',
  temp: '',
  framing: { x: 0.5, y: 0.5, zoom: 1 },
  mine: '',
  kept: {},
} as Design;
const [route, pet] = blank.stickers;
const off = (kind: Fact) => ({ id: kind, kind, on: false, x: 0.5, y: 0.5, size: 1, turn: 0 });
const read = (value: unknown, templates = ['จัดเอง', 'ตั๋วรถไฟ']) =>
  readDesign(typeof value === 'string' ? value : JSON.stringify(value), blank, templates, ['สตอรี่', 'โพสต์'], ['snow', 'coco']);

test('แต่งไว้อย่างไร เปิดใหม่ได้เหมือนเดิม', () => {
  const design = {
    ...blank,
    template: 'ตั๋วรถไฟ',
    format: 'โพสต์',
    title: 'วิ่งเช้า',
    place: 'สวน',
    stickers: [
      { ...pet, face: 'love', x: 0, y: 1, size: 2.5, turn: -40 },
      { ...route, on: false },
      { ...pet, id: 'b', pet: 'coco' },
      { id: 'c', kind: 'cutout', cutout: 'cutout:1', x: 1, y: 0, size: 0.4, turn: 180 },
    ],
    show: { ...blank.show, year: false, temp: true },
    when: '2026-12-25T18:00',
    temp: '-5',
    framing: { x: -0.02, y: 0.7, zoom: 2.5 },
    mine: 'mine:1',
    kept: { '': { stickers: [...FACTS.filter((kind) => kind !== 'route').map(off), route], show: { ...blank.show, clock: true } } },
  };
  assert.deepEqual(read(design), design);
});

test('ไม่เคยแต่ง หรือข้อมูลพังทั้งก้อน ได้การ์ดเปล่า', () => {
  assert.deepEqual(readDesign(null, blank, [], [], []), blank);
  for (const text of ['', '{"template":', 'null', '[]', '7', '"x"', '{}']) assert.deepEqual(read(text), blank, text);
});

test('ค่าที่เสียกลับเป็นค่าเริ่มต้นทีละค่า ที่ดีอยู่ยังใช้ต่อ', () => {
  const broken = {
    title: 'ยังอยู่',
    place: 9,
    format: 'จัตุรัส',
    stickers: [
      { ...route, x: 7 },
      { ...pet, x: 0.1 },
      { ...pet, id: 'ซ้ำชื่อกันได้ไหม', pet: 'ไม่รู้จัก' },
      { ...pet, id: 2 },
      { ...pet, id: 'a', size: 9 },
      { ...pet, id: 'b', turn: null },
      { ...pet, y: 0.9 },
      { id: 'c', kind: 'cutout', x: 0, y: 0, size: 1, turn: 0 },
      { id: 'd', kind: 'หาย', x: 0, y: 0, size: 1, turn: 0 },
      null,
    ],
    show: { day: 'yes', clock: true },
    when: '2026-99-99T06:10',
    temp: 'ร้อน',
    framing: { x: 0.5, y: 0.5, zoom: 90 },
    mine: 3,
    kept: { '': 'x', 'mine:1': { stickers: 5 }, 'mine:2': null },
  };
  assert.deepEqual(read(broken), {
    ...blank,
    title: 'ยังอยู่',
    stickers: [{ ...pet, x: 0.1 }, route],
    show: { ...blank.show, clock: true },
  });
  assert.deepEqual(read({ stickers: null, show: 3, framing: 'x', when: '' }), blank);
  assert.deepEqual(read({ stickers: [null, 7] }), blank);
});

test('การ์ดแบบ "สติกเกอร์" ที่แต่งไว้ก่อนเปลี่ยนชื่อ เปิดเป็นแบบ "จัดเอง" ของอยู่ที่เดิม', () => {
  const old = { template: 'สติกเกอร์', stickers: { route: { label: 'เส้นทาง 🗺️', on: false, x: 0.2, y: 0.3 }, cat: { label: 'รถด่วน 🐱', on: true, x: 0.1, y: 0.2 } } };
  const now = read(old);
  assert.equal(now.template, 'จัดเอง');
  assert.deepEqual(now.stickers, [{ ...route, on: false, x: 0.2 }, { ...pet, x: 0.1, y: 0.2 }]);
  assert.deepEqual(read({ stickers: { cat: { on: false, x: 0, y: 0 } } }).stickers, [route], 'ปิดน้องไว้ น้องต้องไม่กลับมา');
  assert.deepEqual(read({ stickers: { route: { on: true, x: 5, y: 0 } } }).stickers, blank.stickers);
});

test('การ์ดที่แต่งไว้ก่อนมีตราสถิติได้ตรามาต่อท้าย ของเดิมอยู่ที่เดิม ตราที่ย้ายหรือปิดไว้อ่านกลับได้', () => {
  const now = { ...blank, stickers: [...blank.stickers, MEDAL] };
  const open = (stickers: unknown) => readDesign(JSON.stringify({ stickers }), now, ['จัดเอง'], ['สตอรี่'], ['snow']).stickers;
  const old = [{ ...pet, x: 0.1 }, { ...route, on: false }];
  assert.deepEqual(open(old), [...old, MEDAL]);
  assert.deepEqual(open({ route: { on: false, x: 0.2, y: 0.3 } }), [{ ...route, on: false, x: 0.2 }, pet, MEDAL], 'รูปแบบก่อนมี "จัดเอง"');
  const mine = [{ ...MEDAL, on: false, x: 0.9, size: 2, turn: -40 }, ...old];
  assert.deepEqual(open(mine), mine);
  assert.deepEqual(open([...old, { ...MEDAL, x: 4 }]), [...old, MEDAL], 'ค่าเสียกลับไปที่ตั้งต้น');
});

test('น้องเกินจำนวนที่แปะได้ถูกตัดออก รูปนับแยก', () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ ...pet, id: `p${i}` }));
  const cutouts = many.map((s, i) => ({ id: `c${i}`, kind: 'cutout', cutout: 'cutout:1', x: s.x, y: s.y, size: 1, turn: 0 }));
  const kinds = read({ stickers: [...many, ...cutouts, route] }).stickers.map((s) => s.kind);
  assert.deepEqual(['pet', 'cutout', 'route'].map((kind) => kinds.filter((k) => k === kind).length), [12, 12, 1]);
});

test('แบบที่ถูกถอดหรือยังล็อกอยู่ไม่ถูกเปิดขึ้นมา แต่ที่แต่งไว้ยังอยู่', () => {
  const kept = read({ template: 'ตั๋วรถไฟ', title: 'วิ่งเช้า' }, ['จัดเอง']);
  assert.equal(kept.template, 'จัดเอง');
  assert.equal(kept.title, 'วิ่งเช้า');
});

test('ย่อรูปที่เก็บ: พาโนรามายังเต็มความสูงสตอรี่ ไม่ขยาย และไม่เกินเพดาน canvas ของ iOS', () => {
  assert.deepEqual(storedSize(4032, 3024), { width: 2560, height: 1920 });
  assert.deepEqual(storedSize(3024, 4032), { width: 1920, height: 2560 });
  assert.deepEqual(storedSize(8000, 1800), { width: 8000, height: 1800 });
  assert.deepEqual(storedSize(1200, 900), { width: 1200, height: 900 });
  for (const [w, h] of [[16000, 3900], [30000, 2000], [8064, 6048]]) {
    const { width, height } = storedSize(w, h);
    assert.ok(width * height <= 4096 * 4096 && Math.abs(width / height / (w / h) - 1) < 0.01, `${w}x${h} เป็น ${width}x${height}`);
  }
});

test('แก้แบบกับดาวพร้อมกันไม่ทับกัน ลงเครื่องไม่ได้ยังใช้ต่อได้ และลงให้ครั้งถัดไป', async (t) => {
  const { getItem, setItem: write } = AsyncStorage;
  t.after(() => Object.assign(AsyncStorage, { getItem, setItem: write }));
  const disk = new Map<string, string>();
  let full = false;
  const setItem = async (key: string, text: string) => {
    if (full) throw new Error('เต็ม');
    disk.set(key, text);
  };
  Object.assign(AsyncStorage, { getItem: async (key: string) => disk.get(key) ?? null, setItem });
  const saved = () => JSON.parse(disk.get('calico:library')!);
  await Promise.all([changeLibrary(rate('สามสี', { stars: 4 }), []), changeLibrary(countUse('เรียบ', 7), []), changeLibrary(countUse('เรียบ', 8), [])]);
  assert.deepEqual([saved().ratings, saved().uses], [{ สามสี: { stars: 4, note: '' } }, { เรียบ: { count: 2, at: 8 } }]);
  full = true;
  await assert.rejects(changeLibrary(rate('สามสี', { stars: 1 }), []), /เต็ม/);
  assert.equal((await loadLibrary([])).ratings.สามสี.stars, 1);
  assert.equal(saved().ratings.สามสี.stars, 4);
  full = false;
  await changeLibrary(countUse('เรียบ', 9), []);
  assert.deepEqual([saved().ratings.สามสี.stars, saved().uses.เรียบ.count], [1, 3]);
  disk.set('calico:library', '{พัง');
  assert.deepEqual((await loadLibrary([])).mine, []);
});

test('ฐานรูปไม่ตอบครั้งเดียว รูปถัดไปยังถูกเก็บ และคำสั่งที่ตอบช้าไม่เขียนทับ', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const settle = () => new Promise((done) => setImmediate(done));
  const kept = new Map<string, string>();
  const opens: any[] = [];
  const reply = (request: any, result?: unknown) => {
    request.result = result;
    request.onsuccess?.();
  };
  const db = {
    close() {},
    transaction() {
      const change: any = {
        objectStore: () => ({
          put(bytes: ArrayBuffer, id: string) {
            const request = {};
            queueMicrotask(() => {
              kept.set(id, new TextDecoder().decode(bytes));
              reply(request);
              change.oncomplete();
            });
            return request;
          },
        }),
      };
      return change;
    },
  };
  // รูปจำลองเก็บเป็นชื่อของมันเอง จะได้รู้ว่าใบไหนลงเครื่อง
  let drawn = '';
  Object.assign(globalThis, {
    indexedDB: {
      open() {
        const request = {};
        if (opens.push(request) > 1) queueMicrotask(() => reply(request, db));
        return request;
      },
    },
    Image: class {
      naturalWidth = 40;
      naturalHeight = 30;
      onload = () => {};
      uri = '';
      get src() {
        return this.uri;
      }
      set src(uri: string) {
        this.uri = uri;
        queueMicrotask(() => this.onload());
      }
    },
    document: {
      createElement: () => ({
        getContext: () => ({ fillRect() {}, drawImage: (image: { src: string }) => (drawn = image.src) }),
        toBlob: (done: (blob: Blob) => void) => done(new Blob([drawn])),
      }),
    },
  });

  const [first, second] = ['ใบแรก', 'ใบที่สอง'].map((uri) => ({ uri, width: 40, height: 30 }));
  const stuck = assert.rejects(savePhoto('1', first, '#fff'), /รอรูปเกิน/);
  await settle();
  t.mock.timers.tick(5000);
  await stuck;
  assert.equal(await loadPhoto('1'), first, 'เก็บไม่ได้แต่ยังอยู่จนปิดแอป');

  await savePhoto('1', second, '#fff');
  reply(opens[0], db);
  await settle();
  assert.equal(kept.get('1'), 'ใบที่สอง');
});

test('ล้างเฉพาะการ์ดที่ไม่ได้แต่งต่อเกิน 30 วัน ของเก่าที่ไม่มีวันที่เริ่มนับวันนี้ รอบวิ่งไม่ถูกแตะ', async (t) => {
  const DAY = 86_400_000;
  const NOW = new Date(2026, 11, 24, 6).getTime();
  const box = new Map<string, string>();
  const photos = new Set<string>();
  let full = false;
  const storage = {
    getItem: (key: string) => box.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (full) throw new Error('QuotaExceededError');
      box.set(key, value);
    },
    removeItem: (key: string) => {
      if (key.endsWith('ดื้อ')) throw new Error('ลบไม่ได้');
      box.delete(key);
    },
    key: (i: number) => [...box.keys()][i],
    get length() {
      return box.size;
    },
  };
  const reply = (work: () => unknown) => {
    const request: any = {};
    queueMicrotask(() => {
      request.result = work();
      request.onsuccess();
    });
    return request;
  };
  const db = {
    close() {},
    transaction() {
      const change: any = { objectStore: () => ({ getAllKeys: () => reply(() => [...photos]), delete: (id: string) => reply(() => photos.delete(id)) }) };
      setImmediate(() => change.oncomplete());
      return change;
    },
  };
  Object.assign(globalThis, { window: { localStorage: storage }, indexedDB: { open: () => reply(() => db) } });
  t.after(() => Object.assign(globalThis, { window: undefined, indexedDB: undefined }));
  const put = (id: string, value: unknown) => box.set(`calico:card:${id}`, typeof value === 'string' ? value : JSON.stringify(value));
  const at = (id: string) => JSON.parse(box.get(`calico:card:${id}`)!).savedAt;
  const cards = () => [...box.keys()].filter((key) => key.startsWith('calico:card:')).map((key) => key.slice(12));

  const run = JSON.stringify({ id: 'หมดอายุ', startedAt: 1 });
  box.set('calico:run:หมดอายุ', run);
  box.set('calico:tidied', String(NOW - DAY));
  put('หมดอายุ', { title: 'เก่า', savedAt: NOW - 30 * DAY - 1 });
  put('ครบพอดี', { savedAt: NOW - 30 * DAY });
  put('ไม่มีวันที่', { title: 'จากรุ่นก่อน' });
  put('นาฬิกาล้ำ', { savedAt: NOW + 400 * DAY });
  put('พัง', '{"template":');
  for (const id of ['หมดอายุ', 'ครบพอดี', 'มีแต่รูป', 'cutout:1']) photos.add(id);

  assert.equal(await tidyCards(NOW), 1);
  assert.deepEqual(cards().sort(), ['ครบพอดี', 'ไม่มีวันที่', 'นาฬิกาล้ำ', 'พัง', 'มีแต่รูป'].sort());
  assert.deepEqual([...photos], ['ครบพอดี', 'มีแต่รูป', 'cutout:1']);
  for (const id of ['ไม่มีวันที่', 'พัง', 'มีแต่รูป']) assert.equal(at(id), NOW, id);
  assert.equal(at('นาฬิกาล้ำ'), NOW + 400 * DAY, 'วันที่ในอนาคตไม่ถูกเขียนทับ นาฬิกาตอนนี้ต่างหากที่อาจผิด');
  assert.equal(JSON.parse(box.get('calico:card:ไม่มีวันที่')!).title, 'จากรุ่นก่อน');
  assert.equal(at('ครบพอดี'), NOW - 30 * DAY, 'เปิดแอปเฉย ๆ ไม่ใช่การแต่งต่อ');

  // แต่งต่อแล้วเริ่มนับใหม่ ส่วนใบที่ลบไม่ได้ไม่ขวางใบอื่น
  await saveDesign('ไม่มีวันที่', blank);
  assert.ok(at('ไม่มีวันที่') > 0 && at('ไม่มีวันที่') <= Date.now());
  put('ไม่มีวันที่', { ...blank, savedAt: NOW + 20 * DAY });
  put('0ดื้อ', { savedAt: NOW });
  assert.equal(await tidyCards(NOW + 20 * DAY), 1, 'ครบพอดี');
  await assert.rejects(tidyCards(NOW + 31 * DAY), /ลบไม่ได้/);
  assert.deepEqual(cards().sort(), ['0ดื้อ', 'นาฬิกาล้ำ', 'ไม่มีวันที่']);
  assert.deepEqual([...photos], ['cutout:1'], 'รูปสติกเกอร์ไม่ใช่ของการ์ดใบไหน ต้องอยู่เกิน 30 วัน');

  // ที่เก็บเต็มจนลงวันที่ไม่ได้ ของเดิมต้องยังอยู่
  put('เต็ม', { title: 'ยังอยู่' });
  full = true;
  await assert.rejects(tidyCards(NOW + 31 * DAY));
  assert.equal(JSON.parse(box.get('calico:card:เต็ม')!).title, 'ยังอยู่');
  assert.equal(box.get('calico:run:หมดอายุ'), run);
  full = false;

  // เลขคือวันที่ตามนาฬิกาเครื่องตอนเปิดแอปแต่ละครั้ง ห่างจากวันนี้กี่วัน
  for (const [name, story, left] of [
    ['นาฬิกาถอยไปครั้งเดียว', [-1, 'แต่ง', -60, 0, 1], 1],
    ['แต่งตอนนาฬิกาถอยอยู่', [-1, -60, 'แต่ง', 0, 1], 1],
    ['นาฬิกาล้ำไปครั้งเดียว', [-1, 'แต่ง', 60, 0, 1], 1],
    ['นาฬิกาล้ำอยู่หลายครั้ง', [-1, 'แต่ง', 60, 60, 61, 0, 1], 1],
    ['ไม่ได้เปิดแอปนาน กลับมายังเจอการ์ด', [-41, 'แต่ง', 0, 1], 1],
    ['ไม่ได้แต่งต่อ 31 วัน', [-31, 'แต่ง', -10, 0], 0],
    ['นาฬิกาเคยเพี้ยน แล้วไม่ได้แต่งต่อ', [-1, 'แต่ง', 60, 0, 20, 31], 0],
  ] as [string, (number | 'แต่ง')[], number][]) {
    box.clear();
    let clock = 0;
    for (const step of story) {
      if (step === 'แต่ง') put('ใบเดียว', { savedAt: clock });
      else await tidyCards((clock = NOW + step * DAY));
    }
    assert.equal(cards().length, left, name);
  }
});

test('เปิดกล่องรูปสติกเกอร์ไม่ได้ ยังได้รูปที่ค้างในหน่วยความจำและรู้ว่าไม่ครบ ลงเครื่องช้าแล้วไม่เห็นรูปซ้ำ', async (t) => {
  const box = new Map<string, unknown>();
  let broken = true;
  const reply = (work: () => unknown) => {
    const request: any = {};
    queueMicrotask(() => {
      request.result = work();
      request.onsuccess();
    });
    return request;
  };
  const db = {
    close() {},
    transaction() {
      const change: any = {
        error: new Error('เต็ม'),
        objectStore: () => ({ getAll: () => reply(() => [...box.values()]), put: (value: unknown, id: string) => reply(() => box.set(id, value)) }),
      };
      // ลงเครื่องแล้วแต่ฐานข้อมูลตอบว่าไม่สำเร็จ
      setImmediate(() => (broken ? change.onabort() : change.oncomplete()));
      return change;
    },
  };
  Object.assign(globalThis, { indexedDB: { open: () => reply(() => db) }, IDBKeyRange: { bound: () => null } });
  t.after(() => Object.assign(globalThis, { indexedDB: undefined, IDBKeyRange: undefined }));
  const cutout = { id: 'cutout:7', uri: 'data:image/png;base64,', width: 4, height: 3 };

  await assert.rejects(saveCutout(cutout), /เต็ม/);
  const half = await loadCutouts();
  assert.deepEqual(half.cutouts, [cutout]);
  assert.ok(half.trouble);
  broken = false;
  assert.deepEqual(await loadCutouts(), { cutouts: [cutout], trouble: undefined });
});
