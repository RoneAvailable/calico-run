import { letters } from './cardDetails.ts';
import { seasonAt } from './season.ts';

// ข้อมูลของสติกเกอร์ตกแต่งกับบอลลูนคำพูด แยกจากตัววาด (Decor.tsx) เพื่อให้ test และถาดเรียกใช้ได้ตรง
export const DECOR_GROUPS = ['คำพูด', 'เทศกาล', 'ของนักวิ่ง', 'ฟ้าวันนี้', 'รถไฟกับแมว'] as const;
export type DecorGroup = (typeof DECOR_GROUPS)[number];

export function decorGroups(now: number): readonly DecorGroup[] {
  return seasonAt(now) ? ['เทศกาล', ...DECOR_GROUPS.filter((g) => g !== 'เทศกาล')] : DECOR_GROUPS;
}

// มี 6 ทรง (07-12) รวม 11 ที่วาดใหม่พร้อมหยดเหงื่อและคำว่า "เหนื่อยยย" ตามคำตัดสิน
export const BUBBLES = ['cheer-fight', 'cheer-done', 'cheer-easy', 'cheer-food', 'cheer-tired', 'cheer-again'] as const;
export type BubbleId = (typeof BUBBLES)[number];

export const PHRASES = [
  'สู้ ๆ นะ!',
  'ทำได้แล้ว!',
  'ช้า ๆ ก็ถึง',
  'กินไรดี',
  'เหนื่อยยย',
  'พรุ่งนี้มาอีก',
  'เก่งมากเรา',
  'วันนี้ก็รอด',
  'ออกมาก็ชนะแล้ว',
  'ขาสั่นแล้วจ้า',
  'หิวแล้วอะ',
  'ไปต่อไม่รอแล้วนะ',
  'เมอร์รี่คริสต์มาส',
  'สวัสดีปีใหม่',
  'วิ่งข้ามปี',
  'ปีหน้าวิ่งด้วยกันอีกนะ',
] as const;

export const MAX_WORDS = 24;
export const DECOR_SIZE = 260;
export const BUBBLE_SIZE = 360;
export const INK = '#2B2422';

export type SafeBox = { x: number; y: number; width: number; height: number };

export type DecorItem = {
  id: DecorId;
  name: string;
  group: DecorGroup;
  search: string;
  words?: string; // ข้อความตั้งต้นบนบอลลูนสำหรับรูปย่อในถาด
};

