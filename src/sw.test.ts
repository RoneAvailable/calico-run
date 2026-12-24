/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const HOME = 'https://example.test/calico-run/';
const id = (letter: string) => letter.repeat(32);
const js = (letter: string) => `${HOME}_expo/static/js/web/index-${id(letter)}.js`;
const PET = `${HOME}assets/pets/snow.${id('9')}.png`;
const path = (url: string) => new URL(url).pathname;

/** เว็บหนึ่งรุ่น: หน้าแอปชี้ไปโค้ด โค้ดชี้ไปชิ้นที่โหลดทีหลังกับรูปน้อง */
const release = (letter: string): Record<string, string> => ({
  [HOME]: `<script src="${path(js(letter))}"></script>`,
  [js(letter)]: `load("${path(js(letter)).replace('index', 'late')}");face="${path(PET)}"`,
  [js(letter).replace('index', 'late')]: 'late',
  [PET]: 'png',
  [`${HOME}pets/snow.svg`]: 'svg',
});

/** รัน public/sw.js ตัวจริงกับเน็ตและที่เก็บจำลอง */
function phone() {
  const store = new Map<string, any>();
  const hear: Record<string, (event: any) => void> = {};
  const net = { site: {} as Record<string, string>, answer: undefined as undefined | ((url: string, cache?: string) => Promise<any> | undefined) };
  const reply = (body: string, status = 200, type = 'basic') => ({ status, type, redirected: false, text: async () => body, clone: () => reply(body, status, type) });
  const cut = (): any => ({ ...reply(''), text: () => Promise.reject(new TypeError('เน็ตหลุดกลางไฟล์')), clone: cut });
  const cache = {
    put: async (key: string, value: any) => void store.set(key, reply(await value.text())),
    keys: async () => [...store.keys()].map((url) => ({ url })),
    delete: async (key: string) => store.delete(key),
  };
  const pages = [{}];
  runInNewContext(readFileSync(`${import.meta.dirname}/../public/sw.js`, 'utf8'), {
    URL,
    setTimeout: (run: (error: Error) => void, _: number, error: Error) => setTimeout(run, 20, error),
    self: { registration: { scope: HOME }, clients: { matchAll: async () => pages }, addEventListener: (name: string, run: any) => (hear[name] = run) },
    caches: { open: async () => cache, match: async (url: string) => store.get(url)?.clone() },
    fetch: async (url: string, init?: RequestInit) => (await net.answer?.(url, init?.cache)) ?? (net.site[url] === undefined ? reply('ไม่พบ', 404) : reply(net.site[url])),
  });
  const ask = async (url: string, mode = 'no-cors', method = 'GET'): Promise<string | undefined> => {
    let work: Promise<any> | undefined;
    hear.fetch({ request: { url, mode, method }, respondWith: (answer: Promise<any>) => (work = answer) });
    return work && (await work).text();
  };
  return {
    net,
    reply,
    cut,
    pages,
    ask,
    open: () => ask(HOME, 'navigate'),
    keep: (letter: string) => new Promise((done) => hear.message({ data: [js(letter)], waitUntil: done })),
    kept: () => [...store.keys()].sort(),
    spoil: (url: string, body: string) => store.set(url, reply(body)),
  };
}

test('เก็บครบแล้วเปิดได้ตอนไม่มีเน็ต และไม่ยุ่งกับคำขอที่ไม่ใช่ของแอป', async () => {
  const p = phone();
  p.net.site = release('a');
  await p.keep('a');
  assert.deepEqual(p.kept(), Object.keys(release('a')).sort());
  p.net.answer = () => Promise.reject(new Error('ไม่มีเน็ต'));
  assert.equal(await p.open(), release('a')[HOME]);
  for (const url of Object.keys(release('a')).slice(1)) assert.equal(await p.ask(url), release('a')[url]);
  for (const [url, mode, method] of [
    ['https://api.open-meteo.com/v1/forecast'],
    ['https://example.test/other/'],
    [`${HOME}manifest.json`],
    [`${HOME}no-such-page`, 'navigate'],
    [HOME, 'navigate', 'POST'],
  ])
    assert.equal(await p.ask(url, mode, method), undefined, url);
});

