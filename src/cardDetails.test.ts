/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { askTemp, cardDetails, cleanTemp, inline, localInput, squeeze, weatherUrl, type Show } from './cardDetails.ts';
import type { Run } from './track.ts';

const NONE: Show = { day: false, month: false, year: false, clock: false, temp: false };
const at = new Date(2026, 11, 24, 6, 10).getTime();
const date = (show: Partial<Show>, when: string | number = at) => cardDetails(when, { ...NONE, ...show }, '').date;
const clock = (when: string | number) => cardDetails(when, { ...NONE, clock: true }, '').clock;
const temp = (text: string) => cardDetails(at, { ...NONE, temp: true }, text).temp;

test('วัน เดือน ปี เปิดปิดได้ครบทุกแบบ และปีเป็น พ.ศ.', () => {
  assert.equal(date({ day: true, month: true, year: true }), '24 ธ.ค. 2569');
  assert.equal(date({ day: true, month: true }), '24 ธ.ค.');
  assert.equal(date({ month: true, year: true }), 'ธ.ค. 2569');
  assert.equal(date({ day: true, year: true }), 'วันที่ 24 ปี 2569');
  assert.equal(date({ day: true }), 'วันที่ 24');
  assert.equal(date({ month: true }), 'ธ.ค.');
  assert.equal(date({ year: true }), 'ปี 2569');
  assert.equal(date({}), '');
  assert.equal(date({ day: true, month: true, year: true }, '2027-01-01T00:00'), '1 ม.ค. 2570');
});

test('เวลาเป็นแบบ 24 ชั่วโมง เที่ยงคืนเป็น 00:00', () => {
  assert.equal(clock(at), '06:10 น.');
  assert.equal(clock('2026-12-24T00:00'), '00:00 น.');
  assert.equal(clock('2026-12-24T23:59'), '23:59 น.');
});

test('อุณหภูมิติดลบได้ ช่องว่างหรือมีแค่เครื่องหมายลบไม่ขึ้นบนการ์ด', () => {
  assert.equal(temp('29'), '29°C');
  assert.equal(temp('-5'), '-5°C');
  assert.equal(temp('-0'), '0°C');
  assert.equal(temp('05'), '5°C');
  assert.equal(temp(''), '');
  assert.equal(temp('-'), '');
  assert.deepEqual(cardDetails(at, NONE, '29'), { date: '', clock: '', temp: '' });
});

test('ช่องอุณหภูมิรับแค่เครื่องหมายลบกับเลขสองหลัก', () => {
  const typed = { '29': '29', '-5': '-5', '-': '-', '299': '29', '29.5': '29', '29°C': '29', '5-3': '5', '--5': '-', 'ร้อน': '', '๒๙': '29', '': '' };
  for (const [text, kept] of Object.entries(typed)) assert.equal(cleanTemp(text), kept, text);
});

test('ต่อบรรทัดแล้วไม่มีตัวคั่นลอย', () => {
  assert.equal(inline('24 ธ.ค.', '06:10 น.', '29°C'), '24 ธ.ค. · 06:10 น. · 29°C');
  assert.equal(inline('', '06:10 น.', ''), '06:10 น.');
  assert.equal(inline('', '', ''), '');
});

test('ค่าของช่องวันเวลาอ่านกลับมาได้นาทีเดิม', () => {
  assert.equal(localInput(at + 59_000), '2026-12-24T06:10');
  assert.equal(new Date(localInput(at)).getTime(), at);
});

test('ถามอากาศด้วยพิกัดคร่าว ๆ กับวันที่เท่านั้น', () => {
  const hour = Date.parse('2026-12-23T23:00Z');
  const ask = (now: string) => weatherUrl({ lat: 13.729812, lng: 100.541234 }, hour, Date.parse(now));
  const query = 'latitude=13.7&longitude=100.5&start_date=2026-12-23&end_date=2026-12-23&hourly=temperature_2m&timeformat=unixtime';
  assert.equal(ask('2026-12-24T00:00Z'), `https://api.open-meteo.com/v1/forecast?${query}`);
  assert.equal(ask('2027-06-01T00:00Z'), `https://archive-api.open-meteo.com/v1/archive?${query}`);
});

test('เลือกชั่วโมงที่ใกล้เวลาเริ่มที่สุด และไม่ยอมรับคำตอบที่ไม่มีค่า', async (t) => {
  const run = { startedAt: Date.parse('2026-12-23T23:40Z'), points: [{ lat: 13.73, lng: 100.54, t: 0 }] } as unknown as Run;
  const midnight = Date.parse('2026-12-24T00:00Z') / 1000;
  const answer = (body: string, status = 200) => t.mock.method(globalThis, 'fetch', async () => new Response(body, { status }));
  const ask = () => askTemp(run.points[0], run.startedAt, new AbortController().signal);
  answer(JSON.stringify({ hourly: { time: [midnight - 3600, midnight], temperature_2m: [22.5, -0.4] } }));
  assert.equal(await ask(), '0');
  answer(JSON.stringify({ hourly: { time: [midnight], temperature_2m: [null] } }));
  await assert.rejects(ask, /คำตอบไม่มีอุณหภูมิ/);
  answer('{"latitude":13.7');
  await assert.rejects(ask, /คำตอบไม่มีอุณหภูมิ/);
  answer('', 500);
  await assert.rejects(ask, /HTTP 500/);
});

test('การ์ดสรุปบอกชื่อเดือนหรือปีเสมอ ไม่มีวันเดียว เวลา หรืออุณหภูมิ', () => {
  const all: Show = { day: true, month: true, year: true, clock: true, temp: true };
  for (const show of [all, NONE]) assert.deepEqual(cardDetails(at, show, '29', 'ธันวาคม 2569'), { date: 'ธันวาคม 2569', clock: '', temp: '' });
});

test('ตัวเลขของรอบเดียวไม่ถูกย่อ ยอดรวมที่ยาวย่อลงให้กว้างไม่เกินมาราธอนหนึ่งรอบ', () => {
  for (const value of ['0.00', '42.19', '59:59', '4:05:06', '-:--']) assert.equal(squeeze(value), 1, value);
  for (const [value, most] of [['100.25', 5], ['1234.56', 5], ['10:00:00', 7], ['123:45:06', 7]] as const) assert.ok(Math.abs(squeeze(value) * value.length - most) < 1e-9, value);
});
