// เปิดแอปได้แม้ไม่มีเน็ต และถ้ามีเน็ตต้องได้รุ่นใหม่ตั้งแต่การเปิดครั้งนั้น
// ไฟล์นี้ไม่ผูกกับรุ่นไหน ออกรุ่นใหม่ไม่ต้องแก้ตาม
//
// ถ้าไฟล์นี้พัง อัปตัวที่แก้แล้วทับชื่อเดิม ทุกเครื่องหายเองหลังปิดแล้วเปิดแอปอีกครั้งสองครั้ง เพราะ
// - เบราว์เซอร์ถามหา sw.js ใหม่เองทุกครั้งที่เปิดหน้า ถึงหน้าแอปจะไม่ขึ้นเลย และ updateViaCache: 'none' (offlineFiles.ts) กันได้สำเนาเก่า
// - ตอนติดตั้งไม่โหลดอะไร เน็ตอ่อนหรือที่เก็บเต็มก็ติดตั้งผ่าน
// - skipWaiting ให้ตัวใหม่แทนตัวที่พังทันที ไม่ต้องรอปิดแอป ทำได้เพราะไม่ผูกกับรุ่น หน้าที่เปิดค้างจึงไม่ได้ไฟล์ผิดรุ่น
// ที่ซ่อมช้าคือตัวที่ค้างไม่ตอบ WebKit รอมันราว 70 วินาทีกว่าจะข้ามไป แล้วต้องปิดแอปเปิดใหม่อีกครั้ง openPage จึงต้องมีกำหนดเวลาเสมอ
// ไม่ใช้ clients.claim เพราะการเปิดครั้งแรกสุดโหลดของจากเน็ตครบแล้ว ส่วนหน้าที่ตัวเก่าคุมอยู่ ตัวใหม่ได้คุมต่อเอง
// จะเลิกใช้ก็ห้ามลบไฟล์ เครื่องเดิมจะใช้ตัวเก่าต่อไปเรื่อย ๆ ให้แทนด้วยตัวที่ตอน activate สั่ง caches.delete('calico-run') แล้ว self.registration.unregister()
// ต้องลบที่เก็บด้วย ไม่งั้น choosePet (src/pets.ts) เห็นของค้างแล้วโหลดหน้าใหม่ตอนไม่มีเน็ต แอปจะหายทั้งหน้า

const HOME = self.registration.scope; // https://…/calico-run/
const STORE = 'calico-run'; // ที่เก็บใช้ร่วมกันทั้ง roneavailable.github.io แตะเฉพาะชื่อนี้
const WAIT = 3000; // ms รวมทั้งหน้าแอปและไฟล์ของมัน ระหว่างรอจอยังขาว เน็ตช้ากว่านี้ใช้ของในเครื่องไปก่อน

// รหัสในชื่อไฟล์คิดจากเนื้อไฟล์รวมไฟล์ที่มันเรียกต่อ ชื่อเดียวกันจึงเป็นเนื้อเดียวกันเสมอ รุ่นหนึ่งไม่มีทางได้ไฟล์ของอีกรุ่น
const HASHED = new RegExp(`${new URL(HOME).pathname}[^"'\`\\s]+?[.-][0-9a-f]{32}\\.\\w+`, 'g');
const filesIn = (text) => (text.match(HASHED) ?? []).map((path) => new URL(path, HOME).href);
/** หน้าน้องบนหน้าเปิดชื่อไม่มีรหัส แต่ชื่อตรงกับรูปในแอป */
const splashFaces = (files) => files.flatMap((url) => /\/pets\/([\w-]+)\.[0-9a-f]{32}\.png$/.exec(url)?.[1] ?? []).map((id) => `${HOME}pets/${id}.svg`);

// หน้า error หน้าที่ถูกส่งต่อ และคำตอบจากเว็บอื่น ห้ามเก็บ
const good = (answer) => answer.status === 200 && answer.type === 'basic' && !answer.redirected;
const read = (url) => caches.match(url, { cacheName: STORE, ignoreVary: true }).catch(() => undefined);
const soon = (work) => Promise.race([work, new Promise((_, fail) => setTimeout(fail, WAIT, new Error('เน็ตช้า')))]);

/**
 * เน็ตหลุดกลางไฟล์ก็ยังตอบ 200 ต้องอ่านจนจบถึงจะรู้ และถ้าเว็บไม่บอกความยาว WebKit นับไฟล์ขาดว่าจบปกติ จึงลองอ่าน js เป็นโค้ดด้วย
 * shortcut: ฟอนต์ รูป และ js ที่ขาดพอดีรอยต่อโมดูล (ราว 1 ใน 500) จับไม่ได้ วันนี้ GitHub บอกความยาวทุกไฟล์ ถ้าเลิกบอกค่อยตรวจเพิ่ม
 */
async function whole(url, answer) {
  const text = await answer.clone().text();
  if (url.endsWith('.js')) new Function(text);
  return answer;
}

