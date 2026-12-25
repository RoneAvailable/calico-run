/** province มีเฉพาะสถานีที่เลือกเป็นต้นทางหรือปลายทางได้ also คือชื่ออื่นที่คนใช้ค้น */
export type Station = { name: string; km: number; province?: string; also?: string };

// ทางรถไฟสายเหนือ ระยะจากกรุงเทพ · ไม่มีสามเสน ชื่อย่านกลางเมืองทำให้คนนึกว่าเป็นรถไฟฟ้า
// shortcut: รังสิตถึงอยุธยาห่าง 41 กม. ไม่มีป้ายหยุดเล็ก ๆ คั่น เพราะยังไม่มีหลักกิโลเมตรที่ตรวจแล้ว ได้เมื่อไรค่อยเติม
export const STATIONS: Station[] = [
  { name: 'กรุงเทพ', km: 0, province: 'กรุงเทพ', also: 'กรุงเทพมหานคร กรุงเทพฯ กทม. หัวลำโพง' },
  { name: 'ชุมทางบางซื่อ', km: 7.5 },
  { name: 'ดอนเมือง', km: 22.2 },
  { name: 'รังสิต', km: 29.8, province: 'ปทุมธานี' },
  { name: 'อยุธยา', km: 71.1, province: 'อยุธยา', also: 'พระนครศรีอยุธยา' },
  { name: 'ลพบุรี', km: 132.8, province: 'ลพบุรี' },
  { name: 'นครสวรรค์', km: 246, province: 'นครสวรรค์' },
  { name: 'พิษณุโลก', km: 389.3, province: 'พิษณุโลก' },
  { name: 'อุตรดิตถ์', km: 485.2, province: 'อุตรดิตถ์' },
  { name: 'เด่นชัย', km: 533.9, province: 'แพร่' },
  { name: 'นครลำปาง', km: 642.3, province: 'ลำปาง' },
  { name: 'ขุนตาน', km: 683.1 },
  { name: 'ลำพูน', km: 729.2, province: 'ลำพูน' },
  { name: 'เชียงใหม่', km: 751.4, province: 'เชียงใหม่' },
];

