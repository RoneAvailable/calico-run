import { memo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { headroom, inline, letters, squeeze } from './cardDetails';
import { CornerMedal } from './Medal';
import { motion } from './motion';
import { Patch } from './Patches';
import { pet } from './pets';
import { Picture } from './Picture';
import type { RecordKind } from './records';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace, type Run } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
type CardProps = { run: Run; title: string; place: string; date: string; clock: string; temp: string; kcal: string; photo: ReactNode; records: RecordKind[]; width: number; height: number };

const FACE = 490;
const PEEK = FACE * 0.63; // ใต้ตาแมวอยู่ที่ 63% ของไฟล์รูป ต่ำกว่านั้นป้ายบัง

export function Line({ children, size, face = font.textBold, tint = color.soot, lines = 1 }: {
  children: string;
  size: number;
  face?: string;
  tint?: string;
  lines?: 1 | 2;
}) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={lines}
      style={[
        { fontFamily: face, fontSize: size, lineHeight: size * (face === font.num ? 1.2 : 1.5), ...headroom(size), textAlign: 'center', color: tint },
        lines === 2 && ({ textWrap: 'balance' } as object),
      ]}
    >
      {children}
    </Text>
  );
}

function Arrow({ size, back }: { size: number; back?: true }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M4 36H48V8L96 50L48 92V64H4Z" fill={color.soot} transform={back && 'rotate(180 50 50)'} />
    </Svg>
  );
}

