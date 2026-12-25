import type { Face } from './stickers';

// ตัวกลางของธีม: เพิ่มน้องหนึ่งตัวแก้ไฟล์นี้ไฟล์เดียว หน้าอื่นอ่านจาก pet กับ color เท่านั้น
// หน้าแมววาดด้วย scripts/draw-pet-faces.mjs ส่วนรถด่วนกับน้องหมาวาดมือใน assets/pets · สติกเกอร์เจ็ดสีหน้าอยู่ใน assets/pets/moods

type Palette = {
  main: string; // ปุ่มหลัก ต้องอ่านตัวหนังสือสีเข้มบนสีนี้ออก
  patch: [string, string]; // รอยเปรอะสองสี
  deep?: string; // patch สีที่สองที่เข้มพอให้อ่านตัวหนังสือขาวออก ไม่ใส่คือสีเดิมอ่านออกอยู่แล้ว
  pad: string;
  padSoft: string;
  eye: string;
};

type Mood = Record<'love' | 'rest' | 'shock' | 'cry' | 'laugh' | 'face', string>;

export type Pet = {
  id: string;
  name: string;
  kind: 'cat' | 'dog';
  trait: string;
  face?: { uri: string }; // ไม่มีภาพ = ยังไม่พร้อม เลือกไม่ได้
  paws: [string, string]; // อุ้งเท้าซ้ายขวาที่เกาะตั๋วและป้าย
  palette: Palette;
};

const INK = '#2B2422';

