// ดึงสถานที่ในไทยจาก OpenStreetMap มาเก็บเป็น src/places.json
// รันใหม่เมื่ออยากอัปเดต: node scripts/places.mjs
// ถ้าเซิร์ฟเวอร์แน่นไม่เลิก ใส่ไฟล์ผลลัพธ์ที่ดึงไว้แล้วแทนได้: node scripts/places.mjs a.json b.json
import { readFile, writeFile } from 'node:fs/promises';

// ขอรวมก้อนเดียวแล้ว Overpass ตอบ 504 จึงขอทีละกลุ่ม
const GROUPS = [
  ['["leisure"~"^(park|stadium|sports_centre|track|nature_reserve|garden|golf_course)$"]'],
  ['["boundary"="national_park"]', '["natural"~"^(beach|peak)$"]', '["water"~"^(reservoir|lake)$"]'],
  ['["amenity"="university"]', '["tourism"~"^(attraction|viewpoint|zoo|theme_park)$"]', '["shop"="mall"]'],
  ['["place"~"^(city|town|suburb|quarter|neighbourhood)$"]'],
];
// จุดเดี่ยวไม่มีขอบเขต จึงให้รัศมีโดยประมาณ (เมตร)
const RADIUS = { city: 3000, town: 1500, suburb: 1000, quarter: 1000, neighbourhood: 400 };

async function ask(filters, tries = 5) {
  const wanted = filters.map((f) => `nwr${f}["name"](area.th);`).join('');
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'User-Agent': 'osm-places-builder/1.0' },
    body: new URLSearchParams({
      data: `[out:json][timeout:90];area["ISO3166-1"="TH"][admin_level=2]->.th;(${wanted});out tags bb qt;`,
    }),
  });
  // 429 502 504 คือเซิร์ฟเวอร์สาธารณะกำลังแน่น รอแล้วลองใหม่ได้
  if ([429, 502, 504].includes(response.status) && tries > 1) {
    await new Promise((done) => setTimeout(done, 40_000));
    return ask(filters, tries - 1);
  }
  if (!response.ok) throw new Error(`Overpass ตอบ ${response.status}`);
  const { elements, remark } = await response.json();
  if (remark) throw new Error(remark);
  return elements;
}
const saved = process.argv.slice(2);
const elements = [];
for (const file of saved) elements.push(...JSON.parse(await readFile(file, 'utf8')).elements);
if (!saved.length) for (const group of GROUPS) elements.push(...(await ask(group)));

const seen = new Set();
const rows = [];
for (const { tags, bounds: b, lat, lon } of elements) {
  const name = (tags['name:th'] ?? tags.name).trim();
  const y = b ? (b.minlat + b.maxlat) / 2 : lat;
  const x = b ? (b.minlon + b.maxlon) / 2 : lon;
  if (y === undefined || name.length > 40) continue;
  const k = Math.cos((y * Math.PI) / 180);
  const r = b
    ? (Math.hypot(b.maxlat - b.minlat, (b.maxlon - b.minlon) * k) * 111_195) / 2
    : (RADIUS[tags.place] ?? 100);
  // ชื่อเดียวกันในระยะราว 1 กม. คือที่เดียวกันที่ถูกวาดซ้ำ
  const key = `${name}|${y.toFixed(2)}|${x.toFixed(2)}`;
  if (seen.has(key)) continue;
  seen.add(key);
  rows.push([name, +y.toFixed(4), +x.toFixed(4), Math.round(r)]);
}
if (rows.length < 5000) throw new Error(`ได้แค่ ${rows.length} แห่ง ไม่เขียนทับของเดิม`);
rows.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
await writeFile(new URL('../src/places.json', import.meta.url), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
console.log(`${rows.length} แห่ง`);
