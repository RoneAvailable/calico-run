import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packRuns, unpackExtras, unpackOwn, unpackRuns, unpackTrip } from './backup.ts';
import { FIRST_TRIP, SHORT_TRIP } from './journey.ts';
import { EMPTY, merge, type Library } from './library.ts';
import { FACTS } from './stickers.ts';

const run = (id: string, distance = 1000) => ({ id, startedAt: Number(id), distance, activeMs: 360_000, lostMs: 0, points: [{ lat: 13.73, lng: 100.54, t: Number(id) }] });

test('สำรองแล้วกู้กลับได้ครบเหมือนเดิม', () => {
  const runs = [run('1'), run('2', 5230)];
  assert.deepEqual(unpackRuns(packRuns(runs, 9), []), runs);
});

test('รอบที่มีในเครื่องแล้วไม่ถูกทับ และรอบซ้ำในไฟล์เหลือรอบเดียว', () => {
  const text = packRuns([run('1', 10), run('2'), run('2')], 9);
  assert.deepEqual(unpackRuns(text, [run('1', 999)])?.map((r) => r.id), ['2']);
});

test('ข้ามรอบที่เสีย แต่ไม่ทิ้งทั้งไฟล์', () => {
  const text = JSON.stringify({ app: 'calico-run', version: 1, runs: [run('1'), { id: '2' }, null, { ...run('3'), points: [{ lat: 'x' }] }] });
  assert.deepEqual(unpackRuns(text, [])?.map((r) => r.id), ['1']);
});

test('ไฟล์ที่ไม่ใช่ของแอปนี้ได้ null', () => {
  for (const text of ['', 'ไม่ใช่ JSON', '[]', '{}', '{"app":"อื่น","runs":[]}', '{"app":"calico-run"}']) assert.equal(unpackRuns(text, []), null, text);
});

const cutout = (id: string) => ({ id, uri: 'data:image/png;base64,AA', width: 640, height: 320 });
const library: Library = {
  ...EMPTY,
  recentDecor: [{ decor: 'gift-box' }, { decor: 'cheer-again', words: 'วันนี้ก็รอด' }],
  mine: [
    {
      id: 'mine:a',
      name: 'วิ่งเช้า',
      show: { day: true, month: true, year: false, clock: true, temp: false },
      stickers: [...FACTS.map((kind) => ({ id: kind, x: 0.1, y: 0.2, size: 1, turn: 0, kind, on: true })), { id: 'z', x: 0, y: 1, size: 2, turn: -30, kind: 'cutout', cutout: 'cutout:1' }],
    },
  ],
  ratings: { 'mine:a': { stars: 5, note: 'ชอบ' }, สามสี: { stars: 2, note: '' } },
  uses: { สามสี: { count: 3, at: 100 } },
};

test('ไฟล์สำรองพาแบบของฉัน ดาว และรูปสติกเกอร์ที่ใช้อยู่ไปด้วย กู้ซ้ำไม่มีของซ้ำ', () => {
  const text = packRuns([run('1')], 9, { library, cutouts: [cutout('cutout:1'), cutout('cutout:ไม่ได้ใช้')] });
  const file = unpackExtras(text, []);
  assert.deepEqual(file, { library, cutouts: [cutout('cutout:1')] });
  const once = merge(EMPTY, file.library, ['สามสี']);
  assert.deepEqual(once, library);
  assert.deepEqual(merge(once, file.library, ['สามสี']), once);
});

test('ไฟล์สำรองรุ่นเก่า หรือส่วนแบบของฉันเสีย ยังกู้รอบวิ่งได้', () => {
  const nothing = { library: EMPTY, cutouts: [] };
  for (const extra of [{}, { library: null, cutouts: 4 }, { library: { mine: 'x', ratings: [1], uses: 'abc' }, cutouts: [null, { id: '1', uri: 'data:image/png,', width: 1, height: 1 }, { ...cutout('cutout:2'), uri: 'https://x' }] }]) {
    const text = JSON.stringify({ app: 'calico-run', version: 1, runs: [run('1')], ...extra });
    assert.equal(unpackRuns(text, [])?.length, 1);
    assert.deepEqual(unpackExtras(text, []), nothing);
  }
});

test('เส้นทางรถไฟที่เลือกเองอยู่ในไฟล์ เส้นแรก ของเสีย และไฟล์เก่าไม่มีผล', () => {
  const trip = { from: 'ขอนแก่น', to: 'ตรัง', since: 5 };
  assert.deepEqual(unpackTrip(packRuns([], 9, undefined, trip)), trip);
  assert.equal(unpackTrip(packRuns([], 9, undefined, FIRST_TRIP)), null);
  assert.deepEqual(unpackTrip(packRuns([], 9, undefined, SHORT_TRIP)), SHORT_TRIP);
  assert.equal(unpackTrip(packRuns([], 9)), null);
  assert.equal(unpackTrip('{"trip":{"from":"ดาวอังคาร","to":"เชียงใหม่","since":1}}'), null);
});

test('ระยะรวม ก้าวบนลู่ และน้องที่เลือกอยู่ในไฟล์ ค่าเสียทิ้งเฉพาะค่านั้น ไฟล์เก่าไม่มีผล', () => {
  const own = { best: 80_000, step: 0.91, walk: 0.9, pet: 'coco' };
  const none = { best: undefined, step: undefined, walk: undefined, pet: undefined };
  assert.deepEqual(unpackOwn(packRuns([run('1')], 9, undefined, undefined, own), ['coco']), own);
  assert.deepEqual(unpackOwn(packRuns([run('1')], 9), ['coco']), none);
  assert.deepEqual(unpackOwn('{"best":"9","step":0.91,"pet":"coco"}', ['snow']), { ...none, step: 0.91 });
  assert.deepEqual(unpackOwn('{"best":1e999,"step":9,"walk":9,"pet":["coco"]}', ['coco']), none);
});

test('ข้อมูลคิดแคลไปกับไฟล์สำรองเท่านั้น ค่าเสียข้ามได้', () => {
  const body = { kg: 70.3, age: 43, cm: 174 };
  const text = packRuns([run('1')], 9, undefined, undefined, { body });
  assert.deepEqual(unpackOwn(text, []).body, body);
  assert.deepEqual(unpackRuns(text, []), [run('1')]);
  assert.equal(unpackOwn('{"body":{"kg":500}}', []).body, undefined);
  assert.equal(unpackOwn(packRuns([], 9), []).body, undefined);
});