export function Paw({ left, u, fill }: { left: number; u: number; fill: string }) {
  return (
    <View {...motion('pop')} style={{ position: 'absolute', left: left * u, top: -4 * u }}>
      <Svg width={102 * u} height={96 * u} viewBox="0 0 102 96">
        <Path d="M6 40C6 2 96 2 96 40V58C96 96 6 96 6 58Z" fill={fill} stroke={color.soot} strokeWidth={9} />
        <Path d="M37 62V80M65 62V80" stroke={color.soot} strokeWidth={8} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** หนึ่งรอยต่อหนึ่งกิโลเต็ม เกาะขอบซ้ายขวาเหนือป้าย */
export const Smudges = memo(function Smudges({ distance, u, bottom }: { distance: number; u: number; bottom: number }) {
  return Array.from({ length: Math.min(21, Math.floor(distance / 1000)) }, (_, i) => {
    const size = (120 + ((i * 53) % 4) * 20) * u;
    const pair = Math.floor(i / 2);
    const left = (i + pair) % 2;
    const top = ((0.1 + left * 0.35 + pair * 0.618) % 1) * (bottom - size);
    return (
      <View key={i} {...motion('pop')} style={{ position: 'absolute', top, [left ? 'left' : 'right']: size * -0.42 }}>
        <Patch index={i} size={size} />
      </View>
    );
  });
});

/** ป้ายชื่อสถานีรถไฟ ชื่อสถานที่เป็นชื่อสถานี ระยะที่วิ่งเป็นสถานีปลายทาง */
export function SignCard({ run, title, place, date, clock, temp, kcal, photo, records, width, height }: CardProps) {
  const u = width / 1080;
  const km = formatKm(run.distance);
  const time = formatTime(run.activeMs);
  const name = place || pet.name;
  const n = letters(name);
  const long = n > 16;
  const when = inline(date, clock, temp, kcal);
  const small = Math.min(38, 1400 / (letters(title) + 10)) * u;
  // ชื่อกับวันที่อยู่บรรทัดเดียวกันได้ มีเวลาหรืออุณหภูมิด้วยแล้วยาวเกิน จึงแยกบรรทัดและยืดแผ่นล่าง
  const split = title !== '' && clock + temp + kcal !== '';
  const plate = split ? 256 : 208;
  // สตอรี่มีแถบของแอปทับขอบล่าง ตรงนั้นเหลือแต่เสา
  const tall = 572 + plate + (height > width * 1.5 ? 150 : 56);
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>{photo}</View>
      <Smudges distance={run.distance} u={u} bottom={height - (tall - 150) * u} />
      <CornerMedal records={records} width={width} height={height} />
      <View style={{ position: 'absolute', left: 56 * u, bottom: 0, width: 968 * u, height: tall * u }}>
        <View {...motion('pop')} style={{ position: 'absolute', left: 332 * u, top: (54 - PEEK) * u }}>
          <Picture source={pet.face!} style={{ width: FACE * u, height: FACE * u }} />
        </View>
        <View {...motion('rise')} style={StyleSheet.absoluteFill}>
          {/* ไม่ใช้ borderWidth เพราะ html2canvas วาดขอบทีละด้าน มุมโค้งจะมีรอยต่อ */}
          <Svg width={968 * u} height={tall * u} viewBox={`0 0 968 ${tall}`}>
            <Rect x={68.5} y={4.5} width={47} height={1000} rx={23.5} fill={color.fur} stroke={color.soot} strokeWidth={9} />
            <Rect x={852.5} y={4.5} width={47} height={1000} rx={23.5} fill={color.fur} stroke={color.soot} strokeWidth={9} />
            <Rect x={3} y={57} width={962} height={498} rx={35} fill={color.fur} stroke={color.soot} strokeWidth={6} />
            <Rect x={21.5} y={75.5} width={925} height={461} rx={18.5} fill={color.fur} stroke={color.soot} strokeWidth={11} />
            <Path d="M22 330.5H946" stroke={color.soot} strokeWidth={11} />
            <Rect y={572} width={968} height={plate} rx={30} fill={color.soot} />
            <Rect x={13.5} y={585.5} width={941} height={plate - 27} rx={18} fill="none" stroke={color.fur} strokeWidth={5} />
          </Svg>
          <View {...motion('fade')} style={{ position: 'absolute', left: 27 * u, right: 27 * u, top: 81 * u, height: 244 * u, paddingHorizontal: (long ? 40 : 0) * u, justifyContent: 'center' }}>
            <Line size={(long ? Math.min(76, 1900 / n) : Math.min(160, 1350 / n)) * u} lines={long ? 2 : 1}>{name}</Line>
          </View>
          <View style={{ position: 'absolute', left: 25 * u, right: 25 * u, top: 334 * u, height: 199 * u, flexDirection: 'row' }}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 * u }}>
                <Arrow back size={40 * u} />
                <Line size={36 * u}>ต้นทาง</Line>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 * u }}>
                <Line size={84 * u} face={font.num}>0.00</Line>
                <Line size={34 * u}>กม.</Line>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 * u, paddingHorizontal: 30 * u, backgroundColor: color.ginger, borderBottomRightRadius: 15 * u }}>
              <Text
                {...motion('count')}
                allowFontScaling={false}
                style={{ fontFamily: font.numItalic, fontSize: 224 * squeeze(km) * u, lineHeight: 200 * u, paddingRight: 14 * u, paddingBottom: 22 * u, color: color.soot }}
              >
                {km}
              </Text>
              <View>
                <Line size={36 * u}>ปลายทาง</Line>
                <View style={{ height: 101 * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Line size={56 * u}>กม.</Line>
                  <Arrow size={50 * u} />
                </View>
              </View>
            </View>
          </View>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 572 * u, height: plate * u, justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 16 * u }}>
              <Line size={34 * u} tint={color.pad}>เวลา</Line>
              <Line size={88 * squeeze(time) * u} face={font.num} tint={color.fur}>{time}</Line>
              <View style={{ width: 40 * u }} />
              <Line size={34 * u} tint={color.pad}>เพซ</Line>
              <Line size={88 * u} face={font.num} tint={color.fur}>{formatPace(pace(run.distance, run.activeMs))}</Line>
              <Line size={34 * u} tint={color.pad}>/กม.</Line>
            </View>
            <View style={{ flexDirection: split ? 'column' : 'row', justifyContent: 'center', gap: (split ? 0 : 28) * u }}>
              {title !== '' && <Line size={small} tint={color.fur}>{title}</Line>}
              {when !== '' && <Line size={small} face={font.textMed} tint={color.pad}>{when}</Line>}
            </View>
          </View>
        </View>
        <Paw left={356} u={u} fill={pet.paws[0]} />
        <Paw left={696} u={u} fill={pet.paws[1]} />
      </View>
    </>
  );
}
