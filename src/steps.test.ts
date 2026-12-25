/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { isStepLength, isWalkFit, learnStepLength, learnStride, readDistance, STEP_LENGTH, stepCounter, strideAt } from './steps.ts';

const G = 9.81;
const { PI, sin, cos, exp } = Math;

function random(seed: number) {
  const next = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bell = () => Math.sqrt(-2 * Math.log(next())) * cos(2 * PI * next());
  return { next, bell };
}

type Body = { up: number; ahead?: number; side?: number; tilt?: number }; // ความเร่งของเครื่องในโลก ไม่รวมแรงโน้มถ่วง
type Move = (sec: number) => Body;
type Part = { sec: number; move: Move };

const still: Move = () => ({ up: 0 });

/**
 * จังหวะก้าวจำลอง คืนท่ากับจำนวนก้าวจริง จังหวะแกว่งราว 3% และเท้าซ้ายขวาแรงไม่เท่ากัน
 * วิ่ง: เท้าแตะพื้น 65% ของก้าว ที่เหลือลอยตัว (ค่าที่เครื่องวัดได้ราว 0) มีแรงกระแทกส้นเท้าเป็นยอดที่สอง
 * เดิน: ตัวขึ้นลงเบากว่า มีสองยอดต่อก้าวแรงพอ ๆ กัน
 */
function gait(cadence: number, place: 'มือ' | 'กระเป๋า' | 'รัดแขน', kind: 'วิ่ง' | 'เดิน') {
  const phase = (sec: number) => (cadence / 60) * (sec + 0.03 * (sin(sec * 0.9) / 0.9 + sin(sec * 2.3) / 2.3));
  const limp = { มือ: 0.1, กระเป๋า: 0.35, รัดแขน: 0.15 }[place]; // พกข้างเดียว ข้างนั้นแรงกว่า
  const swing = { มือ: 7, กระเป๋า: 4, รัดแขน: 5 }[place] * (kind === 'วิ่ง' ? 1 : 0.4);
  const move: Move = (sec) => {
    const steps = phase(sec);
    const f = steps % 1;
    const stride = sin(PI * steps);
    const foot = Math.floor(steps) % 2 ? 1 + limp : 1 - limp;
    const up =
      kind === 'วิ่ง'
        ? (f < 0.65 ? G * (PI / 1.3) * sin((PI * f) / 0.65) * foot : 0) - G + 12 * foot * exp(-(((f - 0.07) / 0.03) ** 2))
        : (cadence / 100) * foot * (1.5 * sin(2 * PI * f) + 1.5 * sin(4 * PI * f + 1) + 2 * exp(-(((f - 0.1) / 0.04) ** 2)));
    return { up, ahead: swing * stride + 1.5 * cos(2 * PI * f), side: 0.3 * swing * cos(PI * steps), tilt: (place === 'มือ' ? 0.4 : 0.15) * stride };
  };
  return { move, steps: (sec: number) => phase(sec) - phase(0) };
}

/** ถือเครื่องไว้ในมือแล้วแกว่งแขนสองท่อน สองก้าวต่อรอบ มือจึงขึ้นลงช้ากว่าลำตัวเท่าตัวและแรงพอ ๆ กัน มุมเป็นองศา */
function swinging({ move, steps }: ReturnType<typeof gait>, arm: number, elbow: number): Move {
  const hand = (sec: number) => {
    const turn = PI * steps(sec);
    const upper = ((-15 + arm * sin(turn)) * PI) / 180;
    const fore = upper + ((90 + elbow * sin(turn - 0.4)) * PI) / 180;
    return [0.29 * sin(upper) + 0.33 * sin(fore), -0.29 * cos(upper) - 0.33 * cos(fore)];
  };
  const h = 0.004;
  return (sec) => {
    const [a, b, c] = [sec - h, sec, sec + h].map(hand);
    const [ahead, up] = [0, 1].map((i) => (a[i] - 2 * b[i] + c[i]) / h ** 2);
    const body = move(sec);
    return { ...body, ahead, up: body.up + up };
  };
}

