import { useSyncExternalStore } from 'react';
import { device } from './device.ts';
import { log } from './log';

type Offer = Event & { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> };

let offer: Offer | null = null;
const tellers = new Set<() => void>();
const change = (next: Offer | null) => {
  offer = next;
  tellers.forEach((tell) => tell());
};

// Chrome บน Android ส่งมาครั้งเดียวหลังหน้าโหลดเสร็จ ต้องรอรับตั้งแต่ก่อนวาดหน้าแรก (App.tsx) · iPhone ไม่มี
// บนคอมก็ส่ง แต่คู่มือไม่มีขั้นตอนของคอม จึงปล่อยให้ Chrome ชวนเอง
if (device.system === 'android') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // ไม่ให้ Chrome ขึ้นแถบชวนเอง ในแอปมีปุ่มให้แล้ว
    change(event as Offer);
  });
  window.addEventListener('appinstalled', () => {
    log('ติดตั้งแอปแล้ว');
    change(null);
  });
}

function install() {
  offer?.prompt().catch((error) => log('เปิดหน้าต่างติดตั้งไม่ได้', error));
  change(null); // ใช้ได้ครั้งเดียว ตอบว่าไม่ก็ไม่ชวนซ้ำ จนกว่า Chrome จะส่งมาใหม่
}

const listen = (tell: () => void) => {
  tellers.add(tell);
  return () => void tellers.delete(tell);
};

/** ติดตั้งแอปให้ในแตะเดียว หรือ null เมื่อติดตั้งแล้วหรือเครื่องนี้ต้องทำเอง */
export const useInstall = () => useSyncExternalStore(listen, () => offer) && install;
