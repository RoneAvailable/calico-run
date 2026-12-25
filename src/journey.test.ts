/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { arrivedBy, FIRST_TRIP, isFirstTrip, isTrip, isUnchosen, kmLeft, lockText, movedText, nextTrip, notAhead, progress, reached, SHORT_TRIP, STATIONS, tripKm, tripMeters, type Trip } from './journey.ts';
import { findPlaces, LINES, linesOf, provinceOf, route, stationName, tripName } from './railway.ts';
import type { Run } from './track.ts';

const names = (before: number, after: number) => reached(before, after).map((s) => s.name);

test('เริ่มที่กรุงเทพ แล้วบอกสถานีถัดไปกับระยะที่เหลือ', () => {
  assert.deepEqual(progress(0), { at: STATIONS[0], next: STATIONS[1], toNext: 7500, ratio: 0 });
  const p = progress(5000);
  assert.equal(p.next?.name, 'ชุมทางบางซื่อ');
  assert.equal(p.toNext, 2500);
  assert.ok(Math.abs(p.ratio - 2 / 3) < 1e-9, String(p.ratio));
});

test('ถึงระยะของสถานีพอดีนับว่าถึง ขาดไปเมตรเดียวยังไม่ถึง', () => {
  STATIONS.forEach((station, i) => {
    assert.equal(progress(station.km * 1000).at, station);
    if (i > 0) assert.equal(progress(station.km * 1000 - 1).at, STATIONS[i - 1]);
  });
});

test('เลยเชียงใหม่แล้วจอดที่เชียงใหม่ ไม่มีสถานีถัดไป', () => {
  for (const meters of [751_400, 900_000])
    assert.deepEqual(progress(meters), { at: STATIONS.at(-1), next: null, toNext: 0, ratio: 1 });
});

test('วิ่งครบระยะที่บอกว่าเหลือแล้วถึงจริง และไม่บอกเกินร้อยเมตร', () => {
  for (const goal of [7500, 22_200])
    for (let total = 0; total < goal; total += 7) {
      const told = Math.round(Number(kmLeft(goal - total)) * 1000);
      assert.ok(told >= goal - total && told < goal - total + 100, `${total} บอก ${told}`);
    }
  assert.equal(kmLeft(22.2 * 1000 - 19_960), '2.3');
  assert.equal(kmLeft(2200.0000000003), '2.2'); // เศษจากการคูณทศนิยม
  assert.equal(kmLeft(0.2), '0.1');
});

test('รอบเดียวผ่านหลายสถานีได้ครบ และรอบถัดไปไม่นับซ้ำ', () => {
  assert.deepEqual(names(3000, 23_000), ['ชุมทางบางซื่อ', 'ดอนเมือง']);
  assert.deepEqual(names(0, 7500), ['ชุมทางบางซื่อ']);
  assert.deepEqual(names(7500, 22_000), []);
  assert.deepEqual(names(751_400, 900_000), []);
});

const PLACES = LINES.flatMap(({ tracks }) => tracks.flat()).filter((s) => s.province);
const kmOf = (from: string, to: string) => route(from, to).at(-1)!.km;

test('ระยะจากกรุงเทพตรงกับที่ประกาศไว้ และขากลับเท่าขาไป', () => {
  for (const [to, km] of [
    ['เชียงใหม่', 751],
    ['หนองคาย', 621],
    ['อุบลราชธานี', 575],
    ['ชุมทางหาดใหญ่', 945],
    ['สุไหงโก-ลก', 1159],
    ['ตรัง', 845],
    ['นครศรีธรรมราช', 832],
    ['กาญจนบุรี', 133],
    ['อรัญประเทศ', 255],
  ] as const)
    assert.equal(Math.round(kmOf('กรุงเทพ', to)), km, to);
  for (const a of PLACES)
    for (const b of PLACES) {
      if (a.name === b.name) continue;
      const there = route(a.name, b.name);
      const back = route(b.name, a.name);
      assert.equal(there.at(-1)!.km, back.at(-1)!.km, `${a.name} ${b.name}`);
      assert.equal(there[0].km, 0);
      there.forEach((s, i) => assert.ok(i === 0 || s.km > there[i - 1].km, `${a.name} ${b.name} ${s.name}`));
    }
});