// เรียงตามลำดับกลุ่มในถาด และให้ little-train อยู่หน้าสุดของกลุ่มรถไฟกับแมว
export const DECORS = [
  { id: 'cheer-fight', name: 'สู้ ๆ นะ!', group: 'คำพูด', search: 'fight cheer shout burst สู้ เชียร์ ตะโกน คำพูด', words: 'สู้ ๆ นะ!' },
  { id: 'cheer-done', name: 'ทำได้แล้ว!', group: 'คำพูด', search: 'done finish bubble speech ทำได้ เสร็จ คำพูด', words: 'ทำได้แล้ว!' },
  { id: 'cheer-easy', name: 'ช้า ๆ ก็ถึง', group: 'คำพูด', search: 'easy slow cloud chill ช้า เรื่อย สบาย เมฆ คำพูด', words: 'ช้า ๆ ก็ถึง' },
  { id: 'cheer-food', name: 'กินไรดี', group: 'คำพูด', search: 'food eat cat ears กิน หิว อาหาร หูแมว คำพูด', words: 'กินไรดี' },
  { id: 'cheer-tired', name: 'เหนื่อยยย', group: 'คำพูด', search: 'tired sweat drop เหนื่อย เหงื่อ คำพูด', words: 'เหนื่อยยย' },
  { id: 'cheer-again', name: 'พรุ่งนี้มาอีก', group: 'คำพูด', search: 'again tomorrow bubble พรุ่งนี้ อีกวัน คำพูด', words: 'พรุ่งนี้มาอีก' },

  { id: 'xmas-tree', name: 'ต้นคริสต์มาส', group: 'เทศกาล', search: 'christmas xmas tree star ต้นสน ดาว คริสต์มาส' },
  { id: 'gift-box', name: 'กล่องของขวัญ', group: 'เทศกาล', search: 'gift box present ribbon ของขวัญ โบ ปีใหม่' },
  { id: 'santa-hat-sticker', name: 'หมวกซานตา', group: 'เทศกาล', search: 'santa hat christmas หมวก ซานต้า คริสต์มาส' },
  { id: 'reindeer-antlers', name: 'เขากวาง', group: 'เทศกาล', search: 'reindeer antlers headband กวางเรนเดียร์ ที่คาดผม คริสต์มาส' },
  { id: 'snowman-cat', name: 'แมวหิมะ', group: 'เทศกาล', search: 'snowman cat winter แมว ตุ๊กตาหิมะ ฤดูหนาว' },
  { id: 'candy-cane', name: 'ไม้เท้าลูกกวาด', group: 'เทศกาล', search: 'candy cane christmas ลูกอม ขนม คริสต์มาส' },
  { id: 'fireworks', name: 'พลุ', group: 'เทศกาล', search: 'fireworks firework new year ดอกไม้ไฟ ปีใหม่' },
  { id: 'party-popper', name: 'ป๊อปเปอร์', group: 'เทศกาล', search: 'party popper confetti กระดาษสี ฉลอง ปีใหม่' },
  { id: 'party-hat-sticker', name: 'หมวกปาร์ตี้', group: 'เทศกาล', search: 'party hat birthday หมวก วันเกิด ปีใหม่' },
  { id: 'sparkler', name: 'ไฟเย็น', group: 'เทศกาล', search: 'sparkler sparkle new year ดอกไม้ไฟ ฉลอง ปีใหม่' },

  { id: 'running-shoe', name: 'รองเท้าคู่ใจ', group: 'ของนักวิ่ง', search: 'shoe sneaker run รองเท้า วิ่ง' },
  { id: 'water-bottle', name: 'น้ำเย็นชื่นใจ', group: 'ของนักวิ่ง', search: 'water bottle drink hydration น้ำ ขวดน้ำ ดื่ม' },
  { id: 'sport-watch', name: 'นาฬิกาคู่หู', group: 'ของนักวิ่ง', search: 'watch pace clock timer นาฬิกา เพซ เวลา' },
  { id: 'running-cap', name: 'หมวกกันแดด', group: 'ของนักวิ่ง', search: 'cap hat sun หมวก แดด' },
  { id: 'speed-wings', name: 'ติดปีก', group: 'ของนักวิ่ง', search: 'wings speed fast lightning ปีก เร็ว สายฟ้า' },
  { id: 'medal', name: 'เหรียญรางวัล', group: 'ของนักวิ่ง', search: 'medal award finish prize เหรียญ รางวัล เส้นชัย' },
  { id: 'iced-coffee', name: 'กาแฟเย็น', group: 'ของนักวิ่ง', search: 'coffee iced drink cafe reward กาแฟ เย็น ดื่ม รางวัล' },
  { id: 'finish-ribbon', name: 'ริบบิ้นเส้นชัย', group: 'ของนักวิ่ง', search: 'ribbon finish tape distance km ริบบิ้น เส้นชัย ระยะทาง' },

  { id: 'happy-sun', name: 'แดดดีจัง', group: 'ฟ้าวันนี้', search: 'sun sunny morning bright แดด พระอาทิตย์ เช้า' },
  { id: 'sleepy-moon', name: 'วิ่งกลางคืน', group: 'ฟ้าวันนี้', search: 'moon night star sleep ดวงจันทร์ กลางคืน ดาว' },
  { id: 'rain-cloud', name: 'ฝนก็มา', group: 'ฟ้าวันนี้', search: 'rain cloud wet weather ฝน เมฆ อากาศ' },
  { id: 'sunrise-hills', name: 'รับแสงเช้า', group: 'ฟ้าวันนี้', search: 'sunrise hill morning dawn แสงเช้า ภูเขา พระอาทิตย์ขึ้น' },
  { id: 'hot-day', name: 'ร้อนมากกก', group: 'ฟ้าวันนี้', search: 'hot thermometer heat temp ร้อน ปรอท อุณหภูมิ' },

  { id: 'little-train', name: 'รถด่วนมาแล้ว', group: 'รถไฟกับแมว', search: 'train express locomotive รถไฟ รถด่วน หัวรถจักร' },
  { id: 'station-whistle', name: 'หวีดรถไฟ', group: 'รถไฟกับแมว', search: 'whistle station train sound หวีด นกหวีด สถานี รถไฟ' },
  { id: 'railway-crossing', name: 'ทางรถไฟ', group: 'รถไฟกับแมว', search: 'crossing signal gate railway ทางรถไฟ ไม้กั้น สัญญาณ' },
  { id: 'paw-heart', name: 'รักนะอุ้งเท้า', group: 'รถไฟกับแมว', search: 'paw heart love cat อุ้งเท้า หัวใจ รัก แมว' },
  { id: 'pet-bell', name: 'กระดิ่งนำโชค', group: 'รถไฟกับแมว', search: 'bell collar charm cat กระดิ่ง ปลอกคอ แมว โชค' },
] as const;

export type DecorId = (typeof DECORS)[number]['id'];
export type DecorPick = { decor: DecorId; words?: string };
export const SAYINGS = PHRASES.map((words, i) => ({ decor: BUBBLES[i % BUBBLES.length], words }));
export const nextBubble = (id: BubbleId) => BUBBLES[(BUBBLES.indexOf(id) + 1) % BUBBLES.length];
export const DECOR_IDS: readonly DecorId[] = DECORS.map((d) => d.id);

