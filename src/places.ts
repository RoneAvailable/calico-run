import { metersBetween, type Point } from './track.ts';

type Row = [name: string, lat: number, lng: number, radius: number];
export type Place = { name: string; away: number }; // away: เมตรจากเส้นทางถึงขอบสถานที่

const MAX_AWAY = 3000;

/** ที่ที่คลุมเส้นทางมากสุดมาก่อน ถ้าเท่ากันเอาที่เล็กกว่า สวนจึงขึ้นก่อนเมืองที่สวนตั้งอยู่ */
export function rankPlaces(rows: Row[], points: Point[], limit = 8): Place[] {
  const every = Math.max(1, Math.floor(points.length / 40));
  const route = points.filter((_, i) => i % every === 0);
  const best = new Map<string, Place & { radius: number; inside: number }>();
  for (const [name, lat, lng, radius] of rows) {
    const gaps = route.map((p) => metersBetween(p, { lat, lng }) - radius);
    const away = Math.max(0, Math.min(...gaps));
    if (away > MAX_AWAY || away >= (best.get(name)?.away ?? Infinity)) continue;
    // ปัดเป็นส่วนสี่ เพราะรัศมีเป็นค่าประมาณ ต่างกันนิดเดียวไม่ถือว่าคลุมมากกว่า
    const inside = Math.round((gaps.filter((g) => g <= 0).length / route.length) * 4);
    best.set(name, { name, away, radius, inside });
  }
  return [...best.values()]
    .sort((a, b) => b.inside - a.inside || a.away - b.away || a.radius - b.radius)
    .slice(0, limit)
    .map(({ name, away }) => ({ name, away }));
}

/** รายชื่อทั้งประเทศอยู่ในแอป ตำแหน่งที่วิ่งจึงไม่ถูกส่งออกไปไหน */
export async function nearbyPlaces(points: Point[]) {
  const { default: rows } = await import('./places.json');
  return rankPlaces(rows as Row[], points);
}
