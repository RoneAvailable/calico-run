/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { axisTop, periodRun, RECENT_DAYS, report, splitHistory, type Report, type Span } from './report.ts';
import type { Run } from './track.ts';

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const run = (startedAt: number, distance = 1000, activeMs = 60_000): Run => ({
  id: String(startedAt),
  startedAt,
  distance,
  activeMs,
  lostMs: 0,
  points: [],
});
const NOW = at(2026, 12, 24);
const ids = (runs: Run[]) => runs.map((r) => r.id);
const filled = (r: Report) => r.bars.filter((b) => b.runs.length).map((b) => b.label);

test('รายวัน หนึ่งแท่งต่อวันของเดือน กุมภาปีอธิกสุรทินมี 29 วัน', () => {
  for (const [y, m, days] of [[2028, 2, 29], [2027, 2, 28], [2026, 4, 30], [2026, 12, 31]]) {
    const { bars } = report([], 'day', at(y, m, 15), NOW);
    assert.deepEqual(bars.map((b) => b.label), Array.from({ length: days }, (_, i) => String(i + 1)));
    assert.deepEqual(bars.map((b) => b.start), bars.map((_, i) => at(y, m, i + 1, 0)));
    assert.equal(new Set(bars.map((b) => b.key)).size, days);
  }
  const r = report([], 'day', at(2026, 12, 20), NOW);
  assert.equal(r.title, 'ธันวาคม 2569');
  assert.equal(r.bars[19].name, '20 ธ.ค. 2569');
});

test('23:59 กับ 00:00 อยู่คนละวัน ลำดับขาเข้ามั่วได้ และไม่แก้ของเดิม', () => {
  const late = run(at(2026, 12, 10, 23, 59), 1500, 500);
  const early = run(at(2026, 12, 11, 0, 0), 2000, 700);
  const noon = run(at(2026, 12, 11), 3000, 900);
  const other = run(at(2026, 11, 30, 23, 59), 9000);
  const runs = [early, other, noon, late];
  const before = structuredClone(runs);
  const r = report(runs, 'day', NOW, NOW);
  assert.deepEqual(runs, before);
  assert.deepEqual(ids(r.bars[9].runs), [late.id]);
  assert.deepEqual(ids(r.bars[10].runs), [noon.id, early.id]);
  assert.equal(r.bars[10].distance, 5000);
  assert.equal(r.bars[10].activeMs, 1600);
  assert.deepEqual([r.distance, r.activeMs, r.count], [6500, 2100, 3]);
});

test('รายเดือน 12 แท่งของปีนั้น ข้ามปีใหม่แล้วแยกปี', () => {
  const runs = [run(at(2027, 1, 1, 0, 0), 2000), run(at(2026, 12, 31, 23, 59), 1000), run(at(2026, 1, 5), 500)];
  const r = report(runs, 'month', NOW, NOW);
  assert.equal(r.title, 'ปี 2569');
  assert.equal(r.bars.length, 12);
  assert.deepEqual([r.bars[0].label, r.bars[0].name, r.bars[0].start], ['ม.ค.', 'มกราคม 2569', at(2026, 1, 1, 0)]);
  assert.deepEqual(filled(r), ['ม.ค.', 'ธ.ค.']);
  assert.deepEqual([r.distance, r.activeMs, r.count], [1500, 120_000, 2]);
  assert.equal(report(runs, 'month', at(2027, 6, 1), NOW).distance, 2000);
});

test('ไม่มีรอบวิ่งเลย ได้แท่งเปล่าและไปไหนต่อไม่ได้', () => {
  for (const [span, size] of [['day', 31], ['month', 12], ['year', 5]] as [Span, number][]) {
    const r = report([], span, NOW, NOW);
    assert.equal(r.bars.length, size);
    assert.deepEqual([r.distance, r.activeMs, r.count, r.prev, r.next], [0, 0, 0, null, null]);
  }
});

