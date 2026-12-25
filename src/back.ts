import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

// ปุ่มกลับของ Android และการปัดขอบจอถอยประวัติของเบราว์เซอร์ทีละขั้น แอปมีหน้าเดียว จึงต้องวางขั้นไว้ให้ถอย
// history.state.step คือขั้นที่เท่าไร หน้าแรกคือ 0 ถอยจากตรงนั้นออกจากแอปตามปกติ
type Stop = { back(): void; steps: number };
const stops: Stop[] = []; // ตัวท้ายคือของที่อยู่บนสุดของจอ
const WEB = Platform.OS === 'web';
const here = () => Number(history.state?.step) || 0;
let step = WEB ? here() : 0; // โหลดหน้าใหม่แล้วขั้นเดิมยังอยู่
let leaving = false; // แอปสั่งถอยเอง ยังไม่ถึง

/** ให้จำนวนขั้นตรงกับที่จอนี้ถอยได้ */
function settle() {
  if (leaving) return;
  const want = stops.reduce((sum, stop) => sum + stop.steps, 0);
  while (step < want) history.pushState({ step: ++step }, '');
  leaving = step > want;
  if (leaving) history.go(want - step);
}

if (WEB) {
  window.addEventListener('popstate', () => {
    const was = step;
    step = here();
    if (!leaving && step < was) return stops.at(-1)?.back();
    leaving = false;
    settle(); // ปุ่มไปข้างหน้าไม่มีหน้าให้ไป ก็ถอยกลับมา
  });
  // หน้าที่ไม่ยอมให้ออกเสียขั้นไปแล้ว วางคืนตอนแตะจอ เพราะ Chrome กับ Safari ข้ามขั้นที่วางโดยไม่มีคนแตะ
  window.addEventListener('click', settle, true); // Pressable หยุด click ไว้ไม่ให้ขึ้นมาถึงนี่ จึงดักตั้งแต่ขาลง
}

/**
 * ปุ่มกลับของเครื่องทำ back ตัวที่ขึ้นจอทีหลังได้ก่อน ไม่ใส่ back คือถอยจากตรงนี้ไม่ได้
 * steps มากกว่า 1 เมื่อถอยแล้วยังต้องเหลือขั้นไว้ให้หน้าถัดไป หรือให้กดกลับซ้ำได้โดยไม่หลุดจากแอป
 */
export function useBack(back?: (() => void) | null | false, steps = 1) {
  const latest = useRef(back);
  useEffect(() => {
    latest.current = back;
  });
  const on = !!back;
  useEffect(() => {
    if (!WEB) return;
    const stop: Stop = { back: () => latest.current && latest.current(), steps };
    if (on) stops.push(stop);
    queueMicrotask(settle); // รอหน้าเก่ากับหน้าใหม่สลับกันเสร็จก่อน
    return () => {
      if (on) stops.splice(stops.indexOf(stop), 1);
      queueMicrotask(settle);
    };
  }, [on, steps]);
}
