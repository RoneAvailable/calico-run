import AsyncStorage from '@react-native-async-storage/async-storage';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadBody, loadTreadmill, saveBody, saveTreadmill } from './store.ts';
import { changeFeedback, clearDraft, codeFor, finishRun, forgetCode, loadBest, loadDraft, loadFeedback, loadRuns, loadVoice, raiseBest, saveDraft, saveVoice, triedCode, type Draft } from './store.ts';
import type { Run } from './track.ts';

Object.assign(AsyncStorage, (AsyncStorage as any).default); // node หุ้มแพ็กเกจแบบเก่าไว้อีกชั้น Metro ไม่หุ้ม

const T = 1_766_530_800_000;

/** ที่เก็บปลอม มีความจุ และสั่งให้การเขียนครั้งไหนพังก็ได้ after ถูกเรียกหลังทุกคำสั่ง เหมือนแอปถูกปิดตรงนั้น */
function fakeDisk({ fails = () => false, after = () => {} }: { fails?(write: number): boolean; after?(): void } = {}) {
  const disk = new Map<string, string>();
  const used = () => [...disk].reduce((sum, [key, value]) => sum + key.length + value.length, 0);
  const it = { disk, room: Infinity, writes: 0, used };
  Object.assign(AsyncStorage, {
    getAllKeys: async () => [...disk.keys()],
    getItem: async (key: string) => disk.get(key) ?? null,
    removeItem: async (key: string) => (disk.delete(key), after()),
    setItem: async (key: string, value: string) => {
      const grows = value.length + key.length - (disk.has(key) ? disk.get(key)!.length + key.length : 0);
      if (fails(it.writes++) || (grows > 0 && used() + grows > it.room)) throw new Error('QuotaExceededError');
      disk.set(key, value);
      after();
    },
  });
  return it;
}

function session(count: number, indoor?: true): { draft: Draft; run: Run } {
  const points = Array.from({ length: count }, (_, i) => ({ lat: 13.73 + i / 7500, lng: 100.54 + i / 9100, t: T + i * 5000 })).map((p) => ({ ...p, lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) }));
  const [distance, activeMs] = [count * 15.123456789 + 4000.123456789, 1_320_123];
  const more = indoor && { indoor, steps: 5234 };
  return {
    draft: { startedAt: T, activeMs, track: { points, distance, since: T, seenAt: T + activeMs, lostMs: 61_234 }, ...more },
    run: { id: String(T), startedAt: T, distance, activeMs, lostMs: 61_234, points, ...more },
  };
}

test('ที่เต็มเป๊ะ จบรอบแล้วยังเก็บลงได้ ทั้งรอบยาว รอบสั้น และรอบบนลู่ที่ไม่มีจุด', async () => {
  for (const [count, indoor] of [[0, true], [1], [2], [5], [20], [400], [8000]] as [number, true?][]) {
    const { draft, run } = session(count, indoor);
    const it = fakeDisk();
    await saveDraft(draft);
    it.room = it.used();
    await finishRun(run);
    await clearDraft();
    assert.deepEqual(await loadRuns(), [run], `${count} จุด`);
    assert.equal(await loadDraft(), null);
  }
});

test('เขียนพังครั้งไหนก็ตาม หรือแอปถูกปิดจังหวะไหนก็ตาม รอบที่เพิ่งวิ่งยังอยู่ในเครื่องครบทุกจุด', async () => {
  const { draft, run } = session(300);
  for (let pattern = 0; pattern < 16; pattern++) {
    const states: Map<string, string>[] = [];
    const it = fakeDisk({ fails: (write) => write > 0 && ((pattern >> (write - 1)) & 1) === 1, after: () => states.push(new Map(it?.disk)) });
    await saveDraft(draft);
    const kept = await finishRun(run).then(() => true, () => false);
    states.push(new Map(it.disk));
    for (const state of states) {
      const { disk } = fakeDisk();
      for (const [key, value] of state) disk.set(key, value);
      const [saved, left] = [await loadRuns(), await loadDraft()];
      assert.ok(saved.length || left, `แบบที่ ${pattern}`);
      assert.deepEqual(saved[0]?.points ?? left?.track.points, run.points);
      assert.equal(saved[0]?.distance ?? left?.track.distance, run.distance);
      if (kept && state === states.at(-1)) assert.deepEqual(saved, [run]);
      if (!saved.length) assert.deepEqual(left, draft, 'เปิดใหม่ต้องวิ่งต่อหรือกดจบใหม่ได้เหมือนเดิม');
    }
  }
});

test('เก็บไม่ได้และไม่มีร่างในเครื่อง ต้องบอกว่าพัง', async () => {
  fakeDisk({ fails: () => true });
  await assert.rejects(finishRun(session(3).run));
});

test('ร่างของรุ่นก่อนยังเปิดได้ ร่างเสียได้ null', async () => {
  const { disk } = fakeDisk();
  const { draft } = session(4);
  disk.set('calico:draft', JSON.stringify(draft));
  assert.deepEqual(await loadDraft(), draft);
  for (const text of ['', 'null', '7', '{"track":null}', JSON.stringify({ ...draft, track: { ...draft.track, points: '1,2;x' } }), JSON.stringify({ ...draft, track: { ...draft.track, points: 5 } })]) {
    disk.set('calico:draft', text);
    assert.equal(await loadDraft(), null, text);
  }
});

test('ระยะที่ใช้ปลดล็อกมีแต่เพิ่ม ค่าเสียนับเป็น 0', async () => {
  const { disk } = fakeDisk();
  assert.equal(await loadBest(), 0);
  await raiseBest(25_230.5);
  await raiseBest(5000);
  assert.equal(await loadBest(), 25_230.5);
  for (const text of ['x', '-5', '"9"', '1e999', '{}']) {
    disk.set('calico:best', text);
    assert.equal(await loadBest(), 0, text);
  }
});

