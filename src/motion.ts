export type Motion = 'photo' | 'still' | 'pop' | 'rise' | 'fade' | 'count' | 'route' | 'trail' | 'land' | 'drop';

/** ติดป้ายให้ชิ้นส่วนของการ์ด ตัวทำวิดีโอ (cardVideo.ts) อ่านป้ายนี้ว่าจะขยับชิ้นไหนยังไง */
export const motion = (kind: Motion) => ({ dataSet: { motion: kind } }) as object;
