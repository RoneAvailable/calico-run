import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packRuns, unpackRuns } from './backup.ts';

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