// ตรวจเมื่อ 24 ธ.ค. 2569 จากรายชื่อสถานีรถไฟทั้งสี่สายใน Wikipedia ภาษาไทยเทียบกับภาษาอังกฤษ
// แล้วสอบกับความยาวรวมแต่ละสายในรายงานโครงสร้างพื้นฐานทางราง 2568 ของกรมการขนส่งทางราง และตารางรถของ seat61.com
// สองแหล่งไม่ตรงกัน: นครสวรรค์ 246.0 กับ 245.8 · สุราษฎร์ธานี 635.0 กับ 635.1 · ปาดังเบซาร์ฝั่งไทย 972.9 กับ 978 ใช้ 972.9 เพราะความยาวรวมสายใต้ตรงกว่า
//
// แต่ละช่วงใช้หลักกิโลเมตรของตัวเอง (สายใต้นับจากธนบุรี) ระยะระหว่างสถานีจึงคิดจากสองจุดในช่วงเดียวกันเท่านั้น
// สายตะวันออกต่อที่กรุงเทพ เพราะรถโดยสารออกจากที่นั่น · ไม่ใส่ช่วงคลองสิบเก้า-แก่งคอย มีแต่รถสินค้า
export const LINES: { name: string; tracks: Station[][] }[] = [
  {
    name: 'สายเหนือ',
    tracks: [
      [
        ...STATIONS,
        { name: 'ชุมทางบ้านภาชี', km: 90 },
        { name: 'พิจิตร', km: 346.8, province: 'พิจิตร' },
        { name: 'ชุมทางบ้านดารา', km: 458.3 },
      ].sort((a, b) => a.km - b.km),
      [
        { name: 'ชุมทางบ้านดารา', km: 458.3 },
        { name: 'สวรรคโลก', km: 487.1, province: 'สุโขทัย' },
      ],
    ],
  },
  {
    name: 'สายอีสาน',
    tracks: [
      [
        { name: 'ชุมทางบ้านภาชี', km: 90 },
        { name: 'สระบุรี', km: 113.3, province: 'สระบุรี' },
        { name: 'ชุมทางแก่งคอย', km: 125.1 },
        { name: 'นครราชสีมา', km: 263.7, province: 'นครราชสีมา', also: 'โคราช' },
        { name: 'ชุมทางถนนจิระ', km: 266.3 },
        { name: 'บุรีรัมย์', km: 376, province: 'บุรีรัมย์' },
        { name: 'สุรินทร์', km: 419.8, province: 'สุรินทร์' },
        { name: 'ศรีสะเกษ', km: 515.1, province: 'ศรีสะเกษ' },
        { name: 'อุบลราชธานี', km: 575.1, province: 'อุบลราชธานี' },
      ],
      [
        { name: 'ชุมทางถนนจิระ', km: 266.3 },
        { name: 'ชุมทางบัวใหญ่', km: 345.5 },
        { name: 'ขอนแก่น', km: 449.8, province: 'ขอนแก่น' },
        { name: 'อุดรธานี', km: 568.8, province: 'อุดรธานี' },
        { name: 'หนองคาย', km: 621.1, province: 'หนองคาย' },
      ],
      [
        { name: 'ชุมทางแก่งคอย', km: 125.1 },
        { name: 'จัตุรัส', km: 310.2, province: 'ชัยภูมิ' },
        { name: 'ชุมทางบัวใหญ่', km: 375.9 },
      ],
    ],
  },
  {
    name: 'สายใต้',
    tracks: [
      [
        { name: 'ชุมทางบางซื่อ', km: 7.5 },
        { name: 'ชุมทางตลิ่งชัน', km: 22.1 },
      ],
      [
        { name: 'ชุมทางตลิ่งชัน', km: 6.1 },
        { name: 'นครปฐม', km: 48.1, province: 'นครปฐม' },
        { name: 'ชุมทางหนองปลาดุก', km: 64.2 },
        { name: 'ราชบุรี', km: 101.3, province: 'ราชบุรี' },
        { name: 'เพชรบุรี', km: 150.5, province: 'เพชรบุรี' },
        { name: 'ประจวบคีรีขันธ์', km: 302.3, province: 'ประจวบคีรีขันธ์' },
        { name: 'ชุมพร', km: 468.5, province: 'ชุมพร' },
        { name: 'สุราษฎร์ธานี', km: 635, province: 'สุราษฎร์ธานี' },
        { name: 'ชุมทางทุ่งสง', km: 757.1 },
        { name: 'ชุมทางเขาชุมทอง', km: 781 },
        { name: 'พัทลุง', km: 846, province: 'พัทลุง' },
        { name: 'ชุมทางหาดใหญ่', km: 928.6, province: 'สงขลา' },
        { name: 'ปัตตานี', km: 1009.2, province: 'ปัตตานี', also: 'โคกโพธิ์' },
        { name: 'ยะลา', km: 1038.7, province: 'ยะลา' },
        { name: 'สุไหงโก-ลก', km: 1143, province: 'นราธิวาส', also: 'สุไหงโกลก' },
      ],
      [
        { name: 'ชุมทางหนองปลาดุก', km: 64.2 },
        { name: 'กาญจนบุรี', km: 117, province: 'กาญจนบุรี' },
      ],
      [
        { name: 'ชุมทางหนองปลาดุก', km: 64.2 },
        { name: 'สุพรรณบุรี', km: 141.6, province: 'สุพรรณบุรี' },
      ],
      [
        { name: 'ชุมทางทุ่งสง', km: 757.1 },
        { name: 'ตรัง', km: 829.3, province: 'ตรัง' },
      ],
      [
        { name: 'ชุมทางเขาชุมทอง', km: 781 },
        { name: 'นครศรีธรรมราช', km: 816, province: 'นครศรีธรรมราช' },
      ],
      [
        { name: 'ชุมทางหาดใหญ่', km: 928.6 },
        { name: 'ปาดังเบซาร์', km: 972.9, province: 'สงขลา' },
      ],
    ],
  },
  {
    name: 'สายตะวันออก',
    tracks: [
      [
        { name: 'กรุงเทพ', km: 0 },
        { name: 'ชุมทางฉะเชิงเทรา', km: 61, province: 'ฉะเชิงเทรา', also: 'แปดริ้ว' },
        { name: 'บ้านปากพลี', km: 115.3, province: 'นครนายก' },
        { name: 'ปราจีนบุรี', km: 121.8, province: 'ปราจีนบุรี' },
        { name: 'สระแก้ว', km: 205.3, province: 'สระแก้ว' },
        { name: 'อรัญประเทศ', km: 254.5, province: 'สระแก้ว' },
      ],
      [
        { name: 'ชุมทางฉะเชิงเทรา', km: 61 },
        { name: 'ชลบุรี', km: 107.8, province: 'ชลบุรี' },
        { name: 'พัทยา', km: 155.1, province: 'ชลบุรี' },
        { name: 'บ้านพลูตาหลวง', km: 184, province: 'ชลบุรี', also: 'สัตหีบ' },
      ],
    ],
  },
];

