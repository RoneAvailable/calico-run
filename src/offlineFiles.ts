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

/** ให้ public/sw.js เก็บแอปรุ่นล่าสุดลงเครื่อง ครั้งหน้าไม่มีเน็ตก็เปิดได้ เก็บไม่ได้ก็ใช้แอปได้ตามปกติ */
export async function keepApp() {
  if (__DEV__) return;
  try {
    const worker = navigator.serviceWorker as ServiceWorkerContainer | undefined; // โหมดส่วนตัวและเบราว์เซอร์ในบางแอปไม่มี
    if (!worker) return;
    await worker.register('sw.js', { updateViaCache: 'none' });
    const { active } = await worker.ready;
    active?.postMessage(Array.from(document.scripts, ({ src }) => src));
  } catch (error) {
    log('เก็บแอปไว้เปิดตอนไม่มีเน็ตไม่ได้', error);
  }
}

/** html2canvas ขยายทุกอย่างตาม scale ยกเว้นความฟุ้งของเงาตัวหนังสือ แสงนีออนในไฟล์จึงบางกว่าบนจอ คูณให้ในหน้าสำเนาก่อนวาด */
export function scaleGlow(copy: HTMLElement, scale: number) {
  // ตัวเลขที่นับในวิดีโอถูกถ่ายแยก เงาอยู่ที่ตัวมันเอง ไม่ใช่ที่ลูก
  for (const el of [copy, ...copy.querySelectorAll<HTMLElement>('[style*="text-shadow"]')]) {
    el.style.textShadow = el.style.textShadow.replace(/(px [-\d.]+px )([\d.]+)px/g, (_, offset, blur) => `${offset}${blur * scale}px`);
  }
}

/** บางครั้ง Safari บอกว่าฟอนต์พร้อมทั้งที่ยังไม่เริ่มโหลด จึงสั่งโหลดในหน้าสำเนาเองก่อนวัดตัวหนังสือ */
export const loadFontsIn = (page: Document) => Promise.all(Array.from(page.fonts, (face) => face.load()));