async function file(url) {
  const saved = await read(url);
  const usable = saved && (await whole(url, saved).catch(() => undefined));
  if (usable) return usable;
  const load = async (cache) => {
    const answer = await fetch(url, { cache });
    return good(answer) ? whole(url, answer) : answer;
  };
  // ไฟล์ขาดอาจค้างอยู่ใน HTTP cache ด้วย รอบสองจึงข้ามไปเอาจากเว็บ
  const answer = await load('default').catch(() => load('reload'));
  // เนื้อครบแล้วแต่เก็บไม่ลงคือที่เก็บเต็ม ใช้จากเน็ตไปเหมือนเดิม
  if (good(answer)) await caches.open(STORE).then((store) => store.put(url, answer.clone())).catch(() => {});
  return answer;
}

/** no-cache เพราะ GitHub ให้เบราว์เซอร์จำหน้าเดิมไว้ 10 นาที */
async function latest() {
  const page = await fetch(HOME, { cache: 'no-cache', redirect: 'manual' });
  return { page, html: good(page) ? await page.clone().text() : '' };
}

let stored = false; // หน้าที่เพิ่งเปิดมาจากในเครื่อง

async function openPage() {
  stored = false;
  const saved = await read(HOME);
  if (!saved) return (await latest()).page;
  const newest = latest().then(async ({ page, html }) => {
    if (page.type === 'opaqueredirect') return page; // เว็บย้ายที่อยู่ ให้เบราว์เซอร์ตามไปเอง
    // หน้าใหม่มาแล้วแต่ไฟล์ยังไม่มา (GitHub อัปไม่ครบ หรือเน็ตอ่อน) เปิดไปก็ค้าง ใช้รุ่นเดิมที่ครบก่อน
    if (good(page) && (await Promise.all(filesIn(html).map(file))).every(good)) return page;
  });
  const page = await soon(newest).catch(() => undefined); // ไม่มีเน็ต หลุดกลางทาง หรือช้าเกินไป
  if (page) return page;
  stored = true;
  return saved;
}

/** เก็บรุ่นล่าสุดให้ครบ แล้วค่อยเก็บหน้าแอปเป็นชิ้นสุดท้าย หน้าแอปในเครื่องจึงมีไฟล์ครบเสมอ */
async function keepLatest(running) {
  const { page, html } = await latest();
  const files = new Set(filesIn(html));
  if (!files.size) return;
  // ทีละไฟล์ ไม่แย่งเน็ตกับแอป · ไฟล์ที่โหลดทีหลังกับรูปน้องทุกตัว ชื่ออยู่ในโค้ด จึงเพิ่มเข้าคิวระหว่างวน
  for (const url of files) {
    const answer = await file(url);
    if (!good(answer)) return;
    if (url.endsWith('.js')) filesIn(await answer.text()).forEach((more) => files.add(more));
  }
  const store = await caches.open(STORE);
  const kept = (await store.keys()).map(({ url }) => url);
  if ([...files].some((url) => !kept.includes(url))) return; // ที่เก็บเต็ม
  const faces = splashFaces([...files]);
  if (html !== (await (await read(HOME))?.text())) {
    for (const url of faces) {
      const answer = await fetch(url, { cache: 'no-cache' });
      if (good(answer)) await store.put(url, answer);
    }
    await store.put(HOME, page);
  }
  // หน้าที่เปิดอยู่เป็นรุ่นเก่า หรือเปิดไว้หลายหน้า อาจยังใช้ไฟล์เก่า ไว้ลบตอนเปิดครั้งหน้า
  // shortcut: เปิดหลายหน้าค้างตลอดจะไม่ได้ลบเลย (รุ่นละราว 2 MB) ถ้ามีคนเจอจริงค่อยถามรุ่นจากทุกหน้า
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (pages.length > 1 || running.some((url) => url.startsWith(HOME) && !files.has(url))) return;
  for (const url of kept) if (url !== HOME && !files.has(url) && !faces.includes(url)) await store.delete(url);
}

self.addEventListener('install', () => self.skipWaiting());

let turn = Promise.resolve(); // เก็บทีละงาน ซ้อนกันแล้วงานเก่าที่ช้ากว่าจะเขียนหน้าแอปทับ ทั้งที่ไฟล์ของมันถูกลบไปแล้ว

// แอปเปิดเสร็จแล้วบอกมาว่าใช้ไฟล์ไหนอยู่ เก็บตอนนี้จะได้ไม่แย่งเน็ตตอนเปิด
self.addEventListener('message', (event) => event.waitUntil((turn = turn.then(() => keepLatest(event.data)).catch(() => {}))));

// ไม่เรียก respondWith = ปล่อยผ่านเหมือนไม่มีไฟล์นี้ เช่นคำถามอากาศที่ไป Open-Meteo
self.addEventListener('fetch', (event) => {
  const { method, mode, url } = event.request;
  if (method !== 'GET' || !url.startsWith(HOME)) return;
  const path = new URL(url).pathname.slice(new URL(HOME).pathname.length);
  if (mode === 'navigate') {
    if (path === '' || path === 'index.html') event.respondWith(openPage());
  } else if (filesIn(url)[0] === url) event.respondWith(file(url));
  // หน้าแอปมาจากไหน รูปบนหน้าเปิดก็มาจากที่เดียวกัน
  else if (stored && /^pets\/[\w-]+\.svg$/.test(path)) event.respondWith(read(url).then((face) => face ?? fetch(url)));
});
