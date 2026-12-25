import assert from 'node:assert/strict';
import { beforeEach, test, type TestContext } from 'node:test';
import { allRead, askReplies, formBody, MOST_A_DAY, newCode, newestLines, readReplies, REPLIES, sendForm, sentEnough, withReplies } from './feedback.ts';

const HEAD = '"รหัสข้อความ","คำตอบจากเรา"\r\n';
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdWUf_hpN7s-uGwsDmPkh7biRc7Af6eYoZxa8F-58MgmQpUpA/formResponse';

// ห้ามมีเทสต์ไหนยิงถึง Google จริง
beforeEach(() => {
  globalThis.fetch = async () => assert.fail('ออกเน็ตจริง');
});

/** เครือข่ายปลอม จดคำขอไว้ */
function fakeNet(answer: (signal: AbortSignal) => Promise<unknown>) {
  const asked: { url: unknown; options: RequestInit }[] = [];
  globalThis.fetch = ((url: unknown, options: RequestInit) => {
    asked.push({ url, options });
    return answer(options.signal!);
  }) as typeof fetch;
  return asked;
}

const silent = (signal: AbortSignal) => new Promise((_, fail) => signal.addEventListener('abort', () => fail(signal.reason)));

test('รหัสสั้น ไม่ซ้ำ มาจาก crypto และชีตไม่อ่านเป็นตัวเลขหรือวันที่', (t: TestContext) => {
  const codes = Array.from({ length: 5000 }, newCode);
  for (const code of codes) assert.match(code, /^[bcdfghjkmnpqrstv]{12}$/);
  assert.equal(new Set(codes).size, codes.length);
  const used = new Set(codes.join(''));
  assert.equal(used.size, 16, 'ใช้ครบทุกตัวอักษร');
  t.mock.method(Math, 'random', () => assert.fail('Math.random เดาได้'));
  const dice = t.mock.method(crypto, 'getRandomValues', (bytes: Uint8Array) => bytes.map((_, i) => i * 17));
  assert.equal(newCode(), 'bcdfghjkmnpq');
  assert.equal(dice.mock.callCount(), 1);
});

test('ช่องที่ส่งตรงกับแบบฟอร์ม และข้อความถึงครบทุกตัวอักษร', () => {
  const text = 'น้อง & แมว = ดี + 100%\nบรรทัดสอง "ฮิ" 🐾 entry.479492018=x';
  const from = '0.9.0-beta · ใน Chrome · Android 15';
  const body = formBody({ text, lines: 'ก\nข', from, code: 'bcdfghjkmnpq' });
  assert.deepEqual([...new URLSearchParams(body.toString())], [
    ['entry.759661231', text],
    ['entry.794059345', 'ก\nข'],
    ['entry.549397705', from],
    ['entry.479492018', 'bcdfghjkmnpq'],
  ]);
});

test('ไม่แนบบันทึก ไม่มีช่องบันทึกเลย', () => {
  assert.deepEqual([...formBody({ text: 'ก', lines: '', from: 'ข', code: 'ค' }).keys()], ['entry.759661231', 'entry.549397705', 'entry.479492018']);
});

test('บันทึกยาวไม่เกิน 20,000 ตัวอักษร เก็บบรรทัดล่าสุดเต็มบรรทัด', () => {
  assert.equal(newestLines([]), '');
  assert.equal(newestLines(['ก', 'ข']), 'ก\nข');
  const exact = ['a'.repeat(9999), 'b'.repeat(10_000)]; // รวมตัวขึ้นบรรทัดได้ 20,000 พอดี
  assert.equal(newestLines(exact), exact.join('\n'));
  assert.equal(newestLines(['a'.repeat(10_000), exact[1]]), exact[1], 'เกินหนึ่งตัว ทิ้งบรรทัดเก่าทั้งบรรทัด');
  for (const size of [1, 7, 66, 199, 260]) {
    const lines = Array.from({ length: 300 }, (_, i) => `${i} `.padEnd(size + (i % 5), 'ก'));
    const cut = newestLines(lines);
    const kept = cut.split('\n');
    assert.ok(cut.length <= 20_000, `${size}: ${cut.length}`);
    assert.deepEqual(kept, lines.slice(-kept.length));
    const next = lines.at(-kept.length - 1);
    if (next !== undefined) assert.ok(cut.length + 1 + next.length > 20_000, `${size}: ยังใส่ได้อีกบรรทัด`);
  }
});

