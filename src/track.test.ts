/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addFix, formatKm, formatPace, formatTime, metersBetween, pace, recentPace,
  resumeTrack, routeShape, startTrack, topSpeed, pauseTrack } from './track.ts';
import type { Fix, Point, Track } from './track.ts';
import { hasRoute, missingMeters, stepsAlong } from './track.ts';

test('เติมเฉพาะระยะที่ขาดตามเพซก่อนสัญญาณหาย', () => {
  const before = { ...addFix(startTrack(T0), fix(0, 0, 0)), distance: 240 };
  const gap = (sec: number, line: number, distance = 240, ms = 120_000) =>
    missingMeters({ ...before, distance }, ms, { ...before, seenAt: T0 + sec * 1000, distance: distance + line }, false);
  assert.equal(gap(60, 40), 0);
  assert.equal(gap(61, 40), 82);
  assert.equal(gap(100, 40, 199), 0);
  assert.equal(gap(100, 40, 200, 119_999), 0);
  assert.ok(gap(100, 40, 200) > 0);
  assert.equal(gap(100, 171), 0);
  assert.equal(gap(100, 170), 30);
  assert.equal(gap(100, 30, 700), 400);
  assert.equal(gap(600, 29), 0);
  const outdoor = (sec: number, m: number) => missingMeters(before, 120_000, addFix(before, fix(sec, m, 0)), false);
  near(outdoor(200, 190), 210, 0.1);
  assert.equal(outdoor(200, 400), 0);
  assert.equal(outdoor(600, 0), 0);
});

test('ลู่วิ่งไม่นับเวลาที่หายครั้งก่อนในเพซและไม่หักก้าวแรกที่กลับมา', () => {
  const before = { ...startTrack(T0), distance: 240 };
  const after = { ...before, seenAt: T0 + 100_000, lostMs: 100_000, distance: 241 };
  const next = { ...after, seenAt: T0 + 220_000 };
  assert.equal(missingMeters(before, 120_000, after, true), 200);
  assert.equal(missingMeters(after, 219_999, next, true), 0);
  assert.equal(missingMeters(after, 220_000, next, true), 241);
});

const LAT = 13.7563; // กรุงเทพฯ
const LNG = 100.5018;
const M_PER_DEG = 111_195; // เมตรต่อ 1 องศาละติจูด
const T0 = 1_000_000;

// พิกัดจากระยะ (เมตร) ไปทางตะวันออกและเหนือของจุดตั้งต้น
const ll = (east: number, north: number) => ({
  lat: LAT + north / M_PER_DEG,
  lng: LNG + east / (M_PER_DEG * Math.cos((LAT * Math.PI) / 180)),
});

const fix = (sec: number, east: number, north: number, extra: Partial<Fix> = {}): Fix => ({
  ...ll(east, north), t: T0 + sec * 1000, accuracy: 5, speed: 2.8, ...extra,
});

const near = (actual: number, expected: number, tol: number) =>
  assert.ok(Math.abs(actual - expected) <= tol, `ได้ ${actual} ควรเป็น ${expected} ±${tol}`);

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  return () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
}

test('metersBetween ตรงกับระยะที่รู้ค่า', () => {
  near(metersBetween({ lat: 13, lng: 100 }, { lat: 14, lng: 100 }), 111_200, 100);
  near(metersBetween(ll(0, 0), ll(100, 0)), 100, 0.5);
});

test('ทิ้งสัญญาณที่ใช้ไม่ได้', () => {
  const empty = startTrack(T0);
  const rejected: [string, Fix][] = [
    ['เก่ากว่าเวลาเริ่ม', fix(-1, 0, 0)],
    ['accuracy null', fix(1, 0, 0, { accuracy: null })],
    ['accuracy ติดลบ', fix(1, 0, 0, { accuracy: -1 })],
    ['accuracy 31', fix(1, 0, 0, { accuracy: 31 })],
  ];
  for (const [name, f] of rejected) assert.equal(addFix(empty, f).points.length, 0, name);

  const one = addFix(empty, fix(10, 0, 0));
  assert.equal(one.points.length, 1);
  const back = addFix(one, fix(9, 50, 0));
  assert.equal(back.points.length, 1, 'ย้อนเวลา');
  assert.equal(back.distance, 0);
  const jump = addFix(one, fix(11, 500, 0));
  assert.equal(jump.points.length, 1, 'กระโดด 500 ม. ใน 1 วินาที');
  assert.equal(jump.distance, 0);
});