test('เปลี่ยนสายที่ชุมทางจริง', () => {
  const stops = (from: string, to: string) => route(from, to).map((s) => s.name);
  const north = stops('นครสวรรค์', 'ขอนแก่น');
  assert.deepEqual(north, ['นครสวรรค์', 'ลพบุรี', 'ชุมทางบ้านภาชี', 'สระบุรี', 'ชุมทางแก่งคอย', 'นครราชสีมา', 'ชุมทางถนนจิระ', 'ชุมทางบัวใหญ่', 'ขอนแก่น']);
  assert.equal(kmOf('นครสวรรค์', 'ขอนแก่น'), 515.8);
  const south = stops('เชียงใหม่', 'ชุมทางหาดใหญ่');
  assert.ok(south.includes('ชุมทางบางซื่อ') && south.includes('ชุมทางตลิ่งชัน') && !south.includes('กรุงเทพ'), south.join());
  assert.deepEqual(stops('ตรัง', 'นครศรีธรรมราช'), ['ตรัง', 'ชุมทางทุ่งสง', 'ชุมทางเขาชุมทอง', 'นครศรีธรรมราช']);
  assert.ok(stops('อยุธยา', 'ชลบุรี').join().includes('กรุงเทพ,ชุมทางฉะเชิงเทรา,ชลบุรี'));
});

test('ชัยภูมิไปได้สองทาง เลือกทางที่สั้นกว่าเสมอ', () => {
  assert.deepEqual(route('ขอนแก่น', 'จัตุรัส').map((s) => s.name), ['ขอนแก่น', 'ชุมทางบัวใหญ่', 'จัตุรัส']);
  assert.equal(kmOf('กรุงเทพ', 'จัตุรัส'), 310.2);
});

test('ระยะทั้งทริปปัดเป็นเลขเต็มเฉพาะทริปยาว', () => {
  assert.deepEqual([6.5, 71.1, 99.9, 751.4].map(tripKm), [6.5, 71.1, 99.9, 751]);
});

test('ค่าตั้งต้นยังเป็นเส้นเดิมทุกสถานี', () => {
  assert.equal(route(FIRST_TRIP.from, FIRST_TRIP.to), STATIONS);
  assert.equal(STATIONS.length, 14);
  for (const { tracks } of LINES) assert.ok(!tracks.flat().some((s) => s.name === 'สามเสน'));
  assert.ok(isTrip(FIRST_TRIP) && isFirstTrip(FIRST_TRIP));
  // เลือกเส้นเดิมใหม่ทีหลัง ระยะเริ่มที่ศูนย์ ของที่ปลดล็อกจึงไม่ตรงสถานีแล้ว
  assert.equal(isFirstTrip({ ...FIRST_TRIP, since: 5 }), false);
});

const run = (startedAt: number, km: number): Run => ({ id: String(startedAt), startedAt, distance: km * 1000, activeMs: 1, lostMs: 0, points: [] });

test('เส้นใหม่นับเฉพาะรอบที่เริ่มหลังจากเลือก', () => {
  const runs = [run(300, 4), run(200, 3), run(100, 50)];
  const trip: Trip = { from: 'เชียงใหม่', to: 'ชุมทางหาดใหญ่', since: 200 };
  assert.equal(tripMeters(runs, FIRST_TRIP), 57_000);
  assert.equal(tripMeters(runs, trip), 7000);
  assert.equal(tripMeters(runs, { ...trip, since: 301 }), 0);
  assert.equal(progress(tripMeters(runs, trip), route(trip.from, trip.to)).next?.name, 'ลำพูน');
});

