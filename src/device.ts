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

const { navigator, matchMedia } = globalThis as Partial<typeof globalThis>;

export const device = readDevice(
  navigator?.userAgent ?? '',
  navigator?.maxTouchPoints ?? 0,
  matchMedia?.('(display-mode: standalone)').matches === true || (navigator as { standalone?: boolean } | undefined)?.standalone === true,
);