export const PETS: Pet[] = [
  {
    id: 'rotduan',
    name: 'รถด่วน',
    kind: 'cat',
    trait: 'สามสีลายเปรอะ วิ่งไว',
    face: require('../assets/pets/rotduan.png'),
    paws: ['#FFFFFF', '#E97F2E'],
    palette: { main: '#E97F2E', patch: ['#E97F2E', INK], pad: '#F4B8AE', padSoft: '#FDF0EC', eye: '#FFD75E' },
  },
  {
    id: 'peeppeep',
    name: 'ปี๊ปปี๊ป',
    kind: 'dog',
    trait: 'หูพับ ยิ้มเก่ง',
    face: require('../assets/pets/peeppeep.png'),
    paws: ['#FBEFD9', '#FBEFD9'],
    palette: { main: '#E8B26C', patch: ['#E8B26C', '#8E5A4B'], pad: '#F3D3A6', padSoft: '#FCF4E8', eye: '#F7B4AE' },
  },
  {
    id: 'snow',
    name: 'สโนว์',
    kind: 'cat',
    trait: 'ตาฟ้า หน้าเบื่อโลก',
    face: require('../assets/pets/snow.png'),
    paws: ['#FFFAF0', '#FFFAF0'],
    palette: { main: '#9CCBF0', patch: ['#F3CB9A', '#5E9BD6'], deep: '#4877A5', pad: '#CFE4F5', padSoft: '#F1F7FC', eye: '#FBE3C4' },
  },
  {
    id: 'blackbean',
    name: 'แบล็คบีน',
    kind: 'cat',
    trait: 'ใส่ทักซิโด้ ถุงเท้าขาว',
    face: require('../assets/pets/blackbean.png'),
    paws: ['#FFFFFF', '#FFFFFF'],
    palette: { main: '#D3CF4A', patch: ['#D3CF4A', '#3A322F'], pad: '#E9E6B2', padSoft: '#FAF9EA', eye: '#F6F2A6' },
  },
  {
    id: 'chokpok',
    name: 'ฉกปก',
    kind: 'cat',
    trait: 'หน้าผากมีแถบขาวแหลม',
    face: require('../assets/pets/chokpok.png'),
    paws: ['#FFFFFF', '#FFFFFF'],
    palette: { main: '#F0B04E', patch: ['#E2A05A', '#A8641C'], pad: '#F8DCAE', padSoft: '#FEF6E9', eye: '#FBE6A0' },
  },
  {
    id: 'soju',
    name: 'โซจู',
    kind: 'cat',
    trait: 'แก้มแดงสมชื่อ',
    face: require('../assets/pets/soju.png'),
    paws: ['#FFFFFF', '#D9823C'],
    palette: { main: '#7CC79A', patch: ['#D9823C', '#2F7D57'], pad: '#C6E6D2', padSoft: '#EFF9F3', eye: '#F8DFA0' },
  },
  {
    id: 'sumo',
    name: 'ซูโม่',
    kind: 'cat',
    trait: 'หมวกส้มเต็มหัว หน้านักสู้',
    face: require('../assets/pets/sumo.png'),
    paws: ['#FFFFFF', '#FFFFFF'],
    palette: { main: '#F08A6C', patch: ['#E08A3E', '#B23A2E'], pad: '#F9CDBF', padSoft: '#FDF1ED', eye: '#FBDC8A' },
  },
  {
    id: 'salmon',
    name: 'แซลมอน',
    kind: 'cat',
    trait: 'ส้มลายเสือทั้งตัว',
    face: require('../assets/pets/salmon.png'),
    paws: ['#F2AC66', '#F2AC66'],
    palette: { main: '#FFA48C', patch: ['#F2AC66', '#CF7B33'], deep: '#A66229', pad: '#FFD3C6', padSoft: '#FFF3EF', eye: '#E4DE86' },
  },
  {
    id: 'fully',
    name: 'ฟูลี่',
    kind: 'cat',
    trait: 'พี่ฟู ส้มทอง หน้าดุใจดี',
    face: require('../assets/pets/fully.png'),
    paws: ['#FFFFFF', '#FFFFFF'],
    palette: { main: '#F2C14E', patch: ['#EBA559', '#B9702C'], deep: '#A56427', pad: '#F9E0A6', padSoft: '#FFF9EA', eye: '#EEF0B8' },
  },
  {
    id: 'kathi',
    name: 'กะทิ',
    kind: 'cat',
    trait: 'หนูทิ แต้มดำส้ม ปลอกคอม่วง',
    face: require('../assets/pets/kathi.png'),
    paws: ['#FFFFFF', '#FFFFFF'],
    palette: { main: '#B79BE0', patch: ['#E9A45A', INK], pad: '#DDCDF3', padSoft: '#F7F3FD', eye: '#FBDC8A' },
  },
  {
    id: 'chompoo',
    name: 'ชมพู',
    kind: 'cat',
    trait: 'ขาวหูส้ม แก้มชมพู',
    face: require('../assets/pets/chompoo.png'),
    paws: ['#FFFDF8', '#FFFDF8'],
    palette: { main: '#F7A1B8', patch: ['#F0B27A', '#F27F9F'], deep: '#AC5A71', pad: '#FBD0DC', padSoft: '#FEF2F5', eye: '#CDE5F4' },
  },
  {
    id: 'pongpaeng',
    name: 'ป๋องแป๋ง',
    kind: 'cat',
    trait: 'ลายเสือน้ำตาล ชอบนอน',
    face: require('../assets/pets/pongpaeng.png'),
    paws: ['#FFFFFF', '#FFFFFF'],
    palette: { main: '#CBB495', patch: ['#B39A7C', '#4F443A'], pad: '#E6D8C2', padSoft: '#FAF6EE', eye: '#F3E2A0' },
  },
  {
    id: 'coco',
    name: 'โกโก้',
    kind: 'dog',
    trait: 'พี่โก้ ขาวครีม หูตั้งปลายพับ',
    face: require('../assets/pets/coco.png'),
    paws: ['#FFF8EA', '#FFF8EA'],
    palette: { main: '#D0A377', patch: ['#D0A377', '#6B4630'], pad: '#EBD3BA', padSoft: '#FBF5EE', eye: '#F7B4AE' },
  },
  // ยังไม่มีรูปให้วาด
  { id: 'folin', name: 'โฟลิน', kind: 'cat', trait: '', paws: ['', ''], palette: { main: '', patch: ['', ''], pad: '', padSoft: '', eye: '' } },
];

