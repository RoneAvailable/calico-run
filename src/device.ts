/** home คือเปิดจากไอคอนบนหน้าจอโฮม ไม่ใช่แท็บในเบราว์เซอร์ · version ของระบบ ไม่รู้ได้ '' */
export type Device = { system: 'ios' | 'android' | 'other'; chrome: boolean; home: boolean; version: string };

export function readDevice(agent: string, fingers: number, home: boolean): Device {
  // iPad บอกว่าตัวเองเป็น Mac แต่ Mac ไม่มีจอสัมผัส
  const ios = /iPhone|iPad|iPod/.test(agent) || (agent.includes('Macintosh') && fingers > 1);
  const android = /Android/.test(agent);
  return {
    system: ios ? 'ios' : android ? 'android' : 'other',
    chrome: /CriOS|Chrome\//.test(agent),
    home,
    version: (ios ? /OS (\d+(?:_\d+)*) like Mac/ : /Android (\d+(?:\.\d+)*)/).exec(agent)?.[1].replace(/_/g, '.') ?? '',
  };
}

/** คำที่ต่างกันตามเครื่อง ios คือ Safari และเครื่องที่ไม่ใช่มือถือ · ช่องที่ไม่บังคับ ไม่ใส่คือเหมือนตัวหลักของระบบนั้น */
export type PerDevice = { ios: string; iosChrome?: string; android: string; androidHome?: string };

export const forDevice = ({ ios, iosChrome = ios, android, androidHome = android }: PerDevice, { system, chrome, home } = device) =>
  system === 'android' ? (home ? androidHome : android) : system === 'ios' && chrome ? iosChrome : ios;

/** ที่เปิดสิทธิ์ตำแหน่ง */
export const LOCATION_SETTING: PerDevice = {
  ios: 'การตั้งค่า > ความเป็นส่วนตัวและความปลอดภัย > บริการหาตำแหน่งที่ตั้ง > เว็บไซต์ Safari',
  iosChrome: 'การตั้งค่า > ความเป็นส่วนตัวและความปลอดภัย > บริการหาตำแหน่งที่ตั้ง > Chrome',
  android: 'ไอคอนหน้าที่อยู่เว็บ > สิทธิ์ > ตำแหน่ง',
  androidHome: 'แอป Chrome > จุดสามจุด > การตั้งค่า > การตั้งค่าเว็บไซต์ > ตำแหน่ง', // เปิดจากไอคอนไม่มีที่อยู่เว็บให้แตะ
};

/** ลงบันทึกตอนเปิดแอป และบอกคนทำแอปตอนส่งความคิดเห็น */
export const describe = ({ system, chrome, home, version }: Device) =>
  `${home ? 'จากหน้าจอโฮม' : `ใน ${chrome ? 'Chrome' : 'เบราว์เซอร์'}`} · ${{ ios: 'iOS', android: 'Android', other: 'ไม่ใช่มือถือ' }[system]} ${version}`.trim();

const { navigator, matchMedia } = globalThis as Partial<typeof globalThis>;

export const device = readDevice(
  navigator?.userAgent ?? '',
  navigator?.maxTouchPoints ?? 0,
  matchMedia?.('(display-mode: standalone)').matches === true || (navigator as { standalone?: boolean } | undefined)?.standalone === true,
);
