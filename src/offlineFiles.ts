import { log } from './log';

/**
 * คืนเนื้อไฟล์เป็น data: ที่ใช้ได้แม้ไม่มีเน็ต เก็บไม่ได้ก็คืนที่อยู่เดิม
 * html2canvas วาดจากหน้าสำเนา ซึ่งโหลดฟอนต์กับหน้าน้องใหม่ทุกครั้ง วิ่งจบแล้วเน็ตหาย ตัวหนังสือจะเบียดกันและหน้าน้องหาย
 * ไม่ใช้ blob: เพราะ iOS อาจทิ้งตอนสลับแอป
 */
export async function keepFile(uri: string) {
  try {
    const answer = await fetch(uri);
    if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
    const blob = await answer.blob();
    return await new Promise<string>((done, fail) => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result as string);
      reader.onerror = () => fail(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    log('เก็บไฟล์ไว้ใช้ตอนไม่มีเน็ตไม่ได้', error);
    return uri;
  }
}

/** บางครั้ง Safari บอกว่าฟอนต์พร้อมทั้งที่ยังไม่เริ่มโหลด จึงสั่งโหลดในหน้าสำเนาเองก่อนวัดตัวหนังสือ */
export const loadFontsIn = (page: Document) => Promise.all(Array.from(page.fonts, (face) => face.load()));