export const NOT_READY_FACE: { uri: string } = require('../assets/pets/not-ready.png');
export const EVERYONE = 'everyone'; // ธีมรวม สลับน้องวันละตัว
const KEY = 'calico:pet';
export const READY = PETS.filter((p) => p.face);

/** วันละตัว นับตามวันของเครื่อง วนครบทุกตัวแล้วเริ่มใหม่ */
export const petOfDay = (now: Date) =>
  READY[Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000) % READY.length];

export const pickPet = (id: string | null, now = new Date()) =>
  id === EVERYONE ? petOfDay(now) : (READY.find((p) => p.id === id) ?? READY[0]);

// ต้องรู้ก่อนวาดเฟรมแรก จึงอ่าน localStorage ตรง ๆ แทน AsyncStorage
// shortcut: บนแอป iOS จริงได้รถด่วนเสมอ ต้องมีที่เก็บแบบอ่านทันทีก่อนถึงจะเลือกได้
function read() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** น้องที่เลือกเองในเครื่องนี้ ยังไม่เคยเลือกได้ null */
export const ownPet = read;

/** จำน้องจากไฟล์สำรอง มาวิ่งด้วยตอนเปิดแอปครั้งหน้า เพราะสีและภาพอ่านครั้งเดียวตอนเปิด */
export const keepPet = (id: string) => localStorage.setItem(KEY, id);

export const chosen = read() ?? READY[0].id;
export const pet = pickPet(chosen);

// หน้าเปิดใน public/index.html ขึ้นก่อนโค้ดนี้ จึงฝากหน้ากับสีของรอบนี้ไว้ให้รอบหน้า
try {
  localStorage.setItem('calico:splash', JSON.stringify({ id: pet.id, name: pet.name, body: pet.kind === 'dog' ? '🐕' : '🐈', patch: pet.palette.patch }));
} catch {
  // ไม่มีที่เก็บก็ใช้หน้าเปิดเดิม
}

/** สีและภาพถูกอ่านครั้งเดียวตอนเปิด เปลี่ยนน้องจึงต้องโหลดหน้าใหม่ */
export async function choosePet(id: string) {
  // ไม่มีเน็ตแล้วโหลดใหม่ หน้าแอปจะหายไปทั้งหน้า ยกเว้นเก็บไว้ในเครื่องแล้ว ซึ่งมีน้องครบทุกตัว (public/sw.js)
  if (!navigator.onLine && !(await globalThis.caches?.match('./').catch(() => undefined))) return false;
  keepPet(id);
  window.location.reload();
  return true;
}

export const sound = pet.kind === 'dog' ? 'โฮ่ง' : 'เมี้ยว';
export const mood: Mood =
  pet.kind === 'dog'
    ? { love: '🦴', rest: '💤', shock: '😱', cry: '🥺', laugh: '😆', face: '🐶' }
    : { love: '😻', rest: '😽', shock: '🙀', cry: '😿', laugh: '😹', face: '🐱' };

/** สีหน้าตามอีโมจิในข้อความ หน้าน้องกับข้อความจึงพูดเรื่องเดียวกันเสมอ */
export const faceIn = (text: string): Face | undefined =>
  text.includes(mood.shock) ? 'shocked' : text.includes(mood.cry) ? 'sad' : text.includes(mood.love) ? 'love' : undefined;

const FACES = [mood.shock, mood.cry, mood.love].join('|');
const MARKS = new RegExp(`^(${FACES}) ?| ?(${FACES})`, 'gmu'); // ต้นบรรทัดเอาช่องว่างข้างหลังออกด้วย บรรทัดจะได้ไม่เยื้อง

/** ข้อความที่ขึ้นข้างหน้าน้อง ภาพทำสีหน้าให้แล้ว ไม่ต้องมีอีโมจิซ้ำ */
export const withoutFace = (text: string) => text.replace(MARKS, '');
