/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fastest, leftover, splitLines, splits } from './splits.ts';
import { addFix, metersBetween, resumeTrack, startTrack, type Point } from './track.ts';

const T0 = 1_000_000;
const M_PER_DEG = 111_195.08; // เมตรต่อ 1 องศาละติจูด ตรงกับรัศมีโลกใน track.ts
const north = (meters: number) => ({ lat: 13.7 + meters / M_PER_DEG, lng: 100.5 });
const near = (actual: number[], expected: number[], tol: number) => {
  assert.equal(actual.length, expected.length, `ได้ ${actual} ควรเป็น ${expected}`);
  actual.forEach((ms, i) => assert.ok(Math.abs(ms - expected[i]) <= tol, `กิโลที่ ${i + 1} ได้ ${ms} ควรเป็น ${expected[i]} ±${tol}`));
};

/** วิ่งขึ้นเหนือทีละ step เมตร กิโลที่ i ใช้ seconds[i] วินาที */
function straight(seconds: number[], meters: number, step = 17) {
  const at = (m: number) => seconds.reduce((all, s, i) => all + s * Math.min(1, Math.max(0, m / 1000 - i)), 0) * 1000;
  const marks = [...Array.from({ length: Math.ceil(meters / step) }, (_, i) => i * step), meters];
  return { distance: meters, points: marks.map((m): Point => ({ ...north(m), t: T0 + at(m) })) };
}

// เพซเปลี่ยนกลางช่วงจุด 17 เมตร เดาตรงนั้นพลาดได้ถึง 17 x 0.12 / 2 วินาที
test('กิโลละเวลาตามที่วิ่งจริง จุด GPS ไม่ต้องตกตรงหลักกิโล', () =>
  near(splits(straight([300, 360, 240, 330], 3400)), [300_000, 360_000, 240_000], 1020));

test('ช่วงพักไม่นับ ทั้งเวลาและระยะที่เดินไประหว่างพัก', () => {
  const { points } = straight([300, 300, 300], 3000, 20);
  // พักที่ 1500 เมตร สิบนาที แล้วไปเริ่มใหม่ห่างไป 400 เมตร
  const rested = points.flatMap((p, i): Point[] => {
    if (i <= 75) return [p];
    const moved = { ...p, lat: p.lat + 400 / M_PER_DEG, t: p.t + 600_000 };
    return i === 76 ? [{ lat: points[75].lat + 400 / M_PER_DEG, lng: 100.5, t: points[75].t + 600_000, gap: true }, moved] : [moved];
  });
  near(splits({ points: rested, distance: 3000 }), [300_000, 300_000, 300_000], 100);
});

test('พักตรงหลักกิโลพอดี เวลาพักไม่ไปโผล่ในกิโลก่อนหรือหลัง', () => {
  const { points } = straight([300, 240], 2000, 20);
  const rested = points.flatMap((p, i): Point[] => (i < 50 ? [p] : i === 50 ? [p, { ...p, t: p.t + 90_000, gap: true }] : [{ ...p, t: p.t + 90_000 }]));
  near(splits({ points: rested, distance: 2000 }), [300_000, 240_000], 100);
});

test('รอบที่ผ่าน addFix จริง: พักสองครั้ง ได้ครบทุกกิโล รวมแล้วไม่เกินเวลาวิ่ง', () => {
  let [track, now, meters, active] = [startTrack(T0), T0, 0, 0];
  const go = (sec: number, speed: number) => {
    for (let i = 0; i < sec; i++) {
      now += 1000;
      active += 1000;
      meters += speed;
      track = addFix(track, { ...north(meters), t: now, accuracy: 5, speed });
    }
  };
  go(400, 3);
  now += 300_000;
  track = resumeTrack(track, now);
  go(500, 2.5);
  now += 45_000;
  track = resumeTrack(track, now);
  go(420, 4);
  const each = splits(track);
  near(each, [1000 / 3, 200 / 3 + 320, 180 + 137.5, 250].map((s) => s * 1000), 15_000); // จุดแรกหลังพักไม่นับระยะ หลักกิโลจึงเลื่อนได้ราวหนึ่งช่วงจุด
  assert.ok(each.reduce((a, b) => a + b, 0) <= active);
});

test('ระยะรวมของพิกัดคลาดจากระยะที่บันทึกนิดเดียว กิโลสุดท้ายไม่หายและไม่เกินมา', () => {
  const run = straight([300, 300, 300, 300, 300], 5000);
  const sum = run.points.slice(1).reduce((all, p, i) => all + metersBetween(run.points[i], p), 0);
  assert.ok(Math.abs(sum - 5000) < 1);
  for (const distance of [5000, sum * 1.0005, sum * 0.9995]) assert.equal(splits({ ...run, distance }).length, Math.floor(distance / 1000), `${distance}`);
  near(splits(run), Array(5).fill(300_000), 100);
  assert.equal(splits({ ...straight([300, 300, 300, 300, 300], 4997.5), distance: 5000 }).length, 5);
  assert.equal(splits({ ...run, distance: 4999.99 }).length, 4);
});

