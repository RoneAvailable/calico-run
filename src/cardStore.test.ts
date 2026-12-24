import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadPhoto, readDesign, savePhoto, storedSize, type Design } from './cardStore.ts';

const blank = {
  template: 'สติกเกอร์',
  format: 'สตอรี่',
  title: '',
  place: '',
  stickers: { route: { label: 'เส้นทาง', on: true, x: 0.9, y: 0.3 }, cat: { label: 'น้องตัวใหม่', on: true, x: 0.5, y: 0.5 } },
  show: { day: true, month: true, year: true, clock: false, temp: false },
  when: '2026-12-24T06:10',
  temp: '',
  framing: { x: 0.5, y: 0.5, zoom: 1 },
} as Design;
const read = (value: unknown, templates = ['สติกเกอร์', 'ตั๋วรถไฟ']) =>
  readDesign(typeof value === 'string' ? value : JSON.stringify(value), blank, templates, ['สตอรี่', 'โพสต์']);

test('แต่งไว้อย่างไร เปิดใหม่ได้เหมือนเดิม', () => {
  const design = {
    ...blank,
    template: 'ตั๋วรถไฟ',
    format: 'โพสต์',
    title: 'วิ่งเช้า',
    place: 'สวน',
    stickers: { ...blank.stickers, route: { label: 'เส้นทาง', on: false, x: 0, y: 1 } },
    show: { ...blank.show, year: false, temp: true },
    when: '2026-12-25T18:00',
    temp: '-5',
    framing: { x: -0.02, y: 0.7, zoom: 2.5 },
  };
  assert.deepEqual(read(design), design);
});

test('ไม่เคยแต่ง หรือข้อมูลพังทั้งก้อน ได้การ์ดเปล่า', () => {
  assert.deepEqual(readDesign(null, blank, [], []), blank);
  for (const text of ['', '{"template":', 'null', '[]', '7', '"x"', '{}']) assert.deepEqual(read(text), blank, text);
});

test('ค่าที่เสียกลับเป็นค่าเริ่มต้นทีละค่า ที่ดีอยู่ยังใช้ต่อ', () => {
  const broken = {
    title: 'ยังอยู่',
    place: 9,
    format: 'จัตุรัส',
    stickers: { route: { on: true, x: 7, y: 0 }, cat: { label: 'น้องตัวเก่า', on: false, x: 0.1, y: 0.2 }, หาย: { on: true, x: 0, y: 0 } },
    show: { day: 'yes', clock: true },
    when: '2026-99-99T06:10',
    temp: 'ร้อน',
    framing: { x: 0.5, y: 0.5, zoom: 90 },
  };
  assert.deepEqual(read(broken), {
    ...blank,
    title: 'ยังอยู่',
    stickers: { ...blank.stickers, cat: { label: 'น้องตัวใหม่', on: false, x: 0.1, y: 0.2 } },
    show: { ...blank.show, clock: true },
  });
  assert.deepEqual(read({ stickers: null, show: 3, framing: 'x', when: '' }), blank);
});

test('แบบที่ถูกถอดหรือยังล็อกอยู่ไม่ถูกเปิดขึ้นมา แต่ที่แต่งไว้ยังอยู่', () => {
  const kept = read({ template: 'ตั๋วรถไฟ', title: 'วิ่งเช้า' }, ['สติกเกอร์']);
  assert.equal(kept.template, 'สติกเกอร์');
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
