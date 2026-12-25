/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import rows from './places.json' with { type: 'json' };
import { rankPlaces } from './places.ts';

const loop = (lat: number, lng: number) =>
  Array.from({ length: 200 }, (_, i) => ({ lat: lat + 0.003 * Math.sin(i / 32), lng: lng + 0.003 * Math.cos(i / 32), t: i }));
const names = (lat: number, lng: number) => rankPlaces(rows as never, loop(lat, lng)).map((p) => p.name);

test('วิ่งในสวนได้ชื่อสวนนั้นก่อน และเสนอไม่เกินสามที่', () => {
  const [park, lake] = [names(13.7306, 100.5418), names(16.414, 102.838)];
  assert.equal(park[0], 'สวนลุมพินี', park.join(', '));
  assert.match(lake[0], /บึงแก่นนคร/, lake.join(', '));
  assert.ok(park.length <= 3 && lake.length <= 3);
});

test('ไม่เสนอชื่อที่ซ้อนอยู่ในอันบน และที่ข้าง ๆ เมื่อเข้าไปวิ่งในที่หนึ่งแล้ว', () => {
  const rows = [['สวนลุม', 13, 100, 400], ['ลุม', 13, 100, 500], ['เมือง', 13, 100, 9000], ['สถานีข้างสวน', 13.01, 100, 100]] as [string, number, number, number][];
  assert.deepEqual(rankPlaces(rows, loop(13, 100)).map((p) => p.name), ['สวนลุม', 'เมือง']);
  assert.deepEqual(rankPlaces(rows.slice(3), loop(13, 100)).map((p) => p.name), ['สถานีข้างสวน'], 'ไม่ได้เข้าที่ไหนเลย ที่ใกล้ยังช่วยได้');
});

test('ที่ที่ห่างเกิน 3 กม. ไม่ถูกเสนอ และไม่มีเส้นทางก็ไม่พัง', () => {
  const far = [['ไกล', 14, 100, 100], ['ใกล้', 13.0, 100, 100]] as [string, number, number, number][];
  assert.deepEqual(rankPlaces(far, loop(13, 100)).map((p) => p.name), ['ใกล้']);
  assert.deepEqual(rankPlaces(far, []), []);
});