test('อ่านตารางคำตอบ: เครื่องหมายคำพูด จุลภาค ขึ้นบรรทัด แถวว่าง', () => {
  const table = HEAD + 'aaa,ขอบคุณนะ\r\nbbb,\r\nccc,"แก้แล้ว, ลองใหม่\r\nบรรทัดสอง\nบรรทัดสาม ""ฮิ"""\r\n"ddd",""\r\n\r\neee,"""ก"""\r\nfff';
  assert.deepEqual([...readReplies(table)], [
    ['aaa', 'ขอบคุณนะ'],
    ['bbb', ''],
    ['ccc', 'แก้แล้ว, ลองใหม่\r\nบรรทัดสอง\nบรรทัดสาม "ฮิ"'],
    ['ddd', ''],
    ['eee', '"ก"'],
    ['fff', ''],
  ]);
  assert.equal(readReplies(HEAD).size, 0);
  assert.equal(readReplies(HEAD.trim()).size, 0, 'ยังไม่มีข้อความเลย');
  assert.equal(readReplies('\ufeffรหัสข้อความ,คำตอบจากเรา\naaa,ก').get('aaa'), 'ก', 'ขึ้นบรรทัดแบบ LF และมี BOM');
});

test('ข้อความอะไรก็ตามที่เขียนเป็น CSV แล้วอ่านกลับได้เหมือนเดิม', () => {
  const bits = ['"', '""', ',', '\n', '\r\n', 'ก', ' ', 'x', '🐾', "'", '<b>', ';', '\t', '='];
  let seed = 7;
  const roll = (n: number) => (seed = (seed * 48_271) % 2_147_483_647) % n;
  const replies = Array.from({ length: 400 }, (_, i) => [`c${i}`, `|${Array.from({ length: roll(12) }, () => bits[roll(bits.length)]).join('')}|`]);
  const cell = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
  assert.deepEqual([...readReplies(HEAD + replies.map((row) => row.map(cell).join(',')).join('\r\n'))], replies);
});

test('รหัสเดียวกันสองแถว ได้คำตอบแรกที่ไม่ว่าง ไม่ว่าตอบไว้แถวไหน', () => {
  assert.equal(readReplies(`${HEAD}aaa,\r\naaa,ตอบแล้ว`).get('aaa'), 'ตอบแล้ว');
  assert.equal(readReplies(`${HEAD}aaa,ตอบแล้ว\r\naaa,`).get('aaa'), 'ตอบแล้ว');
});

test('หน้าเว็บหรือไฟล์ว่าง ไม่ถูกอ่านเป็นกล่องว่าง', () => {
  for (const text of ['', '\r\n', '<!DOCTYPE html><html lang="th">,"x"</html>', 'aaa,ตอบแล้ว', '{"a":1}']) assert.throws(() => readReplies(text), text);
});

test('ส่งได้วันละสิบข้อความ ครบ 24 ชั่วโมงแล้วส่งได้อีก ใบที่ส่งทาง LINE ไม่นับ', () => {
  const now = Date.parse('2026-12-25T18:00'), hour = 3_600_000;
  const sent = (n: number, ago: number, more = {}) => Array.from({ length: n }, (_, i) => ({ t: now - ago, text: 'ก', code: `c${i}`, ...more }));
  assert.equal(sentEnough(sent(MOST_A_DAY - 1, hour), now), false);
  assert.equal(sentEnough(sent(MOST_A_DAY, hour), now), true);
  assert.equal(sentEnough(sent(MOST_A_DAY, 24 * hour), now), false);
  assert.equal(sentEnough([...sent(MOST_A_DAY - 1, hour), ...sent(5, hour, { shared: true }), { t: now, text: 'ก่อนมีแบบฟอร์ม' }], now), false);
});

test('สถานะของข้อความ: ตอบแล้ว ได้รับแล้ว ยังไม่เห็น ไม่มีรหัส', () => {
  const old = { t: 1, text: 'ก่อนมีแบบฟอร์ม' };
  const sent = [{ t: 4, text: 'ก', code: 'aaa' }, { t: 3, text: 'ข', code: 'bbb' }, { t: 2, text: 'ค', code: 'ccc' }, old];
  const next = withReplies(sent, readReplies(`${HEAD}aaa,ตอบแล้ว\r\nbbb,\r\n,แถวไม่มีรหัส\r\nzzz,ของคนอื่น`), 5);
  assert.deepEqual(next, [{ ...sent[0], reply: 'ตอบแล้ว', unread: true }, { ...sent[1], reply: '', unread: false }, sent[2], old]);
  assert.equal(next[2], sent[2]);
});

