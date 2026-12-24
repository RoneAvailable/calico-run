/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import rows from './places.json' with { type: 'json' };
import { rankPlaces } from './places.ts';

const loop = (lat: number, lng: number) =>
  Array.from({ length: 200 }, (_, i) => ({ lat: lat + 0.003 * Math.sin(i / 32), lng: lng + 0.003 * Math.cos(i / 32), t: i }));
const names = (lat: number, lng: number) => rankPlaces(rows as never, loop(lat, lng)).map((p) => p.name);

test('วิ่งในสวนได้ชื่อสวนนั้นใน 3 อันดับแรก', () => {
  assert.ok(names(13.7306, 100.5418).slice(0, 3).includes('สวนลุมพินี'), names(13.7306, 100.5418).join(', '));
  assert.ok(names(16.414, 102.838).slice(0, 3).some((n) => n.includes('บึงแก่นนคร')), names(16.414, 102.838).join(', '));
});

test('ที่ที่ห่างเกิน 3 กม. ไม่ถูกเสนอ และไม่มีเส้นทางก็ไม่พัง', () => {
  const far = [['ไกล', 14, 100, 100], ['ใกล้', 13.0, 100, 100]] as [string, number, number, number][];
  assert.deepEqual(rankPlaces(far, loop(13, 100)).map((p) => p.name), ['ใกล้']);
  assert.deepEqual(rankPlaces(far, []), []);
});
