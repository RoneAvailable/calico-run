/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { progress, reached, STATIONS } from './journey.ts';

const names = (before: number, after: number) => reached(before, after).map((s) => s.name);

test('เริ่มที่กรุงเทพ แล้วบอกสถานีถัดไปกับระยะที่เหลือ', () => {
  assert.deepEqual(progress(0), { at: STATIONS[0], next: STATIONS[1], toNext: 4800, ratio: 0 });
  const p = progress(3200);
  assert.equal(p.next?.name, 'สามเสน');
  assert.equal(p.toNext, 1600);
  assert.ok(Math.abs(p.ratio - 2 / 3) < 1e-9, String(p.ratio));
});

test('ถึงระยะของสถานีพอดีนับว่าถึง ขาดไปเมตรเดียวยังไม่ถึง', () => {
  STATIONS.forEach((station, i) => {
    assert.equal(progress(station.km * 1000).at, station);
    if (i > 0) assert.equal(progress(station.km * 1000 - 1).at, STATIONS[i - 1]);
  });
});

test('เลยเชียงใหม่แล้วจอดที่เชียงใหม่ ไม่มีสถานีถัดไป', () => {
  for (const meters of [751_400, 900_000])
    assert.deepEqual(progress(meters), { at: STATIONS.at(-1), next: null, toNext: 0, ratio: 1 });
});

test('รอบเดียวผ่านหลายสถานีได้ครบ และรอบถัดไปไม่นับซ้ำ', () => {
  assert.deepEqual(names(3000, 8000), ['สามเสน', 'ชุมทางบางซื่อ']);
  assert.deepEqual(names(0, 4800), ['สามเสน']);
  assert.deepEqual(names(4800, 7000), []);
  assert.deepEqual(names(751_400, 900_000), []);
});