test('มีเน็ตได้รุ่นใหม่ในการเปิดครั้งนั้น แล้วลบรุ่นเก่าเมื่อไม่มีหน้าไหนใช้', async () => {
  const p = phone();
  p.net.site = release('a');
  await p.keep('a');
  p.net.site = release('b');
  assert.equal(await p.open(), release('b')[HOME]);
  await p.keep('a'); // หน้าที่เปิดค้างยังเป็นรุ่นเก่า
  assert.ok(p.kept().includes(js('a')) && p.kept().includes(js('b')));
  p.pages.push({});
  await p.keep('b'); // มีอีกหน้าเปิดอยู่
  assert.ok(p.kept().includes(js('a')));
  p.pages.pop();
  await p.keep('b');
  assert.deepEqual(p.kept(), Object.keys(release('b')).sort());
});

test('เว็บอัปยังไม่ครบ ช้า หรือตอบ error ใช้รุ่นเดิมที่ครบ และไม่เก็บของเสีย', async () => {
  const p = phone();
  p.net.site = release('a');
  await p.keep('a');
  const before = p.kept();
  const { [js('b')]: _, ...half } = release('b');
  p.net.site = half;
  assert.equal(await p.open(), release('a')[HOME]);
  await p.keep('a');
  assert.deepEqual(p.kept(), before);
  for (const answer of [
    async () => p.reply('พัง', 500),
    async () => p.reply('เว็บอื่น', 200, 'opaque'),
    async () => ({ ...p.reply(release('b')[HOME]), redirected: true }),
    () => new Promise(() => {}), // ไม่ตอบเลย
  ]) {
    p.net.answer = answer;
    assert.equal(await p.open(), release('a')[HOME]);
  }
  p.net.answer = async () => p.reply('พัง', 500);
  await p.keep('a');
  assert.equal(await p.ask(js('c')), 'พัง');
  assert.deepEqual(p.kept(), before);
});

test('ไฟล์มาไม่ครบ ไม่ใช้และไม่เก็บ เปิดรุ่นเดิมที่ครบแทน', async () => {
  const p = phone();
  p.net.site = release('a');
  await p.keep('a');
  const before = p.kept();
  p.net.site = release('b');
  const half = release('b')[js('b')].slice(0, -20);
  for (const broken of [p.cut, () => p.reply(half)]) {
    p.net.answer = async (url) => (url === js('b') ? broken() : undefined);
    assert.equal(await p.open(), release('a')[HOME]);
    await p.keep('a');
    assert.deepEqual(p.kept(), before);
  }
  // ไฟล์ขาดค้างอยู่แค่ใน HTTP cache ของเบราว์เซอร์
  p.net.answer = async (url, cache) => (url === js('b') && cache !== 'reload' ? p.reply(half) : undefined);
  assert.equal(await p.open(), release('b')[HOME]);
  assert.equal(await p.ask(js('b')), release('b')[js('b')]);
});

test('js ในที่เก็บขาด หายเองเมื่อมีเน็ต', async () => {
  const p = phone();
  p.net.site = release('a');
  await p.keep('a');
  const late = js('a').replace('index', 'late');
  for (const url of [js('a'), late]) {
    p.spoil(url, 'load("');
    assert.equal(await p.ask(url), release('a')[url]);
  }
  p.net.answer = () => Promise.reject(new Error('ไม่มีเน็ต'));
  for (const url of [js('a'), late]) assert.equal(await p.ask(url), release('a')[url]);
});

test('งานเก็บรุ่นเก่าที่ค้างอยู่ ไม่เขียนทับรุ่นใหม่', async () => {
  const p = phone();
  p.net.site = release('b');
  let wake = () => {};
  const held = new Promise<void>((done) => (wake = done));
  let faces = 0;
  p.net.answer = async (url) => (url.endsWith('.svg') && !faces++ ? held.then(() => undefined) : undefined);
  const old = p.keep('b');
  while (!faces) await new Promise((done) => setTimeout(done));
  p.net.site = release('c');
  const latest = p.keep('c');
  await new Promise((done) => setTimeout(done, 10));
  wake();
  await Promise.all([old, latest]);
  assert.equal(await p.open(), release('c')[HOME]);
  assert.deepEqual(p.kept(), Object.keys(release('c')).sort());
  p.net.answer = () => Promise.reject(new Error('ไม่มีเน็ต'));
  assert.equal(await p.open(), release('c')[HOME]);
});