const DECOR_MAP = new Map<string, DecorItem>(DECORS.map((d) => [d.id, d]));
const BUBBLE_SET = new Set<string>(BUBBLES);

// กรอบข้อความปลอดภัยในพิกัด viewBox 200×200 (หลบขอบเส้น 7px กับจุดไฮไลต์/หยดเหงื่อ)
export const SAFE_BOXES: Record<BubbleId | 'finish-ribbon', SafeBox> = {
  'cheer-fight': { x: 35, y: 64, width: 130, height: 64 },
  'cheer-done': { x: 29, y: 58, width: 142, height: 68 },
  'cheer-easy': { x: 34, y: 58, width: 132, height: 68 },
  'cheer-food': { x: 28, y: 56, width: 144, height: 68 },
  'cheer-tired': { x: 24, y: 74, width: 102, height: 56 },
  'cheer-again': { x: 24, y: 60, width: 152, height: 66 },
  // ริบบิ้นโค้งขึ้นบน กึ่งกลางสายตาจึงสูงกว่า y=100 ราว 6 หน่วย
  'finish-ribbon': { x: 35, y: 70, width: 130, height: 48 },
};

export const isDecor = (id: unknown): id is DecorId => typeof id === 'string' && DECOR_MAP.has(id);
export const isBubble = (id: unknown): id is BubbleId => typeof id === 'string' && BUBBLE_SET.has(id);
export const decorOf = (id: DecorId): DecorItem => DECOR_MAP.get(id)!;
export const decorSize = (id: DecorId) => (isBubble(id) ? BUBBLE_SIZE : DECOR_SIZE);

const COMBINING = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;

/** ตัดช่องว่างและจำกัดไม่เกิน 24 ตัวฐาน ไม่ตัดสระบนล่างหรือวรรณยุกต์แยกจากพยัญชนะ */
export function cleanWords(raw: string): string {
  const tidy = raw.trim().replace(/\s+/g, ' ');
  if (letters(tidy) <= MAX_WORDS) return tidy;
  let out = '';
  let count = 0;
  for (const ch of tidy) {
    if (COMBINING.test(ch)) {
      if (count > 0) out += ch;
      continue;
    }
    if (count >= MAX_WORDS) break;
    out += ch;
    count++;
  }
  return out.trimEnd();
}

export type DecorPalette = { main: string; patch1: string; patch2: string; pad: string; eye: string };

/** เมื่อ patch2 เป็นสีหมึกเดียวกัน ให้ใช้ pad แทนเพื่อไม่ให้สติกเกอร์กลายเป็นก้อนดำ */
export function decorPalette(palette: { main: string; patch: [string, string]; pad: string; eye: string }): DecorPalette {
  const patch2 = palette.patch[1].toUpperCase() === INK ? palette.pad : palette.patch[1];
  return { main: palette.main, patch1: palette.patch[0], patch2, pad: palette.pad, eye: palette.eye };
}

/**
 * ขนาดฟอนต์ในกรอบ 200×200 ให้พอดีไม่เกิน 2 บรรทัด
 * ข้อความเกิน 8 ตัวเริ่มที่ 22 ตามแบบ แล้วค่อยย่อลงถ้ากล่องแคบหรือยาวถึง 24 ตัว
 */
export function bubbleTextSize(text: string, box: SafeBox): number {
  const n = Math.max(1, letters(text));
  const byHeight = box.height / 2.72;
  if (n <= 8) {
    const one = (box.width * 0.94) / (n * 0.62);
    const two = Math.min(26, byHeight, (box.width * 0.94) / (Math.ceil(n / 2) * 0.66 + 0.5));
    return Math.max(11, Math.floor(Math.min(30, box.height * 0.48, Math.max(one, two))));
  }
  // 0.58 เผื่อการตัดคำภาษาไทยที่ทำให้บรรทัดหนึ่งยาวกว่าครึ่งหนึ่งของข้อความ
  const byWidth = (box.width * 0.94) / ((n * 0.58 + 0.8) * 0.62);
  return Math.max(11, Math.floor(Math.min(22, byWidth, byHeight)));
}

/** ขนาดตัวเลขระยะทางในริบบิ้น (หน่วย viewBox 200×200) คู่กับหน่วย กม. ที่ 0.44 เท่า */
export function ribbonTextSize(km: string): number {
  const box = SAFE_BOXES['finish-ribbon'];
  const units = Math.max(1, km.length) * 0.48 + 1.5; // Barlow Condensed แคบกว่าตัวไทย เผื่อพื้นที่ให้ "กม."
  return Math.max(14, Math.floor(Math.min(36, box.height * 0.78, (box.width * 0.92) / units)));
}
