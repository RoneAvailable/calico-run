/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

(globalThis as any).require = () => 1; // pets.ts เรียก require ของ Metro
const { GUIDE, guideFor } = await import('./guide.ts');
const { pet } = await import('./pets.ts');

const SAFARI = { system: 'ios', chrome: false, home: false, version: '18.7' } as const;
const CHROME = { system: 'android', chrome: true, home: false, version: '10' } as const;
const DEVICES = [SAFARI, { ...SAFARI, chrome: true }, CHROME, { ...CHROME, home: true }];
// ชื่อปุ่มและเมนูของ iPhone กับ Chrome ไม่ได้มาจากแอป
const MENU = /^(การตั้งค่า|ไอคอนหน้าที่อยู่เว็บ|แอป Chrome) > /;
const IPHONE = ['เพิ่มไปยังหน้าจอโฮม', 'เพิ่ม', 'อนุญาต', 'ตำแหน่งที่ตั้งจริง', 'บันทึกภาพ', 'บันทึกไปยังแอปไฟล์'];

test('ปุ่มที่คู่มือพูดถึงยังมีอยู่ในแอป', () => {
  const app = readdirSync(import.meta.dirname)
    .filter((name) => (/\.tsx$/.test(name) || name === 'library.ts') && name !== 'GuideScreen.tsx')
    .map((name) => readFileSync(`${import.meta.dirname}/${name}`, 'utf8'))
    .join('\n');
  for (const { title, lines } of DEVICES.flatMap(guideFor))
    for (const line of lines) {
      const parts = line.split('"');
      assert.equal(parts.length % 2, 1, `${title}: เครื่องหมายคำพูดไม่ครบคู่`);
      for (const name of parts.filter((_, i) => i % 2)) {
        if (IPHONE.includes(name) || MENU.test(name)) continue;
        assert.ok(app.includes(name) || app.includes(name.replace(pet.name, '${pet.name}')), `${title}: ในแอปไม่มี "${name}" แล้ว`);
      }
    }
});

test('แต่ละเรื่องสั้น และสารบัญไม่ชี้ซ้ำที่', () => {
  assert.equal(new Set(GUIDE.map(({ id }) => id)).size, GUIDE.length);
  for (const { id, title, lines } of GUIDE) assert.ok(lines.length >= 1 && lines.length <= (id === 'best' ? 6 : 3), title);
});

test('ฟีเจอร์เด่นอยู่บนสุด และมีเรื่องติดดาวให้อ่านต่อครบทุกข้อ', () => {
  const [best, ...rest] = GUIDE;
  assert.equal(best.id, 'best');
  assert.equal(rest.filter(({ star }) => star).length, best.lines.length);
});

test('ฟีเจอร์เด่นอยู่บนสุด แต่ละข้อมีอีโมจิของตัวเอง ส่วนอื่นของคู่มือไม่มีอีโมจิ', () => {
  const [best, ...rest] = GUIDE;
  const marks = best.lines.map((line) => line.split(' ')[0]);
  for (const mark of marks) assert.match(mark, /^\p{Extended_Pictographic}\ufe0f?$/u);
  assert.equal(new Set(marks).size, best.lines.length);
  for (const { title, lines } of rest) for (const text of [title, ...lines]) assert.doesNotMatch(text, /\p{Extended_Pictographic}/u);
});

test('คู่มือไม่พูดถึงของที่เครื่องนั้นไม่มี', () => {
  const [safari, iosChrome, android, androidHome] = DEVICES.map((to) => guideFor(to).flatMap(({ lines }) => lines).join('\n'));
  assert.doesNotMatch(safari, /Chrome|Android|ดาวน์โหลด|Google Drive/);
  assert.doesNotMatch(iosChrome, /Safari|Android|ดาวน์โหลด|Google Drive/);
  for (const text of [android, androidHome]) assert.doesNotMatch(text, /Safari|iPhone|iOS|iCloud|แอปไฟล์|แอปรูปภาพ|บริการหาตำแหน่งที่ตั้ง/);
  assert.match(android, /ไอคอนหน้าที่อยู่เว็บ/);
  assert.doesNotMatch(androidHome, /ไอคอนหน้าที่อยู่เว็บ/);
  for (const text of [safari, iosChrome, android, androidHome]) assert.match(text, /พักจอ.*กดค้าง/);
  assert.deepEqual(GUIDE, guideFor(SAFARI)); // คอมกับเครื่องที่ไม่รู้จักได้ฉบับ Safari
});
