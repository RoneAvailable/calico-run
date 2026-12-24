import { useSafeAreaFrame } from 'react-native-safe-area-context';

export const COLUMN = 560; // กว้างสุดของเนื้อหาหนึ่งคอลัมน์

/** ถามขนาดจอจากที่เดียว ทุกหน้าจะได้เปลี่ยนโครงที่จุดเดียวกัน */
export function useLayout() {
  // ไม่ใช้ useWindowDimensions เพราะบนเว็บมันหดตามคีย์บอร์ดของ iPhone จอตั้งจะกลายเป็นแนวนอนตอนพิมพ์
  const { width, height } = useSafeAreaFrame();
  return {
    width,
    height,
    wide: width >= 700, // iPad คอม และมือถือจอใหญ่แนวนอน
    short: height < 500, // มือถือแนวนอน
  };
}
