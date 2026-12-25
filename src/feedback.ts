import type { Feedback } from './store.ts';

const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdWUf_hpN7s-uGwsDmPkh7biRc7Af6eYoZxa8F-58MgmQpUpA/formResponse';
/** CSV ที่เจ้าของเผยแพร่ ใครก็เปิดได้ จึงมีแค่แท็บรหัสกับคำตอบ ห้ามชี้ไปแท็บที่มีข้อความคนส่ง · ใส่ '' แอปจะไม่ไปถาม และไม่พูดว่าจะมีคำตอบ */
export const REPLIES: string = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRQ2Vz3j1t5wROoEF-ReQdOGXPEAcvs1vn7dB8Q0Bgm14wI1a6yKIGMDu1C-aJibCMjjTeEfc5_H9BV/pub?gid=782264511&single=true&output=csv';

const SEND_LIMIT = 20_000; // บันทึกภาษาไทยเต็ม ๆ ใหญ่ราว 200 KB เน็ตช้าต้องใช้เวลา
const ASK_LIMIT = 10_000;
const LATE = 3_600_000; // ตารางที่ได้อาจเก่าราว 5 นาที เกินชั่วโมงแล้วยังไม่เห็นคือน่าจะไม่ถึง
const MOST_LOG = 20_000; // ช่องหนึ่งของชีตรับได้ 50,000 ตัวอักษร

// ไม่มีตัวเลขและสระ ชีตจึงไม่แปลงรหัสเป็นจำนวนหรือวันที่ และไม่บังเอิญเป็นคำ
const LETTERS = 'bcdfghjkmnpqrstv';

export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => LETTERS[n % LETTERS.length]).join('');

export const MOST_A_DAY = 10; // กันกดรัวหรือส่งซ้ำจากแอป คนที่ยิงใส่แบบฟอร์มตรง ๆ กันจากตรงนี้ไม่ได้
const DAY = 86_400_000;

/** ส่งครบของ 24 ชั่วโมงนี้แล้ว · ใบที่ส่งทาง LINE ไม่ได้เข้าแบบฟอร์ม จึงไม่นับ */
export const sentEnough = (sent: Feedback[], now = Date.now()) => sent.filter((f) => f.code && !f.shared && Math.abs(now - f.t) < DAY).length >= MOST_A_DAY;

/** บรรทัดล่าสุดเท่าที่ใส่ได้ ไม่ตัดกลางบรรทัด */
export function newestLines(lines: string[]) {
  let room = MOST_LOG + 1; // บรรทัดสุดท้ายไม่มีตัวขึ้นบรรทัดต่อท้าย
  return lines.slice(lines.findLastIndex((line) => (room -= line.length + 1) < 0) + 1).join('\n');
}

/** ช่องในแบบฟอร์มของ Google เลขมาจากหน้าแบบฟอร์ม */
export const formBody = ({ text, lines, from, code }: { text: string; lines: string; from: string; code: string }) =>
  new URLSearchParams({
    'entry.759661231': text,
    ...(lines && { 'entry.794059345': lines }),
    'entry.549397705': from,
    'entry.479492018': code,
  });

/** เกินเวลาแล้วเลิกรอ */
async function within<T>(limit: number, work: (signal: AbortSignal) => Promise<T>) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), limit);
  try {
    return await work(stop.signal);
  } catch (error) {
    throw stop.signal.aborted ? new Error(`รอเกิน ${limit} ms`) : error;
  } finally {
    clearTimeout(timer);
  }
}

/** Google ไม่ยอมให้เว็บอื่นอ่านคำตอบของแบบฟอร์ม จบโดยไม่พังจึงแปลว่าออกจากเครื่องแล้วเท่านั้น */
export const sendForm = (body: URLSearchParams) => within(SEND_LIMIT, (signal) => fetch(FORM, { method: 'POST', mode: 'no-cors', body, signal }));

/** CSV ตาม RFC 4180 ในเครื่องหมายคำพูดมีจุลภาค ขึ้นบรรทัด และ "" ได้ */
function readCsv(text: string) {
  const rows: string[][] = [[]];
  for (const [, quoted, plain, end] of text.matchAll(/(?:"([^"]*(?:""[^"]*)*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1)!.push(quoted?.replaceAll('""', '"') ?? plain);
    if (end === '') break;
    if (end !== ',') rows.push([]);
  }
  return rows;
}

/** รหัสกับคำตอบ ยังไม่ตอบได้ '' */
export function readReplies(text: string) {
  const [head, ...rows] = readCsv(text);
  // Google ตอบ 200 พร้อมหน้าเว็บได้ตอนมีปัญหา ห้ามอ่านเป็นกล่องว่าง
  if (head[0].trim() !== 'รหัสข้อความ') throw new Error('ไม่ใช่ตารางคำตอบ');
  const replies = new Map<string, string>();
  for (const [code = '', reply = ''] of rows) {
    // กดส่งซ้ำตอนเน็ตช้าได้สองแถวรหัสเดียวกัน คนทำแอปอาจตอบไว้แถวไหนก็ได้
    if (code.trim() && !replies.get(code.trim())) replies.set(code.trim(), reply.trim());
  }
  return replies;
}

/** ได้มาทั้งตาราง Google จึงไม่รู้ว่ารหัสไหนเป็นของเครื่องนี้ · Google จำของเดิมไว้ราว 5 นาทีแล้ว ไม่ให้เบราว์เซอร์จำซ้อนอีก */
export const askReplies = () =>
  within(ASK_LIMIT, async (signal) => {
    const response = await fetch(REPLIES, { signal, cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return readReplies(await response.text());
  });

/** แถวที่หายไปจากตารางยังจำของเดิมไว้ */
export const withReplies = (sent: Feedback[], replies: Map<string, string>, now = Date.now()) =>
  sent.map((f) => {
    const reply = replies.get(f.code ?? '');
    // ตอนส่งเครื่องไม่รู้ว่า Google รับไว้ไหม รู้ได้จากตรงนี้ที่เดียว
    if (f.code && reply === undefined && f.reply === undefined && now - f.t > LATE) return { ...f, lost: true };
    return reply === undefined || reply === f.reply ? f : { ...f, reply, unread: reply !== '' };
  });

export const allRead = (sent: Feedback[]) => sent.map((f) => (f.unread ? { ...f, unread: false } : f));