test('รอบที่พาถึงสถานีพูดถึงเส้นที่เลือก และถึงปลายทางได้', () => {
  const trip: Trip = { from: 'บ้านปากพลี', to: 'ปราจีนบุรี', since: 200 };
  const runs = [run(400, 9), run(300, 40), run(200, 4.3), run(100, 50)];
  assert.equal(arrivedBy(runs[3], runs, trip), undefined);
  assert.equal(arrivedBy(runs[2], runs, trip), undefined);
  assert.equal(arrivedBy(runs[1], runs, trip)?.name, 'ปราจีนบุรี');
  assert.equal(arrivedBy(runs[0], runs, trip), undefined);
  const stations = route(trip.from, trip.to);
  assert.deepEqual(progress(tripMeters(runs, trip), stations), { at: stations.at(-1), next: null, toNext: 0, ratio: 1 });
  assert.equal(arrivedBy(runs[3], runs, FIRST_TRIP)?.name, 'รังสิต');
});

test('ทริปแรกสลับสั้นกับยาวได้โดยระยะไม่หาย ทริปอื่นเริ่มใหม่', () => {
  assert.deepEqual(route(SHORT_TRIP.from, SHORT_TRIP.to).map((s) => s.name), STATIONS.slice(0, 5).map((s) => s.name));
  assert.deepEqual(nextTrip(FIRST_TRIP, 9330, 'กรุงเทพ', 'อยุธยา', 500), SHORT_TRIP);
  assert.deepEqual(nextTrip(SHORT_TRIP, 72_000, 'กรุงเทพ', 'เชียงใหม่', 500), FIRST_TRIP);
  // วิ่งเลยอยุธยามาแล้ว เลือกแล้วต้องมีทางให้วิ่ง ไม่ใช่ถึงทันที
  assert.equal(nextTrip(FIRST_TRIP, 71_100, 'กรุงเทพ', 'อยุธยา', 500).since, 500);
  assert.equal(nextTrip(FIRST_TRIP, 9330, 'กรุงเทพ', 'ลพบุรี', 500).since, 500);
  assert.equal(nextTrip({ ...FIRST_TRIP, since: 5 }, 0, 'กรุงเทพ', 'อยุธยา', 500).since, 500);
  assert.ok(isTrip(SHORT_TRIP) && isFirstTrip(SHORT_TRIP));
  assert.deepEqual([FIRST_TRIP, SHORT_TRIP, { ...FIRST_TRIP, since: 5 }].map(isUnchosen), [true, false, false]);
});

test('หลังวิ่งจบบอกว่าขบวนขยับไปเท่าไร และอีกเท่าไรได้แบบใหม่', () => {
  const runs = [run(300, 21), run(200, 5.23), run(100, 3)];
  assert.equal(movedText(runs[0], runs, FIRST_TRIP), 'รอบนี้ขบวนขยับ 21.0 กม. ผ่าน 1 สถานี');
  assert.equal(movedText(runs[1], runs, FIRST_TRIP), 'รอบนี้ขบวนขยับ 5.2 กม. ผ่าน 1 สถานี');
  assert.equal(movedText(runs[2], runs, FIRST_TRIP), 'รอบนี้ขบวนขยับ 3.0 กม.');
  assert.equal(movedText(runs[2], runs, { ...FIRST_TRIP, since: 200 }), '', 'วิ่งก่อนเลือกทริป');
  const short: Trip = { from: 'บ้านปากพลี', to: 'ปราจีนบุรี', since: 0 }; // 6.5 กม.
  assert.equal(movedText(runs[1], runs, short), 'รอบนี้ขบวนขยับ 3.5 กม. ผ่าน 1 สถานี', 'หยุดที่ปลายทาง');
  assert.equal(movedText(runs[0], runs, short), '', 'จอดอยู่แล้ว');
  assert.equal(lockText({ km: 71.1, name: 'โปสการ์ด' }, 25_200), 'วิ่งสะสมอีก 45.9 กม. ได้แบบโปสการ์ด');
});