/** ป้อนท่าต่อ ๆ กันให้ตัวนับ เครื่องหันทางไหนก็ได้ เวลาระหว่างค่าไม่เท่ากัน และหายไปบางค่า */
function count(parts: Part[], { hz = 60, seed = 1, noise = 0.3, drop = 0.05 } = {}) {
  const { next, bell } = random(seed);
  const add = stepCounter();
  const spin = [next(), next(), next()].map((v) => v * 2 * PI);
  let steps = 0;
  let start = 0;
  let t = 0;
  const after: number[] = []; // ก้าวสะสมเมื่อจบแต่ละท่า
  for (const { sec, move } of parts) {
    for (; t < start + sec; t += (1 / hz) * (0.7 + 0.6 * next())) {
      if (next() < drop) continue;
      const { up, ahead = 0, side = 0, tilt = 0 } = move(t - start);
      let [x, y, z] = [ahead * cos(tilt) - (up + G) * sin(tilt), side, (up + G) * cos(tilt) + ahead * sin(tilt)];
      [x, y] = [x * cos(spin[0]) - y * sin(spin[0]), x * sin(spin[0]) + y * cos(spin[0])];
      [y, z] = [y * cos(spin[1]) - z * sin(spin[1]), y * sin(spin[1]) + z * cos(spin[1])];
      [x, z] = [x * cos(spin[2]) - z * sin(spin[2]), x * sin(spin[2]) + z * cos(spin[2])];
      steps += add(5000 + t * 1000, x + noise * bell(), y + noise * bell(), z + noise * bell())?.steps ?? 0;
    }
    start += sec;
    after.push(steps);
  }
  return after;
}

const off = (got: number, real: number) => ((got - real) / real) * 100;

for (const place of ['มือ', 'กระเป๋า', 'รัดแขน'] as const) {
  test(`เดินและวิ่ง 90 ถึง 210 ก้าวต่อนาที เครื่องอยู่ที่${place} คลาดไม่เกิน 5%`, (t) => {
    for (const [kind, cadence] of [['เดิน', 90], ['เดิน', 105], ['เดิน', 125], ['วิ่ง', 145], ['วิ่ง', 160], ['วิ่ง', 175], ['วิ่ง', 190], ['วิ่ง', 210]] as const) {
      const real = gait(cadence, place, kind);
      const errors = [30, 60, 100].map((hz, i) => off(count([{ sec: 120, move: real.move }], { hz, seed: cadence + i })[0], real.steps(120)));
      t.diagnostic(`${kind} ${cadence}/นาที ที่ 30, 60, 100 Hz: ${errors.map((e) => `${e.toFixed(1)}%`).join(' ')}`);
      errors.forEach((e) => assert.ok(Math.abs(e) <= 5, `${kind} ${cadence} คลาด ${e.toFixed(1)}%`));
    }
  });
}

test('ถือในมือแล้วแกว่งแขนงอขึ้นลง นับครบ ไม่เหลือครึ่งหรือศูนย์ คลาดไม่เกิน 5%', (t) => {
  for (const [kind, cadences] of [['เดิน', [95, 110, 125]], ['วิ่ง', [150, 160, 170, 180, 195]]] as const) {
    for (const [arm, elbow] of [[10, 5], [20, 10], [30, 10]]) {
      const errors = cadences.map((cadence) => {
        const real = gait(cadence, 'รัดแขน', kind);
        return off(count([{ sec: 60, move: swinging(real, arm, elbow) }], { seed: cadence })[0], real.steps(60));
      });
      t.diagnostic(`${kind} แขน ±${arm}° ที่ ${cadences.join(', ')}/นาที: ${errors.map((e) => `${e.toFixed(1)}%`).join(' ')}`);
      errors.forEach((e, i) => assert.ok(Math.abs(e) <= 5, `${kind} ${cadences[i]} แขน ±${arm}° คลาด ${e.toFixed(1)}%`));
    }
  }
});

test('เดินช้าพกกระเป๋า ก้าวละสองยอดแรง ๆ ไม่นับเกินเท่าตัว', (t) => {
  for (const cadence of [88, 95, 102, 109]) {
    const move: Move = (sec) => {
      const steps = (cadence / 60) * sec;
      return { up: (Math.floor(steps) % 2 ? 1.35 : 0.65) * (4 * sin(2 * PI * steps) + 5 * sin(4 * PI * steps + 1)) };
    };
    const error = off(count([{ sec: 60, move }], { seed: cadence })[0], cadence);
    t.diagnostic(`${cadence}/นาที คลาด ${error.toFixed(1)}%`);
    assert.ok(Math.abs(error) <= 5, `${cadence} คลาด ${error.toFixed(1)}%`);
  }
});

test('วิ่งสิบวินาทีสลับยืนสิบวินาที ไม่นับช่วงยืนเป็นก้าว คลาดไม่เกิน 5%', (t) => {
  const run = gait(185, 'กระเป๋า', 'วิ่ง');
  const got = count(Array.from({ length: 20 }, (_, i) => ({ sec: 10, move: i % 2 ? still : run.move }))).at(-1)!;
  const error = off(got, 10 * run.steps(10));
  t.diagnostic(`คลาด ${error.toFixed(1)}%`);
  assert.ok(Math.abs(error) <= 5, `${error}`);
});

