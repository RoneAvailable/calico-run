/// <reference types="node" />
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

(globalThis as any).require = () => 1; // pets.ts เรียก require ของ Metro
const { GUIDE } = await import('./guide.ts');
const { pet } = await import('./pets.ts');

// ชื่อปุ่มและเมนูของ iPhone ไม่ได้มาจากแอป
const IPHONE = ['เพิ่มไปยังหน้าจอโฮม', 'เพิ่ม', 'อนุญาต', 'ตำแหน่งที่ตั้งจริง', 'บันทึกภาพ', 'บันทึกไปยังแอปไฟล์'];

test('ปุ่มที่คู่มือพูดถึงยังมีอยู่ในแอป', () => {
  const app = readdirSync(import.meta.dirname)
    .filter((name) => (/\.tsx$/.test(name) || name === 'library.ts') && name !== 'GuideScreen.tsx')
    .map((name) => readFileSync(`${import.meta.dirname}/${name}`, 'utf8'))
    .join('\n');
  for (const { title, lines } of GUIDE)
    for (const line of lines) {
      const parts = line.split('"');
      assert.equal(parts.length % 2, 1, `${title}: เครื่องหมายคำพูดไม่ครบคู่`);
      for (const name of parts.filter((_, i) => i % 2)) {
        if (IPHONE.includes(name) || name.startsWith('การตั้งค่า > ')) continue;
        assert.ok(app.includes(name) || app.includes(name.replace(pet.name, '${pet.name}')), `${title}: ในแอปไม่มี "${name}" แล้ว`);
      }
    }
});

test('แต่ละเรื่องสั้น และสารบัญไม่ชี้ซ้ำที่', () => {
  assert.equal(new Set(GUIDE.map(({ id }) => id)).size, GUIDE.length);
  for (const { title, lines } of GUIDE) assert.ok(lines.length >= 1 && lines.length <= 3, title);
});