function standStill(seed: number, speed: number) {
  const g = gaussian(mulberry32(seed));
  const rho = Math.exp(-1 / 30);
  const k = 4 * Math.sqrt(1 - rho * rho);
  let ex = 4 * g();
  let ey = 4 * g();
  let track = startTrack(T0);
  for (let s = 0; s <= 600; s++) {
    track = addFix(track, fix(s, ex + g(), ey + g(), { speed }));
    ex = rho * ex + k * g();
    ey = rho * ey + k * g();
  }
  return track.distance;
}
const seeds = Array.from({ length: 20 }, (_, i) => i + 1);

test('ยืนนิ่ง 10 นาที เพิ่มระยะไม่ถึง 30 ม. ทุก seed', () => {
  for (const seed of seeds) assert.ok(standStill(seed, 0.1) < 30, `seed ${seed}`);
});

test('ยืนนิ่ง 10 นาทีโดยเครื่องไม่บอกความเร็ว เพิ่มระยะเฉลี่ยไม่ถึง 10 ม. ต่อนาที', () => {
  // แยกการแกว่งจากการเดินช้าไม่ได้ จึงคุมที่ค่าเฉลี่ย ถ้าหยุดนานให้กดพัก
  const mean = seeds.reduce((sum, seed) => sum + standStill(seed, -1), 0) / seeds.length;
  assert.ok(mean < 100, `เฉลี่ย ${mean.toFixed(1)} ม.`);
  console.log(`ยืนนิ่ง speed -1 เฉลี่ย ${mean.toFixed(1)} ม. ใน 10 นาที`);
});

function runNorth(track: Track, fromSec: number, toSec: number, offset = 0) {
  for (let s = fromSec; s <= toSec; s++) track = addFix(track, fix(s, 0, offset + 2.8 * s));
  return track;
}

test('พัก 5 นาที ย้ายไป 400 ม. ไม่นับระยะ และจุดแรกหลังวิ่งต่อมี gap', () => {
  const before = runNorth(startTrack(T0), 0, 100);
  const resumed = resumeTrack(before, T0 + 400_000);
  const after = addFix(resumed, fix(401, 400, 280));
  assert.equal(after.distance, before.distance);
  assert.equal(after.points.length, before.points.length + 1);
  assert.equal(after.points.at(-1)!.gap, true);
  assert.equal(after.lostMs, 0);
});

test('สัญญาณเงียบ 60 วินาทีระหว่างวิ่ง นับใน lostMs และยังนับระยะเส้นตรง', () => {
  const before = addFix(addFix(startTrack(T0), fix(0, 0, 0)), fix(5, 0, 14));
  const after = addFix(before, fix(65, 0, 182));
  assert.equal(after.lostMs, 60_000);
  near(after.distance, 182, 1);
});

test('สัญญาณหายจนกดพัก ต้องนับใน lostMs', () => {
  const before = addFix(startTrack(T0), fix(0, 0, 0));
  assert.equal(pauseTrack(before, T0 + 300_000).lostMs, 300_000);
  assert.equal(pauseTrack(before, T0 + 5_000).lostMs, 0);
});

test('pace เป็น null เมื่อวิ่งสั้นมาก', () => {
  assert.equal(pace(0, 0), null);
  assert.equal(pace(5, 3000), null);
  near(pace(1000, 360_000)!, 360, 1e-9);
});

test('recentPace ตรงกับความเร็วจริงทุกวินาทีเมื่อวิ่งคงที่', () => {
  const { points } = runNorth(startTrack(T0), 0, 120);
  for (let s = 60; s <= 120; s++) {
    const now = T0 + s * 1000;
    near(recentPace(points.filter((p) => p.t <= now), now)!, 1000 / 2.8, 4);
  }
});