test('บอกชื่อสายตามทริป รางร่วมถึงบ้านภาชีไม่นับเป็นสายเหนือถ้าไปต่อสายอื่น', () => {
  const line = (from: string, to: string) => linesOf(route(from, to));
  assert.equal(line('กรุงเทพ', 'เชียงใหม่'), 'สายเหนือ');
  assert.equal(line('กรุงเทพ', 'อยุธยา'), 'สายเหนือ');
  assert.equal(line('ขอนแก่น', 'กรุงเทพ'), 'สายอีสาน');
  assert.equal(line('กรุงเทพ', 'นครปฐม'), 'สายใต้');
  assert.equal(line('อยุธยา', 'พัทยา'), 'สายตะวันออก');
  assert.equal(line('นครสวรรค์', 'ขอนแก่น'), 'สายเหนือและสายอีสาน');
  for (const a of PLACES) for (const b of PLACES) assert.ok(a.name === b.name || line(a.name, b.name).split('และ').length <= 2, `${a.name} ${b.name}`);
  assert.equal(tripName(FIRST_TRIP), 'กรุงเทพ (หัวลำโพง) → เชียงใหม่');
  assert.equal(stationName('ชุมทางบางซื่อ'), 'สถานีรถไฟชุมทางบางซื่อ');
});

test('ข้อมูลเส้นทางที่เสียหายไม่ผ่าน', () => {
  const good = { from: 'ขอนแก่น', to: 'ตรัง', since: 1 };
  assert.ok(isTrip(good));
  for (const bad of [
    null,
    'ขอนแก่น',
    [],
    {},
    { ...good, from: 'ลอนดอน' },
    { ...good, to: undefined },
    { ...good, to: 'ชุมทางบ้านภาชี' }, // ผ่านได้แต่เลือกเป็นปลายทางไม่ได้
    { ...good, to: 'ขอนแก่น' },
    { from: 'ชุมทางหาดใหญ่', to: 'ปาดังเบซาร์', since: '1' },
    { ...good, since: null },
  ])
    assert.equal(isTrip(bad), false, JSON.stringify(bad));
  assert.equal(isTrip({ from: 'ชุมทางหาดใหญ่', to: 'ปาดังเบซาร์', since: 1 }), false, 'สงขลาไปสงขลา');
});

test('เลือกเส้นตอนนาฬิกาเดินเร็ว แล้วตั้งกลับ รอบใหม่ยังนับ', () => {
  const trip: Trip = { from: 'ปราจีนบุรี', to: 'บ้านปากพลี', since: 900 };
  assert.equal(tripMeters([run(600, 5)], notAhead(trip, 500)), 5000);
  assert.equal(tripMeters([run(600, 5)], notAhead({ ...trip, since: 1e300 }, 500)), 5000);
  for (const now of [900, 901]) assert.equal(notAhead(trip, now), trip);
});

test('ค้นหาด้วยชื่อเต็ม ชื่อย่อ หรือมีคำว่าจังหวัดนำหน้าก็เจอ', () => {
  const find = (query: string) => findPlaces(query).map((s) => s.name);
  for (const query of ['กรุงเทพมหานคร', 'กรุงเทพฯ', 'กทม.', 'กทม', 'จังหวัดกรุงเทพมหานคร']) assert.deepEqual(find(query), ['กรุงเทพ'], query);
  for (const query of ['จังหวัดขอนแก่น', 'จังหวัด ขอนแก่น', 'จ.ขอนแก่น', ' ขอนแก่น ']) assert.deepEqual(find(query), ['ขอนแก่น'], query);
  assert.deepEqual(find('โคราช'), ['นครราชสีมา']);
  assert.deepEqual(find('ภูเก็ต'), []);
  assert.equal(find('').length, PLACES.length);
});

test('ทุกจังหวัดที่มีรถไฟมีสถานีให้เลือก และไปถึงกันได้หมด', () => {
  const provinces = new Set(PLACES.map((s) => s.province));
  assert.equal(provinces.size, 43); // มีสถานี 46 จังหวัด หักสมุทรสาครกับสมุทรสงครามที่รางไม่ต่อกับสายอื่น และระยองที่มีแต่รถสินค้า
  for (const { name } of PLACES) assert.equal(route('เชียงใหม่', name).at(-1)!.name, name);
  assert.equal(provinceOf('ชุมทางบ้านภาชี'), undefined);
});
