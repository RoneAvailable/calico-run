/// <reference types="expo/types/metro-require" />
import { keepFile } from './offlineFiles';
import type { Face } from './stickers';

// ขอบขาวอยู่ในภาพแล้ว ไฟล์ชื่อ <น้อง>-<สีหน้า>.png เพิ่มน้องแล้วไม่ต้องแก้ที่นี่
const files = require.context('../assets/pets/moods', false, /\.png$/);
const loads = new Map<string, Promise<string>>();

/** โหลดเฉพาะตัวที่เรียก คืนเป็น data: เสมอ การ์ดจึงส่งออกได้ตอนไม่มีเน็ต */
export function petSticker(pet: string, face: Face) {
  const name = `./${pet}-${face}.png`;
  let load = loads.get(name);
  if (!load) {
    load = keepFile(files<{ uri: string }>(name).uri).then((uri) => {
      if (uri.startsWith('data:')) return uri;
      loads.delete(name); // แตะครั้งหน้าลองใหม่
      throw new Error('โหลดสติกเกอร์ไม่ได้');
    });
    loads.set(name, load);
  }
  return load;
}