test('recentPace ขึ้นค่าตลอดตอนเดินช้า และหายไปเมื่อหยุดครบนาที', () => {
  for (const speed of [1, 1.2, 1.4]) {
    let track = startTrack(T0);
    for (let s = 0; s <= 300; s++) {
      track = addFix(track, fix(s, 0, speed * s, { speed }));
      if (s >= 60) near(recentPace(track.points, T0 + s * 1000)!, 1000 / speed, 5);
    }
    assert.equal(recentPace(track.points, T0 + 361_000), null);
  }
});

test('recentPace ช้าลงเมื่อหยุดยืน', () => {
  const { points } = runNorth(startTrack(T0), 0, 120);
  const end = T0 + 120_000;
  const moving = recentPace(points, end)!;
  near(moving, 1000 / 2.8, 40);
  const stopped = recentPace(points, end + 15_000);
  assert.ok(stopped === null || stopped > moving * 1.2, `${moving} -> ${stopped}`);
});

test('recentPace ไม่นับช่วงก่อนกดพัก', () => {
  // ก่อนพักวิ่งเร็ว 5 ม./วิ หลังพักวิ่ง 2 ม./วิ = 500 วินาทีต่อกิโล
  const points: Point[] = [];
  for (let s = 0; s <= 10; s++) points.push({ ...ll(0, 5 * s), t: T0 + s * 1000 });
  for (let s = 0; s <= 15; s++) {
    points.push({ ...ll(0, 100 + 2 * s), t: T0 + (12 + s) * 1000, ...(s === 0 ? { gap: true as const } : {}) });
  }
  near(recentPace(points, T0 + 27_000)!, 500, 5);
});

test('formatTime', () => {
  const cases: [number, string][] = [[0, '0:00'], [59, '0:59'], [60, '1:00'], [3599, '59:59'], [3600, '1:00:00']];
  for (const [s, text] of cases) assert.equal(formatTime(s * 1000), text);
});

test('formatKm ปัดลง', () => {
  assert.equal(formatKm(4999), '4.99');
  assert.equal(formatKm(0), '0.00');
  assert.equal(formatKm(5000), '5.00');
});

test('formatPace', () => {
  assert.equal(formatPace(null), '-:--');
  assert.equal(formatPace(100_000), '-:--');
  assert.equal(formatPace(384), '6:24');
});

const W = 300;
const H = 200;
const PAD = 20;
const P = (east: number, north: number, i: number): Point => ({ ...ll(east, north), t: T0 + i * 1000 });
const coords = (d: string) =>
  [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));

test('routeShape อยู่ในกรอบ เหนืออยู่บน ตะวันออกอยู่ขวา สัดส่วนคงเดิม', () => {
  for (const [e, n] of [[400, 100], [100, 400]]) {
    const shape = routeShape([P(0, 0, 0), P(e, 0, 1), P(e, n, 2)], W, H, PAD)!;
    const [a, b, c] = coords(shape.d);
    for (const p of [a, b, c, shape.start, shape.end]) {
      assert.ok(p.x >= PAD - 0.1 && p.x <= W - PAD + 0.1, `x ${p.x}`);
      assert.ok(p.y >= PAD - 0.1 && p.y <= H - PAD + 0.1, `y ${p.y}`);
    }
    assert.ok(b.x > a.x, 'ตะวันออกอยู่ขวา');
    assert.ok(c.y < b.y, 'เหนืออยู่บน');
    near((b.x - a.x) / (b.y - c.y), e / n, (e / n) * 0.01);
    near(shape.start.x, a.x, 0.1);
    near(shape.end.y, c.y, 0.1);
  }
});

test('routeShape คืน null เมื่อไม่มีรูปให้วาด', () => {
  assert.equal(routeShape([], W, H, PAD), null);
  assert.equal(routeShape([P(0, 0, 0)], W, H, PAD), null);
  assert.equal(routeShape([P(0, 0, 0), P(0, 0, 1), P(0, 0, 2)], W, H, PAD), null);
});

