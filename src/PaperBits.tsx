import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { motion } from './motion';
import { pet } from './pets';
import { PetFace } from './StickerLayer';
import type { Face } from './stickers';
import { color } from './theme';

// ของที่ใบเสร็จ เครื่องเล่นเพลง สมุดภาพ และป้ายเลขวิ่งใช้ร่วมกัน

const toe = (x: number, y: number) => `M${x - 10} ${y}a10 13 0 1 0 20 0a10 13 0 1 0 -20 0Z`;
/** รอยเท้าบนกรอบ 100 x 100 */
export const PAW = `M50 48C68 48 84 66 82 80C80 95 64 88 50 88S20 95 18 80C16 66 32 48 50 48Z${toe(17, 46)}${toe(38, 24)}${toe(62, 24)}${toe(83, 46)}`;

/**
 * ของที่วางเอียง ตัวทำวิดีโอถ่ายของเอียงแล้วเพี้ยน เห็นป้าย sticker จึงถ่ายแบบตรงแล้วเอียงให้เองตอนเล่น
 * ลูกชั้นแรกต้องติดป้าย motion ไม่งั้นชิ้นข้างในไม่เอียงตาม
 */
export function Tilt({ turn, scale = 1, style, children }: { turn: number; scale?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <View {...({ dataSet: { sticker: 'tilt' } } as object)} style={[style, { transform: [{ rotate: `${turn}deg` }, { scale }] }]}>
      {children}
    </View>
  );
}

/** พื้นลายรอยเท้า ใช้แทนรูปที่ยังไม่ได้ใส่ */
export function PawGround({ width, height }: { width: number; height: number }) {
  const tall = (1080 * height) / width;
  const paws = Array.from({ length: Math.ceil(tall / 170) * 6 }, (_, i) => {
    const row = Math.floor(i / 6);
    return `translate(${(i % 6) * 216 + (row % 2) * 108 - 70} ${row * 170 + 34}) rotate(${((i * 47) % 50) - 25} 50 50)`;
  });
  return (
    <Svg width={width} height={height} viewBox={`0 0 1080 ${tall}`} style={StyleSheet.absoluteFill}>
      <Rect width={1080} height={tall} fill={color.pad} />
      {paws.map((at) => (
        <Path key={at} d={PAW} transform={at} fill={color.fur} fillOpacity={0.6} />
      ))}
    </Svg>
  );
}

/** กระดาษที่ฉีกด้วยมือ seed เดิมได้รอยเดิม ไม่งั้นขอบขยับทุกครั้งที่วาดใหม่ */
export function torn(wide: number, tall: number, seed: number, inset = 0) {
  let n = seed;
  const bite = () => inset + 7 * (1 + Math.sin(++n * 78.233));
  const along = (length: number, at: (d: number, bite: number) => string) => {
    const steps = Math.max(2, Math.round(length / 24));
    return Array.from({ length: steps }, (_, i) => at(((i + 0.5) * length) / steps, bite()));
  };
  const edge = [
    ...along(wide, (d, b) => `${d.toFixed(1)} ${b.toFixed(1)}`),
    ...along(tall, (d, b) => `${(wide - b).toFixed(1)} ${d.toFixed(1)}`),
    ...along(wide, (d, b) => `${(wide - d).toFixed(1)} ${(tall - b).toFixed(1)}`),
    ...along(tall, (d, b) => `${b.toFixed(1)} ${(tall - d).toFixed(1)}`),
  ];
  return `M${edge.join('L')}Z`;
}

/** เทปตกแต่งปลายหยัก */
export function Tape({ u, turn, style }: { u: number; turn: number; style: StyleProp<ViewStyle> }) {
  return (
    <View {...motion('pop')} style={[{ position: 'absolute' }, style]}>
      <Svg width={230 * u} height={230 * u} viewBox="-115 -115 230 230">
        <Path d="M-104 -30H104L94 -20L104 -10L94 0L104 10L94 20L104 30H-104L-94 20L-104 10L-94 0L-104 -10L-94 -20Z" fill={color.ginger} fillOpacity={0.92} transform={`rotate(${turn})`} />
        <Path d="M-76 30L-46 -30M-36 30L-6 -30M4 30L34 -30M44 30L74 -30" stroke={color.fur} strokeOpacity={0.7} strokeWidth={13} transform={`rotate(${turn})`} />
      </Svg>
    </View>
  );
}

/** น้องพร้อมขอบขาว ภาพสีหน้ามีขอบว่างรอบหัว size คือทั้งภาพ */
export function Buddy({ face, size, style }: { face: Face; size: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View {...motion('pop')} style={[{ position: 'absolute', width: size, height: size }, style]}>
      <PetFace id={pet.id} face={face} style={StyleSheet.absoluteFill} />
    </View>
  );
}