test('จำว่าเปิดหรือปิดเสียงบอกกิโล ยังไม่เคยเลือกหรือค่าเสียได้ null', async () => {
  const { disk } = fakeDisk();
  assert.equal(await loadVoice(), null);
  for (const on of [false, true]) {
    await saveVoice(on);
    assert.equal(await loadVoice(), on);
  }
  for (const text of ['', 'x', 'null', '0', '"false"', '{}']) {
    disk.set('calico:voice', text);
    assert.equal(await loadVoice(), null, text);
  }
});

test('ความคิดเห็นที่ส่งก่อนมีรหัสยังอ่านได้ รายการที่เสียไม่พาทั้งชุดหาย', async () => {
  const { disk } = fakeDisk();
  const old = { t: T, text: 'ส่งทาง LINE' };
  const fresh = { t: T + 1, text: 'ใหม่', code: 'bcdfghjkmnpq', reply: '', unread: false };
  const broken = [null, 7, 'x', {}, { t: 'x', text: 'ก' }, { t: 1 }, { t: 1, text: 'ก', code: 5 }, { t: 1, text: 'ก', code: 'ข', reply: {} }];
  disk.set('calico:feedback', JSON.stringify([fresh, ...broken, old]));
  assert.deepEqual(await loadFeedback(), [fresh, old]);
  for (const text of ['', 'null', '{}', '[', '"x"']) {
    disk.set('calico:feedback', text);
    assert.deepEqual(await loadFeedback(), [], text);
  }
});

test('ข้อความที่เพิ่งส่งกับคำตอบที่มาพร้อมกันไม่ทับกัน เก็บไม่ลงครั้งหนึ่งครั้งถัดไปยังเก็บได้ มากสุด 50', async () => {
  let full = false;
  fakeDisk({ fails: () => full });
  const letter = (n: number) => ({ t: T + n, text: `ข้อความ ${n}`, code: `c${n}` });
  await Promise.all([1, 2, 3].map((n) => changeFeedback((old) => [letter(n), ...old])).concat(changeFeedback((old) => old.map((f) => ({ ...f, reply: 'ตอบแล้ว' })))));
  assert.deepEqual(await loadFeedback(), [3, 2, 1].map((n) => ({ ...letter(n), reply: 'ตอบแล้ว' })));
  full = true;
  await assert.rejects(changeFeedback((old) => [letter(4), ...old]));
  full = false;
  for (let n = 5; n < 60; n++) await changeFeedback((old) => [letter(n), ...old]);
  const list = await loadFeedback();
  assert.equal(list.length, 50);
  assert.equal(list[0].text, 'ข้อความ 59');
});

test('ข้อความที่ยังส่งไม่ผ่านใช้รหัสเดิม แม้ปิดแอปหรือที่เก็บเต็ม ข้อความใหม่หรือส่งผ่านแล้วได้รหัสใหม่', async () => {
  const { disk } = fakeDisk();
  await forgetCode();
  assert.equal(await triedCode('ก'), undefined, 'ยังไม่เคยส่ง ไม่สร้างรหัสให้');
  const first = await codeFor('ก');
  assert.equal(await codeFor('ก'), first);
  assert.equal(await triedCode('ก'), first);
  assert.equal(await triedCode('ข'), undefined);
  const reopened = './store.ts?reopened';
  assert.equal(await (await import(reopened)).codeFor('ก'), first, 'ปิดแล้วเปิดแอปใหม่');
  const other = await codeFor('ก แก้แล้ว');
  assert.notEqual(other, first);
  await forgetCode();
  assert.equal(disk.has('calico:feedback-unsent'), false);
  assert.notEqual(await codeFor('ก แก้แล้ว'), other, 'ส่งผ่านแล้ว ส่งข้อความเดิมอีกคือใบใหม่');
  await forgetCode();
  for (const text of ['x', '5', '{"text":"ก"}']) {
    disk.set('calico:feedback-unsent', text);
    assert.match(await codeFor('ก'), /^[a-z]{12}$/, text);
    await forgetCode();
  }
  fakeDisk({ fails: () => true });
  assert.equal(await codeFor('ข'), await codeFor('ข'), 'ที่เก็บเต็ม');
  await forgetCode();
});

test('เก็บข้อมูลคิดแคลที่เดียว ลบแล้วค่าลู่ไม่เหลือส่วนสูง', async () => {
  const { disk } = fakeDisk();
  const body = { kg: 68.9, cm: 171, age: 47 };
  await saveBody(body);
  assert.deepEqual(await loadBody(), body);
  const t = await loadTreadmill();
  assert.equal(t.cm, 171);
  await saveTreadmill({ ...t, indoor: true, step: 0.95 });
  await saveBody(null);
  assert.equal(await loadBody(), null);
  assert.equal((await loadTreadmill()).cm, undefined);
  assert.deepEqual([...disk.values()], ['{"indoor":true,"step":0.95}']);
  disk.set('calico:body', '{"kg":2}');
  assert.equal(await loadBody(), null);
});

test('เก็บก้าวเดินจากร่างเฉพาะรอบเดียวกันและจำนวนก้าวตรงกัน', async () => {
  fakeDisk();
  const { draft, run } = session(0, true);
  await saveDraft({ ...draft, walked: 321.7, steps: 5234.2 });
  for (const other of [{ ...run, startedAt: 2 }, { ...run, steps: 5555 }]) assert.equal((await finishRun(other)).walked, undefined);
  assert.equal((await finishRun(run)).walked, 322);
  assert.equal((await loadRuns())[0].walked, 322);
});
