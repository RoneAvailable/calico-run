import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { inline, letters } from './cardDetails';
import { White } from './ClearLineCard';
import { Medal } from './Medal';
import { motion } from './motion';
import { pet, sound } from './pets';
import { RouteLine } from './RouteLine';
import type { Template } from './templates';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const NIGHT = '#120E12';
const DUSK = [[0, 0.6], [0.2, 0.56], [0.36, 0.5], [0.48, 0.53], [0.58, 0.65], [0.68, 0.77], [1, 0.84]];

/** แสงฟุ้งรอบตัวหนังสือ สีของน้องที่เลือก */
const glow = (u: number) => ({ textShadow: `0px 0px ${10 * u}px ${color.ginger}, 0px 0px ${34 * u}px ${color.ginger}, 0px 0px ${80 * u}px ${color.ginger}B3` }) as object;

/** ป้ายไฟกลางคืน เส้นทางกับระยะเป็นหลอดนีออนสีของน้อง */
export function NeonCard({ run, title, place, date, clock, temp, kcal, photo, pictured, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  // สตอรี่มีแถบของแอปทับขอบบนกับขอบล่าง
  const story = height > width * 1.5;
  const [top, bottom] = story ? [256, 176] : [52, 52];
  const km = formatKm(run.distance);
  const when = inline(date, clock, temp, kcal);
  const words = (title ? 96 : 0) + (place ? 58 : 0) + (when ? 54 : 0);
  const big = (story ? 340 : 270) - 30 * Math.max(0, km.length - 5);
  const facts = big * 0.95 + 150 + 56;
  const light = glow(u);
  // มองไม่เห็นบนพื้นมืด มีไว้ให้ตัวเล็กบนสติกเกอร์พื้นใสอ่านออกบนรูปสว่าง
  const dim = { textShadow: `0px 0px ${5 * u}px ${NIGHT}, 0px 0px ${14 * u}px ${NIGHT}` } as object;
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>{photo}</View>
      <View {...motion('still')} style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="neon-air" cx="0.5" cy="0.45" r="0.6">
              <Stop offset="0" stopColor={color.ginger} stopOpacity={pictured ? 0.12 : 0.3} />
              <Stop offset="1" stopColor={color.ginger} stopOpacity={0} />
            </RadialGradient>
            {/* มืดหลังตัวหนังสือ ตรงกลางโปร่งกว่าให้ยังเห็นหน้าคนในรูป */}
            <LinearGradient id="neon-night" x1="0" y1="0" x2="0" y2="1">
              {DUSK.map(([at, dark]) => <Stop key={at} offset={at} stopColor={NIGHT} stopOpacity={dark} />)}
            </LinearGradient>
          </Defs>
          <Rect width={width} height={height} fill={pictured ? 'url(#neon-night)' : NIGHT} />
          <Rect width={width} height={height} fill="url(#neon-air)" />
        </Svg>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: top * u, bottom: bottom * u, alignItems: 'center' }}>
        <View {...motion('fade')} style={{ height: words * u, alignItems: 'center' }}>
          {title !== '' && <White size={Math.min(62, 1500 / letters(title)) * u} face={font.textBold} edge={light}>{title}</White>}
          {place !== '' && <White size={Math.min(38, 1500 / letters(place)) * u} edge={dim}>{place}</White>}
          {when !== '' && <White size={34 * u} edge={dim}>{when}</White>}
        </View>
        <RouteLine run={run} width={1000} height={height / u - top - bottom - words - facts} u={u} look="neon" bold={1.15} />
        <Medal records={records} u={u * 0.8} style={{ left: 16 * u, bottom: (facts + 24) * u }} />
        <View {...motion('fade')} style={{ height: big * 0.95 * u, flexDirection: 'row', alignItems: 'baseline', gap: 14 * u }}>
          <Text {...motion('count')} allowFontScaling={false} style={[{ fontFamily: font.numItalic, fontSize: big * u, lineHeight: big * 0.95 * u, paddingRight: 14 * u, color: color.fur }, light]}>
            {km}
          </Text>
          <White size={72 * u} face={font.textBold} tint={color.eye} edge={light}>กม.</White>
        </View>
        <View {...motion('fade')} style={{ height: 150 * u, flexDirection: 'row', alignItems: 'baseline', gap: 16 * u }}>
          <White size={36 * u} edge={dim}>เวลา</White>
          <White size={100 * u} face={font.num} edge={light}>{formatTime(run.activeMs)}</White>
          <View style={{ width: 36 * u }} />
          <White size={36 * u} edge={dim}>เพซ</White>
          <White size={100 * u} face={font.num} edge={light}>{formatPace(pace(run.distance, run.activeMs))}</White>
        </View>
        <View {...motion('fade')} style={{ height: 56 * u }}>
          <White size={34 * u} edge={dim}>{`${pet.name}วิ่งเรืองแสง${sound}`}</White>
        </View>
      </View>
    </>
  );
}
