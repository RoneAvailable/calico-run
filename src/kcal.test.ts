import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatKcal, isBody, kcal, readBody, totalKcal } from './kcal.ts';
import type { Run } from './track.ts';

const body = { kg: 60, cm: 165, age: 30 };
const walk: Run = { id: '1', startedAt: 1, distance: 2466, activeMs: 36.2 * 60_000, points: [], lostMs: 0 };
const run = { ...walk, distance: 5000, activeMs: 30 * 60_000 };

test('คิดตามความเร็วเฉลี่ย รวมทีละรอบก่อนปัด', () => {
  assert.equal(formatKcal(kcal(walk, body)), '109');
  assert.equal(formatKcal(kcal(run, body)), '329');
  assert.equal(totalKcal([walk, run], body), kcal(walk, body) + kcal(run, body));
  assert.equal(formatKcal(totalKcal([run, run, run, run], body)), '1,317');
  assert.equal(kcal(walk, { kg: 60 }), kcal(walk, { ...body, cm: 163 }));
  assert.equal(kcal({ ...run, distance: 3600 }, body), 108 + 1403.25 / 48);
});

test('เดินหนึ่งส่วน วิ่งสองส่วน ข้ามจุดพักและปรับตามระยะจริง', () => {
  const points = [0, 0.001, 1, 1.002].map((lat, i) => ({ lat, t: i * 60_000, lng: 0, ...(i === 2 && { gap: true as const }) }));
  assert.ok(Math.abs(kcal({ ...run, points }, body) - (250 + 1403.25 / 48)) < 1e-8);
  assert.equal(kcal({ ...run, points: points.slice(1, 3) }, body), kcal(run, body));
});

test('ลู่ใช้ก้าวเมื่อรู้จำนวนก้าวเดินเท่านั้น', () => {
  const treadmill = { ...run, indoor: true as const, steps: 4000 };
  assert.ok(Math.abs(kcal({ ...treadmill, walked: 1000 }, body) - (262.5 + 1403.25 / 48)) < 1e-9);
  for (const walked of [undefined, 0, -1, 4001, NaN]) assert.equal(kcal({ ...treadmill, walked }, body), kcal(run, body));
});

test('รับเลขไทย ช่องว่างและขอบช่วง ปฏิเสธค่าผิดทั้งตอนพิมพ์และเปิดไฟล์', () => {
  assert.deepEqual(readBody(' ๖๐.๕ ', '๑๖๕', '๓๐'), { ...body, kg: 60.5 });
  assert.deepEqual(readBody('25', ' ', ''), { kg: 25 });
  for (const b of [{ kg: 25, age: 10, cm: 100 }, { kg: 250, age: 100, cm: 230 }, body]) assert.ok(isBody(b));
  for (const w of ['', '24.9', '250.1', '60.', '60.00', '6e1', '60กก.', '๖๐,๕']) assert.equal(typeof readBody(w), 'string');
  for (const h of ['99', '231', '160.5', '-170', 'x']) assert.equal(typeof readBody('60', h), 'string');
  for (const a of ['9', '101', '30.0', '2e1']) assert.equal(typeof readBody('60', '', a), 'string');
  for (const bad of [null, {}, { kg: '60' }, { kg: 60.01 }, { kg: 60, age: null }, { kg: 60, cm: 231 }, { kg: 50, extra: true }]) assert.ok(!isBody(bad));
});