test('ไม่มีอะไรให้แบ่ง: ลู่วิ่ง จุดเดียว จุดซ้อนกัน ไม่ถึงกิโล ได้ []', () => {
  const p: Point = { ...north(0), t: T0 };
  assert.deepEqual(splits({ points: [], distance: 7200 }), []);
  assert.deepEqual(splits({ points: [], distance: 0 }), []);
  assert.deepEqual(splits({ points: [p], distance: 0 }), []);
  assert.deepEqual(splits({ points: [p, { ...p, t: T0 + 9000 }], distance: 0 }), []);
  assert.deepEqual(splits({ points: [p, { ...p, t: T0 + 9000 }], distance: 3000 }), []);
  assert.deepEqual(splits({ points: [p, { ...north(3000), t: T0 + 9000, gap: true }], distance: 0 }), []);
  assert.deepEqual(splits(straight([300], 999)), []);
});

test('ก้าวเดียวข้ามหลายหลักกิโล (สัญญาณหายนาน) ได้ครบทุกกิโล', () =>
  near(splits(straight([300, 300, 300, 300], 3500, 3500)), [300_000, 300_000, 300_000], 100));

test('ไม่เกิน most บรรทัด ต่อกันไม่มีช่องว่าง เวลารวมไม่หาย', () => {
  const size = (km: number, most: number) => {
    const each = Array.from({ length: km }, (_, i) => 300_000 + i);
    const lines = splitLines(each, most);
    assert.ok(lines.length <= most, `${km} กม. ได้ ${lines.length} บรรทัด`);
    assert.equal(lines.reduce((all, { ms }) => all + ms, 0), each.reduce((a, b) => a + b, 0));
    lines.forEach(({ from, to }, i) => assert.ok(from === (lines[i - 1]?.to ?? 0) + 1 && to >= from));
    assert.equal(lines.at(-1)?.to, km);
    return lines[0].to;
  };
  assert.deepEqual([1, 5, 12, 13, 24, 25, 42, 60, 61, 120, 123].map((km) => size(km, 12)), [1, 1, 1, 2, 2, 5, 5, 5, 10, 10, 20]);
  assert.deepEqual([2, 3, 42, 199, 201].map((km) => size(km, 2)), [1, 2, 42, 100, 201]);
  assert.deepEqual(splitLines([], 12), []);
});

test('ไวสุด: เทียบเพซต่อกิโล ไม่ใช่เวลารวม · บนจอเท่ากันหมดหรือมีบรรทัดเดียวไม่มีไวสุด', () => {
  const lines = (...all: [number, number][]) => { let km = 0; return all.map(([many, sec]) => ({ from: km + 1, to: (km += many), ms: sec * 1000 })); };
  assert.equal(fastest(lines([1, 330], [1, 309], [1, 358]))?.from, 2);
  assert.equal(fastest(lines([5, 1500], [5, 1450], [2, 610]))?.from, 6, 'กลุ่มท้ายสั้นกว่า เวลารวมน้อยกว่า แต่ไม่ได้ไวกว่า');
  assert.equal(fastest(lines([1, 300.1], [1, 300.9], [1, 300.5])), undefined);
  assert.equal(fastest(lines([1, 300])), undefined);
  assert.equal(fastest([]), undefined);
});

test('เศษหลังกิโลเต็ม: ยืนพักก่อนกดจบไม่ถูกนับเป็นระยะ และเวลาไม่หายไปเฉย ๆ', () => {
  const five = splitLines([300_000, 300_000, 300_000, 300_000, 300_000], 12);
  const left = (distance: number, sec: number) => leftover({ distance, activeMs: 1_500_000 + sec * 1000 }, five);
  assert.deepEqual(left(5230, 69), { meters: 230, ms: 69_000, still: false });
  assert.equal(left(5230, 69 + 95)?.still, false, 'วิ่งต่อจริง แค่พักด้วย');
  assert.equal(left(5020, 10)?.still, false);
  assert.equal(left(5010, 95)?.still, true);
  assert.deepEqual(left(5000, 95), { meters: 0, ms: 95_000, still: true });
  assert.equal(left(5009, 12)?.still, true, 'ไม่ถึง 10 เมตรเขียนได้แค่ 0.00 กม.');
  assert.equal(left(5000, 3), undefined);
  assert.equal(leftover({ distance: 800, activeMs: 300_000 }, []), undefined, 'ไม่มีบรรทัดกิโล ไม่มีเศษ');
});