test('prev next ข้ามช่วงที่ว่าง แล้วเอาไปใช้เป็น at ต่อได้', () => {
  const runs = [run(at(2026, 12, 1, 0, 0)), run(at(2024, 1, 31, 23, 59)), run(at(2026, 8, 31, 23, 59))];
  const dec = report(runs, 'day', NOW, NOW);
  assert.equal(dec.next, null);
  const aug = report(runs, 'day', dec.prev!, NOW);
  assert.equal(aug.title, 'สิงหาคม 2569');
  assert.equal(report(runs, 'day', aug.next!, NOW).title, dec.title);
  const jan = report(runs, 'day', aug.prev!, NOW);
  assert.equal(jan.title, 'มกราคม 2567');
  assert.equal(jan.prev, null);
  // เดือนที่ว่างอยู่กลางๆ ก็ต้องหาเจอทั้งสองทาง
  const gap = report(runs, 'day', at(2025, 5, 1), NOW);
  assert.equal(report(runs, 'day', gap.prev!, NOW).title, jan.title);
  assert.equal(report(runs, 'day', gap.next!, NOW).title, aug.title);

  const y2026 = report(runs, 'month', NOW, NOW);
  assert.equal(y2026.next, null);
  const y2024 = report(runs, 'month', y2026.prev!, NOW);
  assert.equal(y2024.title, 'ปี 2567');
  assert.equal(y2024.prev, null);
  assert.equal(report(runs, 'month', y2024.next!, NOW).title, 'ปี 2569');
});

test('รายปี อย่างน้อย 5 แท่ง เกินนั้นเริ่มจากปีของรอบเก่าสุด', () => {
  const one = report([run(at(2026, 3, 1), 4000)], 'year', NOW, NOW);
  assert.equal(one.title, 'ทุกปี');
  assert.deepEqual(one.bars.map((b) => b.label), ['2565', '2566', '2567', '2568', '2569']);
  assert.deepEqual([one.bars[4].name, one.bars[4].start], ['2569', at(2026, 1, 1, 0)]);
  assert.deepEqual([one.distance, one.count, one.prev, one.next], [4000, 1, null, null]);

  const runs = [run(at(2023, 7, 1)), run(at(2020, 12, 31, 23, 59)), run(at(2026, 1, 1, 0, 0))];
  const seven = report(runs, 'year', at(2021, 1, 1), NOW);
  assert.equal(seven.bars.length, 7);
  assert.deepEqual(filled(seven), ['2563', '2566', '2569']);
  assert.equal(new Set(seven.bars.map((b) => b.key)).size, 7);
  assert.deepEqual([seven.distance, seven.activeMs, seven.count, seven.prev, seven.next], [3000, 180_000, 3, null, null]);
});

test('รายปี นาฬิกาถอยหลังไปปีก่อน รอบที่ลงวันที่เลยปีนี้ยังถูกนับ', () => {
  const runs = [run(at(2026, 12, 20)), run(at(2025, 5, 5)), run(at(2026, 3, 2))];
  const r = report(runs, 'year', NOW, at(2025, 6, 1));
  assert.deepEqual(r.bars.map((b) => b.label), ['2564', '2565', '2566', '2567', '2568', '2569']);
  assert.deepEqual([r.distance, r.count], [3000, 3]);
});

test('ยอดแกนปัดเป็น 1 2 5 กิโล ต่ำสุด 1 กิโล', () => {
  const cases = [[0, 1000], [900, 1000], [1000, 1000], [1001, 2000], [4900, 5000], [5000, 5000], [42195, 50_000], [100_000, 100_000]];
  for (const [meters, top] of cases) assert.equal(axisTop(meters), top, String(meters));
});

test('ประวัติ ครบ 30 วันพอดียังเป็นของล่าสุด ที่เก่ากว่าจัดกลุ่มตามเดือน', () => {
  const edge = NOW - 30 * 86_400_000; // 24 พ.ย. เที่ยง
  const runs = [
    run(at(2026, 10, 2), 100),
    run(edge, 200),
    run(at(2027, 1, 3), 300), // อนาคต
    run(edge - 1, 400),
    run(at(2025, 12, 31, 23, 59), 500),
    run(NOW, 600),
    run(at(2026, 10, 31, 23, 59), 700),
    run(at(2026, 11, 1, 0, 0), 800),
  ];
  const before = structuredClone(runs);
  const { recent, older } = splitHistory(runs, NOW);
  assert.deepEqual(runs, before);
  assert.equal(RECENT_DAYS, 30);
  assert.deepEqual(recent.map((r) => r.distance), [300, 600, 200]);
  assert.deepEqual(older.map((g) => g.name), ['พฤศจิกายน 2569', 'ตุลาคม 2569', 'ธันวาคม 2568']);
  assert.deepEqual(older.map((g) => g.runs.map((r) => r.distance)), [[400, 800], [700, 100], [500]]);
  assert.deepEqual(older.map((g) => g.distance), [1200, 800, 500]);
  assert.equal(new Set(older.map((g) => g.key)).size, 3);
  assert.deepEqual(splitHistory(runs, NOW, 0).recent.map((r) => r.distance), [300, 600]);
  assert.deepEqual(splitHistory([], NOW), { recent: [], older: [] });
});

