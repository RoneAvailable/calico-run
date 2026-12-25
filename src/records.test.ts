/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { periodRun } from './report.ts';
import { brokenBy, fastestKm, RECORDS, recordRun, recordValue } from './records.ts';
import { metersBetween, type Point, type Run } from './track.ts';

const at = (day: number, h = 6) => new Date(2026, 11, day, h).getTime();
const LAT = 180 / (Math.PI * 6_371_008.8); // องศาต่อเมตร วิ่งขึ้นเหนือตรง ๆ จะได้รู้ระยะแน่นอน

type Leg = [meters: number, speed: number, gap?: 'พัก'];
/** วิ่งขึ้นเหนือทีละช่วง จุดละ 20 ม. · gap คือช่วงที่กดพักแล้วเดินไปเริ่มที่ใหม่ */
function points(start: number, legs: Leg[], every = 20): Point[] {
  const all: Point[] = [{ lat: 13.73, lng: 100.54, t: start }];
  for (const [meters, speed, gap] of legs) {
    const from = all.at(-1)!;
    const n = gap ? 1 : Math.ceil(meters / every);
    for (let i = 1; i <= n; i++) {
      const far = (meters * i) / n;
      all.push({ lat: from.lat + far * LAT, lng: from.lng, t: from.t + (far / speed) * 1000, ...(gap && { gap: true as const }) });
    }
  }
  return all;
}
const outdoor = (startedAt: number, legs: Leg[], every?: number): Run => ({
  id: String(startedAt),
  startedAt,
  distance: legs.reduce((sum, [meters, , gap]) => sum + (gap ? 0 : meters), 0),
  activeMs: legs.reduce((sum, [meters, speed, gap]) => sum + (gap ? 0 : (meters / speed) * 1000), 0),
  lostMs: 0,
  points: points(startedAt, legs, every),
});
const indoor = (startedAt: number, distance: number): Run => ({ id: String(startedAt), startedAt, distance, activeMs: 600_000, lostMs: 0, points: [], indoor: true });
const seconds = (...legs: Leg[]) => (fastestKm(outdoor(at(1), legs)) ?? NaN) / 1000;
const close = (a: number, b: number, what = '') => assert.ok(Math.abs(a - b) < 0.01, `${what} ได้ ${a} ต้องเป็น ${b}`);

test('กิโลที่เร็วสุดเริ่มตรงไหนก็ได้ ไม่ใช่เฉพาะกิโลเต็มจากจุดเริ่ม', () => {
  close(seconds([3000, 3]), 1000 / 3, 'เร็วคงที่');
  close(seconds([730, 3], [1000, 4], [650, 3]), 250, 'กิโลที่เร็วอยู่กลางรอบ');
  close(seconds([1300, 3], [1000, 4]), 250, 'กิโลสุดท้าย');
  close(seconds([1000, 4], [1300, 3]), 250, 'กิโลแรก');
  close(seconds([777, 3], [900, 4], [777, 3]), 900 / 4 + 100 / 3, 'ช่วงเร็วสั้นกว่ากิโล');
  close((fastestKm(outdoor(at(1), [[1130, 3], [1000, 4], [500, 3]], 470)) ?? 0) / 1000, 250, 'จุดห่างกันมากก็เฉลี่ยระหว่างจุดให้');
});

test('ไม่ถึงกิโลหรือไม่มี GPS ไม่มีสถิตินี้ ครบกิโลพอดีมี', () => {
  assert.equal(fastestKm(outdoor(at(1), [[999, 3]])), null);
  close(seconds([1000.01, 4]), 250);
  assert.equal(fastestKm(indoor(at(1), 8000)), null);
  assert.equal(fastestKm({ ...indoor(at(1), 8000), points: points(at(1), []) }), null);
});

test('ช่วงพักไม่นับทั้งระยะและเวลา', () => {
  close(seconds([600, 4], [300, 1, 'พัก'], [700, 4]), 250, 'พักแล้วเดินไปเริ่มที่ใหม่');
  close(seconds([600, 4], [0.001, 0.000001, 'พัก'], [700, 4]), 250, 'พักอยู่กับที่');
  assert.equal(fastestKm(outdoor(at(1), [[600, 4], [900, 5, 'พัก'], [300, 4]])), null, 'ระยะตอนพักไม่ช่วยให้ครบกิโล');
  close(seconds([600, 4], [5, 0.05], [700, 4]), 995 / 4 + 100, 'ยืนนิ่งโดยไม่กดพัก เวลาเดินต่อ');
});

test('GPS กระโดดหรือนาฬิกาถอยหลังไม่กลายเป็นกิโลที่เร็วเกินจริง', () => {
  close(seconds([800, 3], [150, 7.5], [800, 3]), 1000 / 3, 'เร็วกว่าคนวิ่งไหว ไม่นับ');
  close(seconds([500, 3], [600, 6.4], [500, 3]), 600 / 6.4 + 400 / 3, 'วิ่งเร็วจริงยังนับ');
  const run = outdoor(at(1), [[2000, 3]]);
  const late = run.points.map((p, i) => (i < 50 ? p : { ...p, t: p.t - 60_000 }));
  close((fastestKm({ ...run, points: late }) ?? 0) / 1000, 1000 / 3, 'นาฬิกาถอยหลังหนึ่งนาทีกลางรอบ');
  const twice = run.points.flatMap((p) => [p, p]);
  close((fastestKm({ ...run, points: twice }) ?? 0) / 1000, 1000 / 3, 'จุดซ้ำ');
});