test('คำตอบเดิมไม่กลับมาเป็นของใหม่ คำตอบที่แก้หรือลบแล้วเปลี่ยนตาม แถวหายยังจำของเดิม', () => {
  const seen = allRead(withReplies([{ t: 1, text: 'ก', code: 'aaa' }], new Map([['aaa', 'หนึ่ง']])));
  assert.deepEqual(seen, [{ t: 1, text: 'ก', code: 'aaa', reply: 'หนึ่ง', unread: false }]);
  assert.equal(allRead(seen)[0], seen[0]);
  assert.deepEqual(withReplies(seen, new Map([['aaa', 'หนึ่ง']])), seen);
  assert.deepEqual(withReplies(seen, new Map()), seen);
  assert.deepEqual(withReplies(seen, new Map([['aaa', 'สอง']])), [{ ...seen[0], reply: 'สอง', unread: true }]);
  assert.deepEqual(withReplies(seen, new Map([['aaa', '']])), [{ ...seen[0], reply: '', unread: false }]);
});

test('ส่งไปเกินหนึ่งชั่วโมงแล้วยังไม่เห็นในกล่อง คืออาจไปไม่ถึง พอเห็นก็กลับมาเป็นปกติ', () => {
  const HOUR = 3_600_000;
  const none = new Map<string, string>();
  const sent = [{ t: 0, text: 'ก', code: 'aaa' }];
  assert.deepEqual(withReplies(sent, none, HOUR), sent, 'ตารางที่ได้อาจยังเก่า');
  const lost = withReplies(sent, none, HOUR + 1);
  assert.deepEqual(lost, [{ ...sent[0], lost: true }]);
  assert.equal(withReplies(lost, new Map([['aaa', '']]), HOUR + 2)[0].reply, '');
  const known = [{ t: 0, text: 'ได้รับแล้ว', code: 'bbb', reply: '' }, { t: 0, text: 'ไม่มีรหัส' }];
  assert.deepEqual(withReplies(known, none, HOUR * 99), known);
});

test('ส่งไปที่แบบฟอร์มครั้งเดียว อ่านคำตอบไม่ได้ก็นับว่าออกจากเครื่องแล้ว', async () => {
  const asked = fakeNet(async () => ({ ok: false, status: 0, type: 'opaque' }));
  const body = formBody({ text: 'ก', lines: '', from: 'ข', code: 'ค' });
  await sendForm(body);
  assert.equal(asked.length, 1);
  assert.equal(asked[0].url, FORM);
  assert.deepEqual([asked[0].options.method, asked[0].options.mode, asked[0].options.body], ['POST', 'no-cors', body]);
});

test('ไม่มีเน็ตบอกเหตุเดิม ไม่ตอบเลยก็เลิกรอเอง', async (t: TestContext) => {
  const body = formBody({ text: 'ก', lines: '', from: 'ข', code: 'ค' });
  fakeNet(async () => Promise.reject(new TypeError('Failed to fetch')));
  await assert.rejects(sendForm(body), { name: 'TypeError', message: 'Failed to fetch' });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  fakeNet(silent);
  for (const [work, limit] of [[() => sendForm(body), 20_000], [askReplies, 10_000]] as const) {
    let ended = false;
    const wait = assert.rejects(work(), /รอเกิน/).then(() => (ended = true));
    t.mock.timers.tick(limit - 1);
    await new Promise(setImmediate);
    assert.equal(ended, false, 'ยังไม่ถึงเวลา');
    t.mock.timers.tick(1);
    await wait;
  }
});

test('ถามหาคำตอบ: ได้ตาราง · เว็บบอกว่าพังหรือได้หน้าเว็บมาแทนถือว่าดึงไม่ได้', async () => {
  const answer = (ok: boolean, status: number, text: string) => async () => ({ ok, status, text: async () => text });
  const asked = fakeNet(answer(true, 200, `${HEAD}aaa,ตอบแล้ว`));
  assert.equal((await askReplies()).get('aaa'), 'ตอบแล้ว');
  assert.equal(asked[0].url, REPLIES);
  assert.match(REPLIES, /^https:\/\/docs\.google\.com\/spreadsheets\/d\/e\/[\w-]+\/pub\?gid=\d+&single=true&output=csv$/, 'แท็บเดียวที่เผยแพร่ ไม่ใช่ทั้งชีต');
  assert.equal(asked[0].options.cache, 'no-store');
  fakeNet(answer(false, 500, HEAD));
  await assert.rejects(askReplies(), /500/);
  fakeNet(answer(true, 200, '<!DOCTYPE html>'));
  await assert.rejects(askReplies());
});