test('routeShape เส้นตรงเหนือ-ใต้', () => {
  const shape = routeShape([P(0, 0, 0), P(0, 500, 1)], W, H, PAD)!;
  assert.ok(!/NaN|Infinity/.test(shape.d), shape.d);
  near(shape.start.x, W / 2, 0.1);
  near(shape.end.x, W / 2, 0.1);
  near(shape.start.y, H - PAD, 0.1);
  near(shape.end.y, PAD, 0.1);
});

test('routeShape แยกเส้นตามช่วงที่กดพัก จุดในเส้นตรงกับที่วาด', () => {
  const shape = routeShape([P(0, 0, 0), P(100, 0, 1), { ...P(300, 50, 2), gap: true }, P(400, 80, 3), { ...P(500, 0, 4), gap: true }], W, H, PAD)!;
  assert.deepEqual(shape.lines.map((line) => line.length), [2, 2, 1]);
  const drawn = shape.lines.map((line) => line.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')).join('');
  assert.equal(drawn, shape.d);
  assert.deepEqual([shape.lines[0][0], shape.lines[2][0]], [shape.start, shape.end]);
});

test('hasRoute ต้องมีทั้งเส้นและระยะ ลู่วิ่งกับรอบที่ GPS หายไม่มี', () => {
  const run = (points: Point[], distance: number) => hasRoute({ points, distance } as Parameters<typeof hasRoute>[0]);
  assert.deepEqual([run([], 5000), run([P(0, 0, 0)], 20), run([P(0, 0, 0), P(0, 0, 1)], 0), run([P(0, 0, 0), P(20, 0, 1)], 20)], [false, false, false, true]);
});

const dots = (...xy: [number, number][]) => xy.map(([x, y]) => ({ x, y }));
const degrees = (turn: number) => Math.round((turn * 180) / Math.PI);

test('stepsAlong ก้าวเท่ากันตลอดเส้น ข้ามจุด GPS ที่ถี่กว่าก้าวได้', () => {
  const whole = stepsAlong([dots([0, 0], [100, 0])], 25);
  assert.deepEqual(whole.map(({ x }) => x), [0, 25, 50, 75, 100]);
  const often = stepsAlong([dots(...Array.from({ length: 101 }, (_, x): [number, number] => [x, 0]))], 25);
  often.forEach((step, i) => near(step.x, whole[i].x, 1e-6));
  assert.equal(often.length, whole.length);
  // เลี้ยวกลางก้าว ระยะที่เหลือนับต่อบนเส้นถัดไป
  const bent = stepsAlong([dots([0, 0], [30, 0], [30, 40])], 20);
  assert.deepEqual(bent.map(({ x, y }) => [x, y]), [[0, 0], [20, 0], [30, 10], [30, 30]]);
});

test('stepsAlong หันตามทางที่กำลังไป ไม่บิดตาม GPS ที่แกว่ง', () => {
  const turns = (...xy: [number, number][]) => stepsAlong([dots(...xy)], 20).map(({ turn }) => degrees(turn));
  assert.deepEqual(turns([0, 0], [60, 0]), [0, 0, 0, 0], 'ไปขวา');
  assert.deepEqual(turns([0, 0], [0, 40]), [90, 90, 90], 'ลงล่าง');
  assert.deepEqual(turns([0, 40], [0, 0]), [-90, -90, -90], 'ขึ้นบน');
  const shaky = stepsAlong([dots(...Array.from({ length: 41 }, (_, i): [number, number] => [i * 5, i % 2 ? 2 : -2]))], 30);
  assert.ok(shaky.every(({ turn }) => Math.abs(degrees(turn)) < 12), shaky.map(({ turn }) => degrees(turn)).join());
});

test('stepsAlong กดพักแล้วเริ่มนับใหม่ เส้นสั้นกว่าก้าวได้หนึ่งรอยที่หันถูกทาง จุดเดี่ยวและจุดซ้ำไม่เป็น NaN', () => {
  const two = stepsAlong([dots([0, 0], [30, 0]), dots([100, 100], [100, 130])], 20);
  assert.deepEqual(two.map(({ x, y, turn }) => [x, y, degrees(turn)]), [[0, 0, 0], [20, 0, 0], [100, 100, 90], [100, 120, 90]]);
  assert.deepEqual(stepsAlong([dots([0, 0], [0, -5])], 20).map(({ turn }) => degrees(turn)), [-90]);
  for (const line of [dots([7, 7]), dots([7, 7], [7, 7], [7, 7]), dots([0, 0], [0, 0], [50, 0], [50, 0])])
    for (const step of stepsAlong([line], 20)) assert.ok(Object.values(step).every(Number.isFinite), JSON.stringify([line, step]));
  assert.deepEqual(stepsAlong([], 20), []);
});

// สนามจำลอง 5,000 ม.: ทางตรง 1,000 ม. -> ลู่ 400 ม. 7 รอบครึ่ง (3,000 ม.) -> ทางตรง 1,000 ม.
const COURSE = 5000;
const STRAIGHT = 84.39; // ทางตรงของลู่มาตรฐาน
const R = (400 - 2 * STRAIGHT) / (2 * Math.PI);

function lap(s: number): [number, number] {
  const arc = Math.PI * R;
  let d = s % 400;
  if (d < STRAIGHT) return [d, 0];
  d -= STRAIGHT;
  if (d < arc) return [STRAIGHT + R * Math.sin(d / R), R - R * Math.cos(d / R)];
  d -= arc;
  if (d < STRAIGHT) return [STRAIGHT - d, 2 * R];
  d -= STRAIGHT;
  return [-R * Math.sin(d / R), R + R * Math.cos(d / R)];
}

function course(s: number): [number, number] {
  if (s < 1000) return [s - 1000, 0];
  if (s < 4000) return lap(s - 1000);
  const [x, y] = lap(3000);
  // จบครึ่งรอบที่ฝั่งตรงข้าม แล้วออกทางตรงต่อไปทางเหนือ
  return [x, y + (s - 4000)];
}

function simulate(seed: number, unknownSpeed: boolean) {
  const g = gaussian(mulberry32(seed));
  const rho = Math.exp(-1 / 30);
  const k = 4 * Math.sqrt(1 - rho * rho);
  const rand = mulberry32(seed + 1000);
  let ex = 4 * g();
  let ey = 4 * g();
  let track = startTrack(T0);
  const end = Math.ceil(COURSE / 2.8);
  for (let t = 0; t <= end; t++) {
    const [x, y] = course(Math.min(2.8 * t, COURSE));
    const speed = unknownSpeed ? -1 : 2.8 + (rand() * 0.4 - 0.2);
    track = addFix(track, fix(t, x + ex + g(), y + ey + g(), { speed }));
    ex = rho * ex + k * g();
    ey = rho * ey + k * g();
  }
  return (track.distance - COURSE) / COURSE;
}

for (const unknownSpeed of [false, true]) {
  const label = unknownSpeed ? 'speed -1' : 'speed จริง ±0.2';
  test(`วิ่งจำลอง 5 กม. มีสัญญาณรบกวน (${label}) คลาดไม่เกิน 3% ทุก seed`, (t) => {
    const errors = Array.from({ length: 20 }, (_, i) => simulate(i + 1, unknownSpeed) * 100);
    const mean = errors.reduce((a, b) => a + b, 0) / errors.length;
    const meanAbs = errors.reduce((a, b) => a + Math.abs(b), 0) / errors.length;
    const worst = errors.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
    t.diagnostic(`${label}: mean ${mean.toFixed(2)}% mean|err| ${meanAbs.toFixed(2)}% worst ${worst.toFixed(2)}%`);
    assert.ok(Math.abs(worst) <= 3, `worst ${worst.toFixed(2)}% mean ${mean.toFixed(2)}%`);
  });
}

test('เร็วสุดระหว่างสองจุด ไม่นับข้ามช่วงพัก', () => {
  const at = (meters: number, t: number, gap?: true) => ({ lat: 13.73 + meters / 111_195, lng: 100.54, t, ...(gap && { gap }) });
  assert.equal(topSpeed([]), 0);
  assert.equal(topSpeed([at(0, 0)]), 0);
  assert.ok(Math.abs(topSpeed([at(0, 0), at(30, 10_000), at(90, 20_000), at(900, 21_000, true), at(920, 31_000)]) - 6) < 0.05);
});