test('เท่ากับไล่หาทีละเมตร บนเส้นทางสุ่มที่มีพัก', () => {
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let n = 0; n < 12; n++) {
    const legs = Array.from({ length: 25 }, (_, i): Leg => [30 + random() * 170, 1.5 + random() * 4, i % 8 === 7 ? 'พัก' : undefined]);
    const run = outdoor(at(1), legs, 60);
    const far = [0];
    const time = [0];
    run.points.forEach((p, i, { [i - 1]: before }) => {
      if (!i) return;
      far.push(far[i - 1] + (p.gap ? 0 : metersBetween(before, p)));
      time.push(time[i - 1] + (p.gap ? 0 : p.t - before.t));
    });
    const timeAt = (meters: number) => {
      const i = Math.max(1, far.findIndex((m) => m >= meters));
      return time[i - 1] + ((time[i] - time[i - 1]) * (meters - far[i - 1])) / (far[i] - far[i - 1] || 1);
    };
    let slow = Infinity;
    for (let from = 0; from + 1000 <= far.at(-1)!; from++) slow = Math.min(slow, timeAt(from + 1000) - timeAt(from));
    const fast = fastestKm(run)!;
    assert.ok(fast <= slow + 1 && slow - fast < 600, `รอบที่ ${n}: ${fast} เทียบ ${slow}`);
  }
});

test('รอบเดิมคิดครั้งเดียว หลายร้อยรอบยังเปิดหน้าได้ทันที', () => {
  const run = outdoor(at(1), [[2000, 4]]);
  const first = fastestKm(run);
  Object.defineProperty(run, 'points', { get: () => assert.fail('อ่านจุดซ้ำ') });
  assert.equal(fastestKm(run), first);
});

test('เจ้าของสถิติ: เท่ากันเป็นของรอบที่วิ่งก่อน ไม่ว่าเรียงมาแบบไหน', () => {
  const [a, b, c] = [outdoor(at(1), [[5000, 3]]), outdoor(at(2), [[5000, 3]]), indoor(at(3), 5009)]; // จอเห็น 5.00 ทั้งสามรอบ
  for (const runs of [[a, b, c], [c, b, a], [b, a, c]]) assert.deepEqual(RECORDS.map((kind) => recordRun(kind, runs)?.id), [a.id, a.id]);
  assert.equal(recordRun('far', [a, b, { ...c, distance: 5010 }])?.id, c.id, 'ลู่วิ่งถือสถิติไกลสุดได้');
  assert.deepEqual([recordRun('far', []), recordRun('fast', []), recordRun('fast', [c])], [undefined, undefined, undefined]);
  assert.equal(recordRun('far', [indoor(at(1), 4)]), undefined, '0.00 กม. ไม่ใช่สถิติ');
  assert.equal(recordRun('far', [b, c])?.id, b.id, 'ลบเจ้าของเดิมแล้วเป็นของรอบถัดมา');
});

test('ทำลายสถิติเมื่อตัวเลขที่เห็นดีขึ้น เทียบเฉพาะรอบที่วิ่งก่อน', () => {
  const first = outdoor(at(1), [[5000, 3]]);
  const broken = (run: Run, ...earlier: Run[]) => brokenBy(run, [run, ...earlier]).join();
  assert.equal(broken(first), '', 'รอบแรกไม่มีอะไรให้ทำลาย');
  assert.equal(broken(outdoor(at(2), [[5009, 3]]), first), '', 'ยังเห็น 5.00 เท่าเดิม');
  assert.equal(broken(outdoor(at(2), [[5010.01, 3]]), first), 'far');
  assert.equal(broken(outdoor(at(2), [[2000, 4]]), first), 'fast');
  assert.equal(broken(outdoor(at(2), [[6000, 4]]), first), 'far,fast');
  assert.equal(broken(outdoor(at(2), [[4000, 3]]), first), '');
  // 333.33 วินาทีเห็นเป็น 5:33 ต้องเห็น 5:32 ถึงจะเร็วกว่า
  assert.equal(broken(outdoor(at(2), [[2000, 1000 / 333.05]]), first), '');
  assert.equal(broken(outdoor(at(2), [[2000, 1000 / 332.95]]), first), 'fast');
  const next = outdoor(at(3), [[9000, 5]]);
  assert.equal(brokenBy(outdoor(at(2), [[6000, 3]]), [next, first]).join(), 'far', 'รอบที่วิ่งทีหลังไม่เกี่ยว');
  assert.equal(brokenBy(first, [next, first]).join(), '');
  assert.equal(brokenBy(next, [next]).join(), '', 'ลบรอบก่อนหน้าหมดแล้วกลายเป็นรอบแรก');
});

test('ลู่วิ่งทำลายได้แค่ไกลสุด และกิโลแรกที่มี GPS ยังไม่ใช่การทำลายสถิติ', () => {
  const [walk, mill, gps] = [indoor(at(1), 3000), indoor(at(2), 4000), outdoor(at(3), [[4500, 3]])];
  assert.equal(brokenBy(mill, [mill, walk]).join(), 'far');
  assert.equal(brokenBy(gps, [gps, mill, walk]).join(), 'far');
  assert.equal(recordRun('fast', [gps, mill, walk])?.id, gps.id);
});

test('ตัวเลขบนจอ และการ์ดสรุปไม่มีสถิติ', () => {
  const run = outdoor(at(1), [[12_345, 3.99]]);
  assert.deepEqual(RECORDS.map((kind) => recordValue(kind, run)), [{ value: '12.34', unit: 'กม.' }, { value: '4:10', unit: 'นาที' }]);
  const runs = [run, outdoor(at(2), [[13_000, 5]])];
  assert.deepEqual(brokenBy(periodRun(runs, 'month', at(5)), runs), []);
});
