import { log } from './log';

// เสียงบอกกิโลเล่นผ่าน Web Audio เท่านั้น แท็ก <audio> แย่งเสียงจากแอปเพลงทั้งบน Android และ iPhone
// ส่วน speechSynthesis ใน Safari ถึงรุ่น 26.0 ใช้ช่องเสียงของเบราว์เซอร์เอง มีคนเจอว่า Spotify หยุด

const WAKE_MS = 1500;
const REST_MS = 500; // หูฟังบลูทูธเล่นช้ากว่านาฬิกาของเครื่อง หยุดทันทีเสียงท้ายจะขาด

/** แอป iOS จริงไม่มี Web Audio จึงไม่มีทั้งเสียงและปุ่ม */
export const canChime = typeof AudioContext !== 'undefined';

let context: AudioContext | null = null;
let playing: AudioScheduledSourceNode[] = [];
let resting: ReturnType<typeof setTimeout> | undefined;
let turn = 0; // เสียงใหม่หรือการปิดเสียงเพิ่มเลขนี้ งานเก่าที่ยังรออยู่จึงรู้ว่าถูกแทนแล้ว
// จดปัญหาเดิมครั้งเดียวจนกว่าจะหาย ไม่งั้นรอบยาวที่ไม่มีเสียงจะดันบันทึกอื่นหาย
let stuck = false;

const wait = (ms: number) => new Promise<null>((done) => setTimeout(done, ms, null));

function openContext() {
  try {
    // ช่องเดียวกับวิดีโอ แบบ ambient ที่เพลงเล่นต่อได้ เงียบสนิทบน iPhone จริง (iOS 18.7) ต้องตั้งก่อนสร้าง AudioContext
    (navigator as { audioSession?: { type: string } }).audioSession!.type = 'playback';
  } catch {
    // เบราว์เซอร์อื่นไม่มี และไม่ต้องใช้
  }
  return new AudioContext();
}

function hush() {
  turn++;
  clearTimeout(resting);
  for (const node of playing) node.stop();
  playing = [];
}

/** คืนเวลาที่เสียงนี้จบ */
function tone(audio: AudioContext, pitch: number, start: number, length: number, loud: number) {
  const source = audio.createOscillator();
  const volume = audio.createGain();
  source.frequency.value = pitch;
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(loud, start + 0.02);
  volume.gain.exponentialRampToValueAtTime(0.001, start + length);
  source.connect(volume).connect(audio.destination);
  source.start(start);
  source.stop(start + length);
  playing.push(source);
  return start + length;
}

/** ติ๊งต่องแบบสถานีรถไฟ แล้วเสียงสั้นตามจำนวน แทนเสียงเก่าที่ยังไม่จบ จบแล้วพักไว้ ไม่ถือช่องเสียงของเครื่อง */
export async function chime(beeps = 0) {
  hush();
  const mine = turn;
  try {
    // สองบรรทัดนี้ต้องทำก่อน await แรก iPhone ให้เริ่มเสียงได้เฉพาะในจังหวะที่แตะ
    const audio = (context ??= openContext());
    const awake = audio.resume().catch(() => {});
    await Promise.race([awake, wait(WAKE_MS)]);
    if (mine !== turn) return;
    // ค้างได้หลังมีสายโทรเข้า ปล่อยไว้มันอาจตื่นเองทีหลังแล้วถือช่องเสียงค้าง จึงสั่งพัก
    if (audio.state !== 'running') {
      audio.suspend().catch(() => {});
      throw new Error(audio.state);
    }
    stuck = false;
    const at = audio.currentTime + 0.05;
    tone(audio, 659.26, at, 0.7, 0.3);
    let end = tone(audio, 523.25, at + 0.35, 0.7, 0.3);
    // ห่างกันพอให้นับทันตอนวิ่ง
    for (let i = 0; i < beeps; i++) end = tone(audio, 880, at + 1.3 + i * 0.4, 0.15, 0.2);
    resting = setTimeout(() => audio.suspend().catch(() => {}), (end - audio.currentTime) * 1000 + REST_MS);
  } catch (error) {
    if (!stuck) log('เสียงบอกกิโลไม่ออก', error);
    stuck = true;
  }
}

/** ใช้ตอนแตะปุ่มเท่านั้น ช่องเสียงที่ค้างอยู่ได้เปิดใหม่ในจังหวะนี้ */
export function chimeOnTap() {
  if (stuck) closeVoice();
  chime();
}

/** เงียบทันทีและคืนช่องเสียงให้เครื่อง */
export function closeVoice() {
  hush();
  context?.close().catch(() => {});
  context = null;
}