const provinces = new Map(LINES.flatMap(({ tracks }) => tracks.flat()).flatMap(({ name, province }) => (province ? [[name, province]] : [])));

/** จังหวัดของสถานีที่เลือกได้ สถานีที่ไม่มีให้เลือกได้ undefined */
export const provinceOf = (station: string) => provinces.get(station);

/** ชื่อบนจอ: สถานีแรกของจังหวัดใช้ชื่อจังหวัด ที่เหลือใช้ชื่อตัวเอง เช่น พัทยา */
export function placeName(station: string) {
  const province = provinceOf(station);
  return province && [...provinces].find((p) => p[1] === province)![0] === station ? province : station;
}

// คนละที่กับสถานีรถไฟฟ้า จึงบอกให้ชัดทุกครั้งที่พูดถึงกรุงเทพในฐานะสถานี
const terminal = (station: string) => (station === STATIONS[0].name ? ' (หัวลำโพง)' : '');

export const stationName = (station: string) => `สถานีรถไฟ${station}${terminal(station)}`;

export const tripName = ({ from, to }: { from: string; to: string }) => [from, to].map((end) => placeName(end) + terminal(end)).join(' → ');

// กรุงเทพถึงบ้านภาชีเป็นรางที่ทุกสายใช้ร่วมกัน ผ่านแค่ช่วงนี้ยังบอกไม่ได้ว่าเป็นสายไหน
const SHARED = new Set(LINES[0].tracks[0].filter(({ km }) => km <= 90).map(({ name }) => name));

/** ชื่อสายที่สถานีเหล่านี้อยู่ เช่น สายเหนือและสายอีสาน */
export const linesOf = (stops: Station[]) =>
  LINES.filter(({ tracks }) => tracks.flat().some(({ name }) => !SHARED.has(name) && stops.some((stop) => stop.name === name)))
    .map(({ name }) => name)
    .join('และ') || LINES[0].name;

/** สถานีที่จังหวัดหรือชื่อตรงกับคำค้น */
export function findPlaces(query: string) {
  const word = query.replace(/\s/g, '').replace(/^(จังหวัด|จ\.)/, '');
  return LINES.flatMap(({ tracks }) => tracks.flat()).filter((s) => s.province && `${s.province} ${s.name} ${s.also ?? ''}`.includes(word));
}

const links = new Map<string, Map<string, number>>();
for (const track of LINES.flatMap(({ tracks }) => tracks))
  track.slice(1).forEach((b, i) => {
    const a = track[i];
    for (const [x, y] of [[a, b], [b, a]]) links.set(x.name, (links.get(x.name) ?? new Map()).set(y.name, b.km - a.km));
  });

/** สถานีตามรางจริงจากต้นทางถึงปลายทาง km นับจากต้นทาง · ช่วงแก่งคอย-บัวใหญ่ไปได้สองทาง จึงต้องหาทางที่สั้นที่สุด */
export function route(from: string, to: string): Station[] {
  // เส้นแรกของแอป แสดงเฉพาะสถานีเดิม คนที่วิ่งมาแล้วจะได้ไม่เห็นขบวนกระโดด
  if (from === STATIONS[0].name && to === STATIONS[STATIONS.length - 1].name) return STATIONS;
  const best = new Map([[from, { km: 0, via: '' }]]);
  const queue = [from];
  for (const at of queue)
    for (const [next, gap] of links.get(at)!) {
      const km = best.get(at)!.km + gap;
      if (km >= (best.get(next)?.km ?? Infinity)) continue;
      best.set(next, { km, via: at });
      queue.push(next);
    }
  const stops: Station[] = [];
  for (let name = to; name; name = best.get(name)!.via) stops.unshift({ name, km: Math.round(best.get(name)!.km * 10) / 10 });
  return stops;
}