test('วิ่ง หยุดยืน เดิน แล้ววิ่งต่อ นับครบและไม่นับตอนยืน', (t) => {
  const run = gait(165, 'กระเป๋า', 'วิ่ง');
  const walk = gait(110, 'กระเป๋า', 'เดิน');
  const got = count([
    { sec: 60, move: run.move },
    { sec: 25, move: still },
    { sec: 40, move: walk.move },
    { sec: 50, move: run.move },
    { sec: 25, move: still },
  ]);
  const real = run.steps(60) + walk.steps(40) + run.steps(50);
  t.diagnostic(`รวม ${got[4].toFixed(0)} จริง ${real.toFixed(0)} คลาด ${off(got[4], real).toFixed(1)}% · ตอนยืนได้ ${(got[1] - got[0]).toFixed(1)} กับ ${(got[4] - got[3]).toFixed(1)}`);
  assert.ok(Math.abs(off(got[4], real)) <= 5);
  assert.ok(got[1] - got[0] < 4 && got[4] - got[3] < 4);
});

test('วางบนลู่ แกว่งแขนช้า ๆ กระแทกไม่กี่ครั้ง และวางนิ่ง ไม่นับเป็นก้าว', (t) => {
  const thump = (...at: number[]): Move => (sec) => ({ up: at.reduce((sum, s) => sum + 25 * exp(-(((sec - s) / 0.05) ** 2)), 0) });
  const cases: [string, Move, number?][] = [
    // ลู่สั่นเบา ๆ ตามเท้าคนวิ่ง บวกเสียงมอเตอร์กับสายพาน
    ['วางบนลู่ที่มีคนวิ่ง', (s) => ({ up: 0.6 * sin(2 * PI * 2.75 * s) + 0.4 * sin(2 * PI * 4.5 * s) + 1 * sin(2 * PI * 27 * s) }), 0.05],
    ['แกว่งแขนช้า ๆ ไปมา', (s) => ({ up: 1.5 * cos(2 * PI * 0.5 * s), ahead: 4 * sin(2 * PI * 0.5 * s), tilt: 0.5 * sin(2 * PI * 0.5 * s) })],
    ['ยกขึ้นลงช้า ๆ', (s) => ({ up: 3 * sin(2 * PI * 0.4 * s) })],
    ['กระแทกครั้งเดียว', thump(20)],
    ['เคาะสามทีติดกัน', thump(20, 20.4, 20.8)],
    ['กระแทกเป็นครั้ง ๆ ห่างไม่เท่ากัน', thump(5, 9.1, 11.8, 20, 21.7, 40)],
    ['วางนิ่ง', still],
  ];
  for (const [name, move, noise] of cases) {
    const [got] = count([{ sec: 60, move }], { noise });
    t.diagnostic(`${name}: ${got.toFixed(1)}`);
    assert.equal(got, 0, name);
  }
});

test('ล็อกจอระหว่างวิ่ง ไม่เดาก้าวช่วงที่ไม่ได้ข้อมูล และค่าเสียไม่ทำให้พัง', () => {
  const run = gait(160, 'มือ', 'วิ่ง');
  const add = stepCounter();
  let steps = 0;
  for (let ms = 0; ms < 100_000; ms += 16) {
    if (ms > 40_000 && ms < 70_000) continue;
    steps += add(ms, 0, 0, run.move(ms / 1000).up + G)?.steps ?? 0;
    assert.equal(add(ms - 5, 1, 2, 3), null); // เวลาย้อน
    assert.equal(add(ms + 1, NaN, 0, 0), null);
  }
  const real = run.steps(40) + run.steps(100) - run.steps(70);
  assert.ok(Math.abs(off(steps, real)) <= 5, `${steps} จริง ${real}`);
});

test('จำความยาวก้าวเฉพาะเมื่อนับก้าวได้มากพอและได้ตลอดรอบ', () => {
  assert.ok(Math.abs(learnStepLength(5000, 5500, 34 * 60_000, 60_000)! - 5000 / 5500) < 1e-9);
  assert.equal(learnStepLength(300, 340, 2 * 60_000, 0), null); // สั้นไป
  assert.equal(learnStepLength(5000, 2600, 34 * 60_000, 0), null); // ก้าวน้อยเกินจะเป็นทั้งรอบ
  assert.equal(learnStepLength(5000, 3800, 34 * 60_000, 10 * 60_000), null); // ล็อกจอไปสิบนาที
  assert.equal(learnStepLength(1350, 825, 10 * 60_000, 0), null); // นับได้ครึ่งเดียวของ 165 ก้าว/นาที
  assert.equal(learnStepLength(2000, 1650, 10 * 60_000, 0), 2000 / 1650); // วิ่งเร็วก้าวยาวเกินเมตรได้จริง
  assert.equal(learnStepLength(42_000, 5500, 34 * 60_000, 0), null); // พิมพ์ผิด
  assert.equal(learnStepLength(5000, 0, 34 * 60_000, 0), null);
  for (const bad of [undefined, null, '0.9', NaN, Infinity, 0, -1, 0.1, 9]) assert.equal(isStepLength(bad), false);
  assert.ok(isStepLength(STEP_LENGTH));
});

