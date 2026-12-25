import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { motion } from './motion';
import type { RecordKind } from './records';
import { color, font } from './theme';
import { Ink } from './TicketCard';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const WIDTH = 240;
const HEIGHT = 300;
const WORDS: Record<RecordKind, string> = { far: 'ไกลสุด', fast: 'เร็วสุด' };

// ขอบหยักของตรา
const ROSETTE = `M${Array.from({ length: 144 }, (_, i) => {
  const angle = (i / 72) * Math.PI;
  const r = 103 + 7 * Math.cos(12 * angle);
  return `${(120 + r * Math.sin(angle)).toFixed(1)} ${(120 - r * Math.cos(angle)).toFixed(1)}`;
}).join('L')}Z`;
const TAILS = 'M66 190L44 286L82 268L108 294L126 200ZM174 190L196 286L158 268L132 294L114 200Z';

/** ตราของรอบที่ทำลายสถิติ ไม่มีสถิติก็ไม่วาดอะไรเลย · ส่ง style มาคือวางตายตัว ไม่ส่งคือเป็นสติกเกอร์ */
export function Medal({ records, u, style }: { records: RecordKind[]; u: number; style?: StyleProp<ViewStyle> }) {
  if (!records.length) return null;
  const [head, size] = records.length > 1 ? [25, 46] : [30, 58];
  return (
    <View {...motion('pop')} style={[{ width: WIDTH * u, height: HEIGHT * u }, style && { position: 'absolute' }, style]}>
      <View style={{ width: WIDTH * u, height: HEIGHT * u, transform: [{ rotate: '-7deg' }] }}>
        <Svg width={WIDTH * u} height={HEIGHT * u} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={StyleSheet.absoluteFill}>
          {/* ขอบขาวรอบนอกเหมือนสติกเกอร์น้อง เห็นได้บนรูปทุกสี */}
          <Path d={TAILS + ROSETTE} fill={color.fur} stroke={color.fur} strokeWidth={20} strokeLinejoin="round" />
          <Path d={TAILS} fill={color.ginger} stroke={color.soot} strokeWidth={8} strokeLinejoin="round" />
          <Path d={ROSETTE} fill={color.eye} stroke={color.soot} strokeWidth={8} strokeLinejoin="round" />
          <Circle cx={120} cy={120} r={84} fill={color.fur} stroke={color.soot} strokeWidth={5} />
        </Svg>
        <View style={{ height: 240 * u, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={head * u} face={font.textBold}>สถิติใหม่</Ink>
          {records.map((kind) => (
            <View key={kind} style={{ marginTop: -0.22 * size * u }}>
              <Ink size={size * 0.92 * u} face={font.textBold}>{WORDS[kind]}</Ink>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * ตราที่มุมซ้ายบนของรูป แบบที่ใช้ต้องไม่มีหน้าน้อง ชื่อ หรือตัวเลขอยู่มุมนี้ สตอรี่เลื่อนลงให้พ้นแถบของแอป
 * narrow คือมีน้องตัวใหญ่อยู่กลางการ์ด เหลือที่แค่ริมซ้าย
 */
export function CornerMedal({ records, narrow, width, height }: { records: RecordKind[]; narrow?: boolean; width: number; height: number }) {
  const u = width / 1080;
  return <Medal records={records} u={narrow ? u * 0.75 : u} style={{ left: (narrow ? 16 : 56) * u, top: (height > width * 1.5 ? 270 : 40) * u }} />;
}
