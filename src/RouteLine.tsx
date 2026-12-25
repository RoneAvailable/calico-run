import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { motion, type Motion } from './motion';
import { pet } from './pets';
import { Picture } from './Picture';
import type { Line } from './stickers';
import { color } from './theme';
import { hasRoute, routeShape, stepsAlong, type Run } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
type Step = { x: number; y: number; turn: number };

/** เงานุ่มใต้ตัวหนังสือขาว ให้อ่านออกบนรูปสว่าง */
export const halo = (u: number) => ({ textShadow: `0px 0px ${6 * u}px ${color.soot}CC, 0px ${3 * u}px ${18 * u}px ${color.soot}99` }) as object;

/** รอยเท้าหนึ่งรอยเป็น path นิ้วเท้าชี้ไปทาง turn */
export function pawPath({ x, y, turn }: Step, size: number) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const deg = ((turn * 180) / Math.PI).toFixed(0);
  const oval = ([ahead, right, long, wide]: number[]) => {
    const k = size / 100;
    const [dx, dy] = [long * k * cos, long * k * sin];
    const half = (way: 1 | -1) => `a${(long * k).toFixed(1)} ${(wide * k).toFixed(1)} ${deg} 1 0 ${(2 * way * dx).toFixed(1)} ${(2 * way * dy).toFixed(1)}`;
    return `M${(x + (ahead * cos - right * sin) * k - dx).toFixed(1)} ${(y + (ahead * sin + right * cos) * k - dy).toFixed(1)}${half(1)}${half(-1)}Z`;
  };
  return [[-10, 0, 24, 25], [-23, -16, 15, 15], [-23, 16, 15, 15], [16, -36, 17, 11], [36, -14, 19, 12], [36, 14, 19, 12], [16, 36, 17, 11]].map(oval).join('');
}

/** เดินซ้ายขวาสลับกัน วนทับทางเดิมกี่รอบก็เหลือรอยชุดเดียว */
export function pawSteps(lines: { x: number; y: number }[][], size: number, gap: number): Step[] {
  const kept: Step[] = [];
  for (const step of stepsAlong(lines, gap)) {
    if (kept.every(({ x, y }) => Math.hypot(x - step.x, y - step.y) > gap * 0.85)) kept.push(step);
  }
  return kept.map(({ x, y, turn }, i) => {
    const side = (i % 2 ? 0.26 : -0.26) * size;
    return { x: x - Math.sin(turn) * side, y: y + Math.cos(turn) * side, turn };
  });
}

/** เส้นทางของรอบนี้ ไม่มีเส้นทาง (ลู่วิ่ง หรือ GPS หาย) ได้วงกลมให้น้องอยู่ข้างใน */
export function trailOf(run: Run, width: number, height: number, pad: number) {
  const shape = hasRoute(run) && routeShape(run.points, width, height, pad);
  if (shape) return { ...shape, ring: 0 };
  const ring = Math.min(width, height) / 2 - pad;
  const line = Array.from({ length: 73 }, (_, i) => {
    const angle = (i / 36) * Math.PI - Math.PI / 2;
    return { x: width / 2 + ring * Math.cos(angle), y: height / 2 + ring * Math.sin(angle) };
  });
  const d = line.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  return { d, lines: [line], start: line[0], end: line[0], ring };
}

/** น้องกลางวง หูล้นขอบวงได้ */
export function InRing({ ring, width, height, u }: { ring: number; width: number; height: number; u: number }) {
  const size = ring * 1.95;
  return (
    ring > 0 && (
      <View {...motion('pop')} style={{ position: 'absolute', left: (width / 2 - size / 2) * u, top: (height / 2 - size * 0.53) * u }}>
        <Picture source={pet.face!} style={{ width: size * u, height: size * u }} />
      </View>
    )
  );
}

