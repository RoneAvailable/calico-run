/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { historyRows, tickOf, togglePick } from './history.ts';
import { splitHistory } from './report.ts';
import type { Run } from './track.ts';

const NOW = new Date(2026, 11, 24, 12).getTime();
const run = (month: number, day: number): Run => ({
  id: `${month}/${day}`,
  startedAt: new Date(2026, month - 1, day, 6).getTime(),
  distance: 1000,
  activeMs: 360_000,
  lostMs: 0,
  points: [],
});
const rows = (runs: Run[], touched = {}) =>
  historyRows(splitHistory(runs, NOW), touched).map((row) => (row.month ? `${row.month.name} ${row.open ? 'เปิด' : 'พับ'}` : row.run.id));

test('รอบล่าสุดขึ้นครบ เดือนเก่าพับไว้จนกว่าจะกด', () => {
  const runs = [run(12, 20), run(12, 1), run(11, 3), run(11, 2), run(9, 9)];
  assert.deepEqual(rows(runs), ['12/20', '12/1', 'พฤศจิกายน 2569 พับ', 'กันยายน 2569 พับ']);
  assert.deepEqual(rows(runs, { '2026-11': true }), ['12/20', '12/1', 'พฤศจิกายน 2569 เปิด', '11/3', '11/2', 'กันยายน 2569 พับ']);
  assert.deepEqual(rows([]), []);
});

test('ไม่มีรอบล่าสุดเลย เดือนใหม่สุดเปิดรอไว้ แต่ยังพับเองได้', () => {
  const runs = [run(9, 9), run(11, 3)];
  assert.deepEqual(rows(runs), ['พฤศจิกายน 2569 เปิด', '11/3', 'กันยายน 2569 พับ']);
  assert.deepEqual(rows(runs, { '2026-11': false }), ['พฤศจิกายน 2569 พับ', 'กันยายน 2569 พับ']);
});

test('ติ๊กทั้งเดือน: ติ๊กบางรอบอยู่ก็เติมให้ครบ ครบแล้วเอาออก ไม่แตะเดือนอื่น', () => {
  const month = [run(11, 3), run(11, 2)];
  const some = togglePick(new Set(['9/9']), [month[0]]);
  assert.deepEqual([tickOf(some, month), tickOf(some, [month[0]]), tickOf(some, [month[1]])], ['mixed', true, false]);
  const all = togglePick(some, month);
  assert.deepEqual([...all], ['9/9', '11/3', '11/2']);
  assert.equal(tickOf(all, month), true);
  assert.deepEqual([...togglePick(all, month)], ['9/9']);
  assert.deepEqual([...some], ['9/9', '11/3'], 'ของเดิมไม่ถูกแก้');
});