test('การ์ดสรุปเดือน: ยอดตรงกับที่บวกเอง 23:59 วันสุดท้ายยังเป็นของเดือน เที่ยงคืนเป็นของเดือนถัดไป', () => {
  const runs = [
    run(at(2028, 2, 29, 23, 59), 7200, 2_400_000),
    run(at(2028, 3, 1, 0, 0), 9999),
    run(at(2028, 2, 1, 0, 0), 5230, 1_800_000),
    { ...run(at(2028, 2, 14, 19), 3000, 1_200_000), indoor: true as const, steps: 4000 },
    run(at(2028, 2, 14, 6), 2500, 900_000),
    run(at(2028, 1, 31, 23, 59), 8888),
    run(at(2027, 2, 14), 42_195),
  ];
  const before = structuredClone(runs);
  const feb = periodRun(runs, 'month', at(2028, 2, 10));
  assert.deepEqual(runs, before);
  const { bars, ...rest } = feb.period!;
  assert.deepEqual(rest, { span: 'month', key: '2028-02', name: 'กุมภาพันธ์ 2571', count: 4, far: 7200 });
  assert.equal(bars.length, 29, 'ปีอธิกสุรทิน');
  assert.deepEqual(bars.flatMap((meters, i) => (meters ? [[i + 1, meters]] : [])), [[1, 5230], [14, 5500], [29, 7200]]);
  assert.deepEqual({ ...feb, period: 0 }, { id: 'sum:2028-02', startedAt: at(2028, 2, 1, 0), distance: 17_930, activeMs: 6_300_000, lostMs: 0, points: [], period: 0 });
  assert.equal(periodRun(runs, 'month', at(2027, 2, 14)).period!.bars.length, 28);
});

test('การ์ดสรุปปี: สิบสองแท่ง ปี พ.ศ. ถูก และรอบไกลสุดคือรอบเดียว ไม่ใช่ยอดของเดือน', () => {
  const runs = [
    run(at(2026, 12, 31, 23, 59), 4000, 1000),
    run(at(2026, 12, 1), 4000, 1000),
    run(at(2026, 1, 1, 0, 0), 6000, 1000),
    run(at(2025, 12, 31, 23, 59), 50_000),
    run(at(2027, 1, 1, 0, 0), 60_000),
  ];
  const year = periodRun(runs, 'year', at(2026, 6, 1));
  assert.deepEqual([year.id, year.distance, year.activeMs], ['sum:2026', 14_000, 3000]);
  assert.deepEqual(year.period, { span: 'year', key: '2026', name: 'ปี 2569', bars: [6000, ...Array(10).fill(0), 8000], count: 3, far: 6000 });
});

test('การ์ดสรุปช่วงเดิมได้ id เดิมไม่ว่าเปิดจากรอบไหน คนละช่วงคนละ id และวิ่งเพิ่มแล้วยอดใหม่', () => {
  const old = [run(at(2026, 12, 1, 0, 0), 1000), run(at(2026, 12, 31, 23, 59), 2000)];
  const [a, b] = old.map((r) => periodRun(old, 'month', r.startedAt));
  assert.deepEqual(a, b);
  const more = periodRun([...old, run(NOW, 3500)], 'month', NOW);
  assert.deepEqual([more.id, more.distance, more.period!.count, more.period!.far], [a.id, 6500, 3, 3500]);
  const all = [at(2026, 1, 5), at(2026, 11, 5), at(2026, 12, 5), at(2025, 12, 5)].flatMap((t) => [periodRun(old, 'month', t).id, periodRun(old, 'year', t).id]);
  assert.deepEqual([...new Set(all)].sort(), ['sum:2025', 'sum:2025-12', 'sum:2026', 'sum:2026-01', 'sum:2026-11', 'sum:2026-12']);
});
