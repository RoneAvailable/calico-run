import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// back.ts ใช้ React กับ Platform ซึ่งเปิดใน node ไม่ได้ จึงใส่ตัวแทน effect ทำทันที ตัวเก็บกวาดเก็บไว้เรียกเองตอนออกจากหน้า
const FAKE: { [name: string]: string } = {
  'react-native': 'export const Platform = { OS: "web" }',
  react: 'export const useRef = (current) => ({ current }); export const useEffect = (run) => { globalThis.cleanups.push(run()); }',
};
registerHooks({
  resolve: (name, context, next) => (FAKE[name] ? { url: `data:text/javascript,${encodeURIComponent(FAKE[name])}`, shortCircuit: true } : next(name, context)),
});

const world = globalThis as any;
/** รอหลายรอบคิว ให้ทุกการถอยที่สั่งไว้และที่ตามมาจบก่อน ไม่จับเวลาเพราะเครื่องช้าแล้วลำดับเพี้ยน */
const rest = async () => {
  for (let i = 0; i < 6; i++) await new Promise((done) => setImmediate(done));
};
let loads = 0;

/** ประวัติของแท็บหนึ่ง go ถอยจริงทีหลังเหมือนเบราว์เซอร์ */
function openTab() {
  const entries: ({ step: number } | null)[] = [null];
  const tab = {
    at: 0,
    left: false, // ถอยพ้นหน้าแรก ออกจากแอปแล้ว
    step: () => entries[tab.at]?.step ?? 0,
    length: () => entries.length,
    go(by: number) {
      setImmediate(() => {
        if (tab.at + by < 0) tab.left = true;
        else if (tab.at + by < entries.length) {
          tab.at += by;
          world.window.dispatchEvent(new Event('popstate'));
        }
      });
    },
    async press(by = -1) {
      tab.go(by);
      await rest();
    },
    async tap() {
      world.window.dispatchEvent(new Event('click'));
      await rest();
    },
    /** โหลดหน้าใหม่ ประวัติยังอยู่ แต่โค้ดเริ่มจากศูนย์ */
    async load() {
      world.window = new EventTarget();
      world.history = {
        get state() {
          return entries[tab.at];
        },
        pushState(state: { step: number }) {
          entries.splice(++tab.at, Infinity, state);
        },
        go: tab.go,
      };
      const { useBack } = (await import(`./back.ts?${loads++}`)) as typeof import('./back.ts');
      /** ขึ้นจอ คืนวิธีเอาออกจากจอ */
      return (back?: (() => void) | null | false, steps?: number) => {
        world.cleanups = [];
        useBack(back, steps);
        const mine: ((() => void) | undefined)[] = world.cleanups;
        return () => mine.forEach((clean) => clean?.());
      };
    },
  };
  return tab;
}

test('กลับทีละหน้า ของที่ขึ้นทีหลังไปก่อน แล้วหน้าแรกออกจากแอป', async () => {
  const tab = openTab();
  const show = await tab.load();
  const went: string[] = [];
  const closeCard = show(() => (went.push('card'), closeCard()));
  await rest();
  const closeTray = show(() => (went.push('tray'), closeTray()));
  await rest();
  assert.equal(tab.step(), 2);
  await tab.press();
  assert.deepEqual(went, ['tray']);
  await tab.press();
  assert.deepEqual(went, ['tray', 'card']);
  assert.equal(tab.step(), 0);
  assert.equal(tab.left, false);
  await tab.press();
  assert.equal(tab.left, true);
  assert.deepEqual(went, ['tray', 'card']);
});

test('กดกลับบนจอคืนขั้นให้ ปุ่มไปข้างหน้าไม่พาไปไหน และเข้าออกบ่อยแค่ไหนประวัติก็ไม่งอก', async () => {
  const tab = openTab();
  const show = await tab.load();
  show(null); // หน้าแรก
  for (let i = 0; i < 30; i++) {
    const close = show(() => assert.fail('ไม่ได้กดปุ่มกลับของเครื่อง'));
    await rest();
    assert.equal(tab.step(), 1);
    close();
    await rest();
    assert.equal(tab.step(), 0);
  }
  assert.equal(tab.length(), 2);
  await tab.press(1);
  await rest();
  assert.equal(tab.step(), 0);
});

test('เปลี่ยนหน้าที่ลึกเท่ากัน ไม่ถอยและไม่เพิ่มขั้น', async () => {
  const tab = openTab();
  const show = await tab.load();
  const closeReport = show(() => assert.fail('หน้าเก่าออกจากจอไปแล้ว'));
  await rest();
  closeReport();
  let back = 0;
  show(() => back++);
  await rest();
  assert.deepEqual([tab.step(), tab.length()], [1, 2]);
  await tab.press();
  assert.equal(back, 1);
});

test('ระหว่างวิ่งกดกลับติดกันสามครั้งยังอยู่ในแอป แตะจอแล้วได้ขั้นคืนครบ', async () => {
  const tab = openTab();
  const show = await tab.load();
  let told = 0;
  const finish = show(() => told++, 3);
  await rest();
  for (let i = 0; i < 3; i++) await tab.press();
  assert.deepEqual([told, tab.step(), tab.left], [3, 0, false]);
  await tab.tap();
  assert.equal(tab.step(), 3);
  finish(); // จบรอบ ไปหน้าการ์ดซึ่งถอยได้ขั้นเดียว
  show(() => {});
  await rest();
  assert.equal(tab.step(), 1);
});

test('โหลดใหม่ที่ขั้นไหนก็ได้ จำนวนขั้นตรงกับหน้าที่เปิดขึ้นมา', async () => {
  const tab = openTab();
  const old = await tab.load();
  old(() => {}, 2);
  await rest();
  assert.equal(tab.step(), 2);
  const home = await tab.load();
  home(false);
  await rest();
  assert.equal(tab.step(), 0);
  const run = await tab.load(); // เปิดมาเจอรอบที่ค้างไว้
  let told = 0;
  run(() => told++, 3);
  await rest();
  assert.equal(tab.step(), 3);
  await (await tab.load())(() => told++, 3);
  await rest();
  await tab.press();
  assert.deepEqual([told, tab.step()], [1, 2]);
});

test('กดปุ่มกลับของเครื่องซ้อนตอนที่ปุ่มบนจอกำลังถอยให้ ถอยอีกหนึ่งหน้าพอดี', async () => {
  const tab = openTab();
  const show = await tab.load();
  let home = 0;
  const closeTab = show(() => (home++, closeTab()));
  await rest();
  const closeGuide = show(() => assert.fail('คู่มือออกจากจอไปแล้ว'));
  await rest();
  closeGuide();
  await null; // แอปสั่งถอยไปแล้ว เบราว์เซอร์ยังไม่ทันถอย
  await tab.press();
  await rest();
  assert.deepEqual([home, tab.step(), tab.left], [1, 0, false]);
});

test('ทุกหน้าที่มีปุ่มกลับบนจอ ต่อปุ่มกลับของเครื่องไว้ด้วย', () => {
  for (const name of readdirSync(import.meta.dirname).filter((n) => n.endsWith('Screen.tsx'))) {
    const code = readFileSync(`${import.meta.dirname}/${name}`, 'utf8');
    if (code.includes('onBack(): void')) assert.match(code, /\buseBack\(/, `${name} กดกลับบน Android แล้วหลุดจากแอป`);
  }
});
