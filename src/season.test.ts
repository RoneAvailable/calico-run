import assert from 'node:assert/strict';
import { test } from 'node:test';
import { celebrationYear, seasonAt } from './season.ts';

test('เปลี่ยนหมวกตอนเที่ยงคืนตามเวลาเครื่อง', () => {
  for (const [date, season] of [
    ['2026-11-30T23:59', null],
    ['2026-12-01T00:00', 'christmas'],
    ['2026-12-26T23:59', 'christmas'],
    ['2026-12-27T00:00', 'newyear'],
    ['2026-12-31T23:59', 'newyear'],
    ['2027-01-01T00:00', 'newyear'],
    ['2027-01-07T23:59', 'newyear'],
    ['2027-01-08T00:00', null],
  ] as const) {
    const ms = Date.parse(date);
    assert.equal(seasonAt(ms), season, date);
    assert.equal(celebrationYear(ms), date.startsWith('2026-11') ? 2569 : 2570);
  }
});