test('คนเดินกะระยะด้วยก้าวเดิน ไม่ใช่ก้าววิ่ง และเดินเร็วขึ้นก้าวยาวขึ้น', () => {
  // จังหวะกับความเร็วของคนสูง 163 ซม. จากสูตรในงานวิจัยที่อ้างไว้ใน steps.ts (นาทีต่อไมล์ -> ก้าวต่อไมล์)
  for (const pace of [15, 17.5, 20, 25, 30]) {
    const perMile = (1949 + 1916) / 2 + 63.4 * pace - 14.1 * (163 / 2.54);
    const error = off(strideAt(perMile / pace, {}), 1609.344 / perMile);
    assert.ok(Math.abs(error) <= 1, `${pace} นาทีต่อไมล์ คลาด ${error.toFixed(1)}%`);
  }
  assert.ok(strideAt(115, {}) < STEP_LENGTH * 0.87);
  assert.equal(strideAt(165, {}), STEP_LENGTH);
  assert.equal(strideAt(165, { step: 1, walk: 0.8 }), 1);
  assert.ok(Math.abs(strideAt(115, { step: 1, walk: 0.8 }) / strideAt(115, {}) - 0.8) < 1e-9);
});

test('แก้ระยะแล้วจำแยกเดินกับวิ่ง รอบที่ปนกันไม่จำ', () => {
  const minutes = 60_000;
  // เดิน 20 นาที 2,300 ก้าว กะไว้ 1,600 เมตร ลู่บอก 1,440
  assert.deepEqual(learnStride(1440, 1600, 2300, 2300, 20 * minutes, 0, {}), { walk: 0.9 });
  // รอบต่อมากะด้วย 0.9 แล้ว ยังแก้ลงได้อีก และก้าววิ่งที่จำไว้ไม่เปลี่ยน
  const again = learnStride(1200, 1500, 2300, 2300, 20 * minutes, 0, { step: 0.95, walk: 0.9 });
  assert.equal(again.step, 0.95);
  assert.ok(Math.abs(again.walk! - 0.72) < 1e-9);
  assert.deepEqual(learnStride(3000, 2700, 3300, 0, 20 * minutes, 0, { walk: 0.9 }), { walk: 0.9, step: 3000 / 3300 });
  assert.deepEqual(learnStride(2000, 2400, 3000, 1500, 23 * minutes, 0, { walk: 0.9 }), { walk: 0.9 }); // เดินสลับวิ่ง
  assert.deepEqual(learnStride(2400, 500, 1600, 1600, 20 * minutes, 0, {}), {}); // วิ่งแต่นับได้ครึ่งเดียว จังหวะเลยดูเหมือนเดิน
  assert.deepEqual(learnStride(100, 80, 120, 120, minutes, 0, {}), {}); // สั้นไป
  for (const bad of [undefined, null, '1', NaN, 0, 0.5, 1.7]) assert.equal(isWalkFit(bad), false);
});

test('ระยะที่พิมพ์ รับจุด จุลภาค และเลขไทย ตั้งแต่ 10 เมตรถึง 100 กม.', () => {
  for (const [text, meters] of [['5', 5000], ['5.2', 5200], ['5,2', 5200], [' ๕.๒๕ ', 5250], ['๑๐', 10_000], ['5.', 5000], ['.5', 500], ['0.01', 10], ['100', 100_000]] as const) {
    assert.equal(readDistance(text, 'กม.'), meters, text);
  }
  for (const [text, meters] of [['10', 10], ['๓๕๐', 350], ['412.6', 413], ['5200', 5200], ['100000', 100_000]] as const) assert.equal(readDistance(text, 'เมตร'), meters, text);
  for (const bad of ['', ' ', '.', ',', '0', '0.004', '100.1', '-5', '5.2.1', '1,234.5', '1e1', '5 km', 'ห้า', 'Infinity']) assert.equal(readDistance(bad, 'กม.'), null, bad);
  for (const bad of ['', '9', '0.35', '100001']) assert.equal(readDistance(bad, 'เมตร'), null, bad);
});

test('ปรับเฉพาะก้าวที่ยังไม่จำตามส่วนสูง และจำก้าวเดินจากระยะที่ปรับแล้ว', () => {
  const cm = 180;
  for (const cadence of [115, 165]) {
    assert.ok(Math.abs(strideAt(cadence, { cm }) / strideAt(cadence, {}) - cm / 163) < 1e-9);
    const known = { walk: 0.9, step: 1 };
    assert.equal(strideAt(cadence, { ...known, cm }), strideAt(cadence, known));
  }
  const learned = learnStride(1440, 1600 * cm / 163, 2300, 2300, 1_200_000, 0, { cm });
  assert.ok(Math.abs(learned.walk! - 0.9) < 1e-9);
});