/** หมุดแยกจากเส้น เพราะกว้างกว่าเส้น ถ้าอยู่ด้วยกันวิดีโอจะเผยแค่บางส่วนจนกว่าเส้นจะลากเสร็จ */
function Mark({ at, r, u, moves = 'pop', children }: { at: { x: number; y: number }; r: number; u: number; moves?: Motion; children: ReactNode }) {
  return (
    <View {...motion(moves)} style={{ position: 'absolute', left: (at.x - r) * u, top: (at.y - r) * u }}>
      <Svg width={2 * r * u} height={2 * r * u} viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`}>
        {children}
      </Svg>
    </View>
  );
}

// แสงนีออนเป็นเส้นโปร่งซ้อนกันถี่ ๆ ค่อย ๆ เข้มเข้าหาเส้น ห่างกันกว่านี้จะเห็นเป็นวง ๆ
const lit = (wide: number) => 0.62 * (1 - wide / 130) ** 2;
const GLOW = Array.from({ length: 17 }, (_, i) => 124 - 6 * i).map((wide) => [wide, 1 - (1 - lit(wide)) / (1 - lit(wide + 6))]);

const PAD: Record<Line, number> = { white: 40, neon: 62, paws: 50, dashes: 40 };

/** เส้นทางในกรอบ width x height ตามแบบเส้นที่เลือก · bold คือความหนาเทียบกับปกติ */
export const RouteLine = memo(function RouteLine({ run, width, height, u, look, bold = 1 }: {
  run: Run;
  width: number;
  height: number;
  u: number;
  look: Line;
  bold?: number;
}) {
  const { d, lines, start, end, ring } = trailOf(run, width, height, PAD[look] * bold);
  const line = { d, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const paws = look === 'paws' ? pawSteps(lines, 52 * bold, 62 * bold).map((step) => pawPath(step, 52 * bold)).join('') : '';
  return (
    <View style={{ width: width * u, height: height * u }}>
      {/* น้องตัวดำจมหายไปกับพื้นมืด รองด้วยสีของน้องก่อน */}
      {ring > 0 && (
        <Mark at={{ x: width / 2, y: height / 2 }} r={ring} u={u}>
          <Circle r={ring} fill={color.ginger} fillOpacity={0.5} />
        </Mark>
      )}
      <View {...motion('trail')} style={StyleSheet.absoluteFill}>
        <Svg width={width * u} height={height * u} viewBox={`0 0 ${width} ${height}`}>
          {/* เส้นแรกต้องกว้างสุดเสมอ วิดีโอเผยภาพตามแนวของเส้นนี้ (cardVideo.ts) */}
          {look === 'white' && (
            <>
              <Path {...line} stroke={color.soot} strokeOpacity={0.5} strokeWidth={28 * bold} />
              <Path {...line} stroke={color.fur} strokeWidth={18 * bold} />
            </>
          )}
          {look === 'dashes' && (
            <>
              <Path {...line} stroke={color.soot} strokeOpacity={0.55} strokeWidth={26 * bold} strokeDasharray={`${30 * bold} ${38 * bold}`} />
              <Path {...line} stroke={color.fur} strokeWidth={16 * bold} strokeDasharray={`${30 * bold} ${38 * bold}`} />
            </>
          )}
          {look === 'neon' &&
            [...GLOW, [24, 1]].map(([wide, opacity]) => <Path key={wide} {...line} stroke={color.ginger} strokeOpacity={opacity} strokeWidth={wide * bold} />)}
          {look === 'neon' && <Path {...line} stroke={color.fur} strokeWidth={9 * bold} />}
          {look === 'paws' && (
            <>
              <Path {...line} stroke={color.fur} strokeOpacity={0} strokeWidth={100 * bold} />
              <Path d={paws} fill={color.fur} stroke={color.fur} strokeWidth={13 * bold} strokeLinejoin="round" />
              <Path d={paws} fill={pet.palette.patch[1]} />
            </>
          )}
        </Svg>
      </View>
      {!ring && look !== 'paws' && (
        <>
          {/* วนกลับมาที่เดิม เหลือหมุดปลายทางอันเดียว */}
          {Math.hypot(start.x - end.x, start.y - end.y) > 52 * bold && (
            <Mark at={start} r={24 * bold} u={u}>
              <Circle r={17 * bold} fill={color.soot} stroke={color.fur} strokeWidth={9 * bold} />
            </Mark>
          )}
          <Mark at={end} r={44 * bold} u={u} moves="land">
            <Circle r={(look === 'neon' ? 42 : 36) * bold} fill={look === 'neon' ? color.eye : color.soot} fillOpacity={look === 'neon' ? 0.35 : 0.5} />
            <Circle r={(look === 'neon' ? 22 : 31) * bold} fill={look === 'neon' ? color.eye : color.fur} />
            {look !== 'neon' && <Path d={pawPath({ x: 0, y: 2 * bold, turn: -Math.PI / 2 }, 44 * bold)} fill={color.soot} />}
          </Mark>
        </>
      )}
      <InRing ring={ring} width={width} height={height} u={u} />
    </View>
  );
});
