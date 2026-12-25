import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

// pets.ts เรียก require ของ Metro เพื่อเอาภาพ ใน node ไม่มี จึงใส่ตัวแทน
(globalThis as any).require = () => 1;
const { EVERYONE, faceIn, mood, PETS, READY, petOfDay, pickPet, withoutFace } = await import('./pets.ts');
const { FACES } = await import('./stickers.ts');

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('ตัวหนังสืออ่านออกบนสีของน้องทุกตัว', () => {
  for (const { name, palette } of READY) {
    for (const back of [palette.main, palette.pad, palette.padSoft, palette.eye]) assert.ok(contrast('#2B2422', back) >= 4.5, `${name} ${back}`);
    assert.ok(contrast('#75665F', palette.padSoft) >= 4.5, `${name} ตัวหนังสือเทา`);
    assert.ok(contrast('#FFFFFF', palette.deep ?? palette.patch[1]) >= 4.5, `${name} ตัวหนังสือขาวบนการ์ดเส้นใส`);
  }
});

test('id ไม่ซ้ำ และน้องที่ยังไม่มีภาพเลือกไม่ได้', () => {
  assert.equal(new Set(PETS.map((p) => p.id)).size, PETS.length);
  assert.equal(PETS.find((p) => p.id === 'folin')?.face, undefined);
  assert.equal(pickPet('folin').id, 'rotduan');
  assert.equal(pickPet('ไม่รู้จัก').id, 'rotduan');
  assert.equal(pickPet(null).id, 'rotduan');
  assert.equal(pickPet('snow').id, 'snow');
});

test('น้องที่เลือกได้มีสติกเกอร์ครบทุกสีหน้า', () => {
  for (const { id } of READY) for (const face of FACES) assert.ok(existsSync(new URL(`../assets/pets/moods/${id}-${face}.png`, import.meta.url)), `${id}-${face}`);
});

test('หน้าน้องตามอีโมจิในข้อความ เรื่องที่พลาดมาก่อนเรื่องดี', () => {
  assert.equal(faceIn(`${mood.shock} สัญญาณ GPS หาย`), 'shocked');
  assert.equal(faceIn(`ส่งไม่สำเร็จ ${mood.cry} ลองอีกครั้งนะ`), 'sad');
  assert.equal(faceIn(`ส่งแล้ว ขอบคุณนะ ${mood.love}`), 'love');
  assert.equal(faceIn(`กู้กลับมาแล้ว 3 รอบ ${mood.love} · ${mood.cry} แบบของฉันกู้ได้ไม่ครบ`), 'sad');
  assert.equal(faceIn('GPS พร้อมแล้ว 🎉'), undefined);
  assert.equal(faceIn(''), undefined);
  assert.equal(withoutFace(`${mood.shock} สัญญาณ GPS หาย`), 'สัญญาณ GPS หาย');
  assert.equal(withoutFace(`รอบนี้ค้างไว้\n${mood.shock} เห็นแค่ตำแหน่งคร่าว ๆ`), 'รอบนี้ค้างไว้\nเห็นแค่ตำแหน่งคร่าว ๆ');
  assert.equal(withoutFace(`กู้แล้ว ${mood.love} · ${mood.cry} แบบของฉันกู้ได้ไม่ครบ`), 'กู้แล้ว · แบบของฉันกู้ได้ไม่ครบ');
});

test('ธีมทุกตัวสลับวันละตัวตามเวลาเครื่อง และวนครบ', () => {
  const day = (n: number, hour: number) => new Date(2026, 11, 24 + n, hour);
  assert.equal(petOfDay(day(0, 0)).id, petOfDay(day(0, 23)).id);
  assert.notEqual(petOfDay(day(0, 23)).id, petOfDay(day(1, 0)).id);
  assert.equal(new Set(READY.map((_, i) => petOfDay(day(i, 12)).id)).size, READY.length);
  assert.equal(pickPet(EVERYONE, day(0, 9)).id, petOfDay(day(0, 9)).id);
});
