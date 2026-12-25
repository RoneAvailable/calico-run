export const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const HOUR = 3_600_000;

export type Show = Record<'day' | 'month' | 'year' | 'clock' | 'temp', boolean>;
export const SHOW: Show = { day: true, month: true, year: true, clock: false, temp: false };

/** ค่าไหนเสียใช้ของ or แทนเฉพาะค่านั้น */
export const readShow = (old: any, or: Show) =>
  Object.fromEntries(Object.entries(or).map(([name, on]) => [name, typeof old?.[name] === 'boolean' ? old[name] : on])) as Show;

const two = (n: number) => String(n).padStart(2, '0');

/** ข้อความบนการ์ด อันที่ปิดไว้หรือยังไม่มีค่าเป็น '' · period คือชื่อเดือนหรือปีของการ์ดสรุป ซึ่งไม่มีวันเดียวให้บอก */
export function cardDetails(when: string | number, show: Show, temp: string, period?: string) {
  if (period) return { date: period, clock: '', temp: '' };
  const d = new Date(when);
  // ไม่มีชื่อเดือนคั่น เลขลอย ๆ อ่านไม่ออกว่าเป็นวันหรือปี
  const [dayWord, yearWord] = show.month ? ['', ''] : ['วันที่ ', 'ปี '];
  return {
    date: [
      show.day && `${dayWord}${d.getDate()}`,
      show.month && MONTHS[d.getMonth()],
      show.year && `${yearWord}${d.getFullYear() + 543}`,
    ]
      .filter(Boolean)
      .join(' '),
    clock: show.clock ? `${two(d.getHours())}:${two(d.getMinutes())} น.` : '',
    temp: show.temp && /\d/.test(temp) ? `${Number(temp)}°C` : '',
  };
}

// สระบนล่างกับวรรณยุกต์ซ้อนอยู่บนพยัญชนะ ไม่กินความกว้าง
export const letters = (text: string) => text.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length;

/** ยอดทั้งเดือนหรือทั้งปี (1234.56 หรือ 123:45:06) ยาวกว่ารอบเดียว ย่อตัวเลขตามนี้แล้วกว้างเท่ามาราธอนหนึ่งรอบ */
export const squeeze = (value: string) => Math.min(1, (value.includes(':') ? 7 : 5) / value.length);

/** วรรณยุกต์ซ้อนสูงเกินบรรทัด ข้อความที่จำกัดบรรทัดจะตัดหัวมันทิ้ง จึงเผื่อขอบบนโดยไม่ขยับของรอบข้าง */
export const headroom = (size: number) => ({ paddingTop: size * 0.2, marginTop: size * -0.2 });

/** ต่อเป็นบรรทัดเดียว ข้ามอันที่ว่าง */
export const inline = (...parts: string[]) => parts.filter(Boolean).join(' · ');

/** ค่าของ <input type="datetime-local"> ตามเวลาเครื่อง */
export function localInput(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
}

/** คีย์บอร์ดไทยพิมพ์เลขไทยได้ด้วย จึงแปลงให้ */
export const arabic = (text: string) => text.replace(/[๐-๙]/g, (n) => String(n.charCodeAt(0) - 0x0e50));

/** เหลือแค่เครื่องหมายลบกับเลขสองหลัก */
export const cleanTemp = (text: string) =>
  arabic(text)
    .replace(/[^\d-]/g, '')
    .match(/^-?\d{0,2}/)![0];

/** ส่งแค่พิกัดทศนิยมหนึ่งตำแหน่ง (ราว 11 กม.) กับวันที่ คำตอบมีครบทั้งวัน จึงไม่ต้องบอกชั่วโมง */
export function weatherUrl({ lat, lng }: { lat: number; lng: number }, hour: number, now = Date.now()) {
  const day = new Date(hour).toISOString().slice(0, 10);
  // ตัวพยากรณ์ย้อนได้ราว 92 วัน เก่ากว่านั้นอยู่ที่ archive
  const host = now - hour < 90 * 24 * HOUR ? 'api.open-meteo.com/v1/forecast' : 'archive-api.open-meteo.com/v1/archive';
  return `https://${host}?latitude=${lat.toFixed(1)}&longitude=${lng.toFixed(1)}&start_date=${day}&end_date=${day}&hourly=temperature_2m&timeformat=unixtime`;
}

/** อุณหภูมิของชั่วโมงที่ใกล้เวลาที่ให้มาที่สุด */
export async function askTemp(place: { lat: number; lng: number }, at: number, signal: AbortSignal) {
  const hour = Math.round(at / HOUR) * HOUR;
  const response = await fetch(weatherUrl(place, hour), { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  // ไม่ส่งข้อผิดพลาดของ JSON ต่อ ข้อความในนั้นอาจมีพิกัดติดไปลง log
  const body = await response.json().catch(() => null);
  const degrees = body?.hourly?.temperature_2m?.[body.hourly.time?.indexOf(hour / 1000)];
  if (!Number.isFinite(degrees)) throw new Error('คำตอบไม่มีอุณหภูมิ');
  return String(Math.round(degrees));
}
