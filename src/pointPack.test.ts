/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { packPoints, unpackPoints } from './pointPack.ts';
import { addFix, startTrack } from './track.ts';

/** วิ่งวนสวนลุมพินีด้วย addFix ตัวจริง จุดหนึ่งต่อวินาที */
function lap(meters: number) {
  let track = startTrack(Date.parse('2026-12-24T06:00:00+07:00'));
  for (let d = 0; d <= meters; d += 2.9) {
    const a = d / 420;
    const fix = { lat: 13.73 + (330 * Math.sin(a)) / 111195, lng: 100.54 + (420 * Math.cos(a)) / 108000, t: track.since + (d / 2.9) * 1000, accuracy: 5, speed: 2.9 };
    track = addFix(track, fix);
  }
  return track.points;
}

test('แกะแล้วได้จุดเดิมทุกจุด รวมจุดหลังพักและซีกโลกใต้กับตะวันตก', () => {
  const run = lap(5000).map((p) => ({ ...p, t: Math.round(p.t) }));
  run[40] = { ...run[40], gap: true };
  assert.deepEqual(unpackPoints(packPoints(run)), run);
  const far = [{ lat: -33.856784, lng: -70.123456, t: 1 }, { lat: 0, lng: 0, t: 5 }];
  assert.deepEqual(unpackPoints(packPoints(far)), far);
  assert.deepEqual(unpackPoints(packPoints([])), []);
});

test('เล็กกว่า JSON อย่างน้อยสี่เท่า', () => {
  const run = lap(5000);
  assert.ok(run.length > 250);
  const ratio = JSON.stringify(run).length / packPoints(run).length;
  assert.ok(ratio > 4, ratio.toFixed(2));
});

test('ข้อความเสียได้ค่าที่ตัวตรวจจับได้ ไม่ใช่พิกัดมั่ว', () => {
  for (const text of ['x', '1,2', '1,2,3;;4,5,6', '?,1,1'])
    assert.ok(unpackPoints(text).some((p) => ![p.lat, p.lng, p.t].every(Number.isFinite)), text);
});
