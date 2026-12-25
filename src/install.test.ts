import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// install.ts ใช้ React ซึ่งเปิดใน node ไม่ได้ จึงใส่ตัวแทน เครื่องก็สลับเองในเทสต์
const FAKE: { [name: string]: string } = {
  './device.ts': 'export const { device } = globalThis',
  react: 'export const useSyncExternalStore = (listen, read) => { globalThis.listen = listen; return read(); }',
  './log': 'export const log = (...said) => globalThis.logged.push(said)',
};
registerHooks({
  resolve: (name, context, next) => (FAKE[name] ? { url: `data:text/javascript,${encodeURIComponent(FAKE[name])}`, shortCircuit: true } : next(name, context)),
});

const world = globalThis as any;
world.window = new EventTarget();
world.logged = [];
world.device = { system: 'android' };
const { useInstall } = await import('./install.ts');

let asked = 0;
/** Chrome บอกว่าติดตั้งได้ */
function offer(prompt = async () => ({ outcome: 'dismissed' })) {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: () => (asked++, prompt()) });
  world.window.dispatchEvent(event);
  return event;
}

test('ไม่มีใครชวน (iPhone หรือติดตั้งแล้ว) ก็ไม่มีปุ่ม', () => assert.equal(useInstall(), null));

test('ชวนได้ครั้งเดียว ตอบว่าไม่แล้วปุ่มหาย จนกว่า Chrome จะชวนใหม่', () => {
  let drawn = 0;
  useInstall();
  const stop = world.listen(() => drawn++);
  assert.equal(offer().defaultPrevented, true); // แถบของ Chrome ไม่ขึ้นเอง
  assert.equal(drawn, 1);
  useInstall()!();
  assert.deepEqual([asked, drawn, useInstall()], [1, 2, null]);
  offer();
  assert.ok(useInstall());
  stop();
  offer();
  assert.equal(drawn, 3);
});

test('ติดตั้งแล้วปุ่มหาย แม้ติดตั้งจากเมนูของ Chrome เอง', () => {
  offer();
  world.window.dispatchEvent(new Event('appinstalled'));
  assert.equal(useInstall(), null);
});

test('หน้าต่างติดตั้งเปิดไม่ได้ จดไว้ ไม่ล้ม', async () => {
  offer(() => Promise.reject(new Error('ใช้ไปแล้ว')));
  useInstall()!();
  await new Promise((done) => setTimeout(done));
  assert.equal(world.logged.at(-1)[0], 'เปิดหน้าต่างติดตั้งไม่ได้');
  assert.equal(useInstall(), null);
});

test('Chrome บนคอมก็ชวน แต่ไม่มีปุ่ม เพราะคู่มือไม่มีขั้นตอนของคอม', async () => {
  world.device.system = 'other';
  world.window = new EventTarget();
  const computer = (await import(`./install.ts?${'computer'}`)) as typeof import('./install.ts');
  assert.equal(offer().defaultPrevented, false);
  assert.equal(computer.useInstall(), null);
});
