import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { inline, letters } from './cardDetails';
import { CornerMedal } from './Medal';
import { motion } from './motion';
import { Buddy, PawGround, Tilt } from './PaperBits';
import { pet, sound } from './pets';
import { Pin } from './Pin';
import type { Template } from './templates';
import { color, font } from './theme';
import { Ink } from './TicketCard';
import { formatKm, formatPace, formatTime, pace } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const WIDE = 940;
const TALL = 742;
const HEAD = 186;
const STRIP = 506; // แถบเวลากับเพซ
const COUPON = 632; // รอยปรุเหนือคูปอง
const SHADE = 24; // ที่ของเงา อยู่นอกกรอบ svg แล้วไม่ติดไปในรูปที่บันทึก
const SILVER = '#CFCAC6';
const SHEET = `M12 14Q240 -4 470 8T930 12Q944 360 930 ${TALL - 10}Q700 ${TALL + 6} 470 ${TALL - 6}T10 ${TALL - 8}Q-4 360 12 14Z`;

/** ระยะของงานวิ่งที่ถึงแล้ว */
const RACES: [number, string][] = [[50_000, 'อัลตรามาราธอน'], [42_195, 'มาราธอน'], [21_097, 'ฮาล์ฟมาราธอน'], [10_000, 'มินิมาราธอน'], [1000, 'ฟันรัน'], [0, 'อุ่นเครื่อง']];
const raceOf = (meters: number) => RACES.find(([from]) => meters >= from)![1];

/** เข็มกลัดซ่อนปลายเสียบผ่านรูที่มุมป้าย */
function SafetyPin({ x, y, turn, u }: { x: number; y: number; turn: number; u: number }) {
  const wire = 'M-46 -13H44Q60 -13 60 1T44 13H-46';
  return (
    <View {...motion('pop')} style={{ position: 'absolute', left: (x - 80) * u, top: (y - 80) * u }}>
      <Svg width={160 * u} height={160 * u} viewBox="-80 -80 160 160">
        <Circle cx={-14} cy={0} r={15} fill={color.soot} fillOpacity={0.35} transform={`rotate(${turn})`} />
        <Path d={wire} fill="none" stroke={color.soot} strokeWidth={15} strokeLinecap="round" transform={`rotate(${turn})`} />
        <Path d={wire} fill="none" stroke={SILVER} strokeWidth={6} strokeLinecap="round" transform={`rotate(${turn})`} />
        <Rect x={-66} y={-22} width={34} height={44} rx={14} fill={SILVER} stroke={color.soot} strokeWidth={6} transform={`rotate(${turn})`} />
      </Svg>
    </View>
  );
}

function Fact({ label, value, unit, u }: { label: string; value: string; unit?: string; u: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 14 * u }}>
      <Ink size={34 * u} tint={color.pad}>{label}</Ink>
      <Text allowFontScaling={false} style={{ fontFamily: font.num, fontSize: 96 * u, lineHeight: 112 * u, color: color.fur }}>{value}</Text>
      {unit && <Ink size={34 * u} tint={color.pad}>{unit}</Ink>}
    </View>
  );
}

/** ป้ายติดอกนักวิ่ง ระยะที่วิ่งเป็นเลขประจำตัว */
export function BibCard({ run, title, place, date, clock, temp, kcal, photo, pictured, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  const story = height > width * 1.5;
  const km = formatKm(run.distance);
  const event = title || `${pet.name} รัน`;
  const n = letters(event);
  const when = inline(date, clock, temp, kcal);
  const mascot = story ? 660 : 600;
  // โพสต์เตี้ย ป้ายเต็มขนาดบังคนในรูป · การย่อหดเข้าหาจุดกลาง จึงเลื่อนชดเชยให้ขอบล่างอยู่ที่เดิม
  const scale = pictured && !story ? 0.82 : 1;
  const [dx, dy] = [(WIDE * (1 - scale)) / 2, (TALL * (1 - scale)) / 2];
  const top = height / u - TALL + dy - (story ? (pictured ? 172 : 330) : 58);
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>
        {photo}
        {!pictured && <PawGround width={width} height={height} />}
      </View>
      {!pictured && <Buddy face="happy" size={mascot * u} style={{ left: (1080 - mascot) * 0.5 * u, top: (top - mascot * 0.8) * u }} />}
      <CornerMedal records={records} narrow={!pictured} width={width} height={height} />
      <Tilt turn={-2.2} scale={scale} style={{ position: 'absolute', left: 70 * u, top: top * u, width: WIDE * u, height: TALL * u }}>
        <View {...motion('drop')} style={StyleSheet.absoluteFill}>
          <Svg width={(WIDE + SHADE) * u} height={(TALL + SHADE) * u} viewBox={`0 0 ${WIDE + SHADE} ${TALL + SHADE}`} style={{ position: 'absolute' }}>
            <Path d={SHEET} fill={color.soot} fillOpacity={0.3} transform="translate(8 14)" />
            {/* ขอบจาง ๆ ให้เห็นป้ายบนรูปสีขาว */}
            <Path d={SHEET} fill={color.fur} stroke={color.soot} strokeOpacity={0.18} strokeWidth={3} />
            {/* หัวป้ายเป็นลายขนของน้อง */}
            <Path d={`M12 14Q240 -4 470 8T930 12Q934 90 936 ${HEAD - 10}C860 ${HEAD + 30} 780 ${HEAD - 20} 700 ${HEAD + 6}C600 ${HEAD + 34} 520 ${HEAD - 14} 400 ${HEAD + 4}C280 ${HEAD + 28} 160 ${HEAD - 12} 4 ${HEAD + 8}Q6 90 12 14Z`} fill={color.ginger} />
            <Path d={`M4 ${STRIP}H936L934 ${COUPON - 8}H6Z`} fill={color.soot} />
            <Path d={`M24 ${COUPON + 8}H${WIDE - 20}`} stroke={color.ash} strokeWidth={6} strokeLinecap="round" strokeDasharray="0.1 17" />
          </Svg>
          <View {...motion('fade')} style={{ position: 'absolute', left: 124 * u, width: 692 * u, top: 14 * u, height: (HEAD - 18) * u, justifyContent: 'center' }}>
            <Ink size={(n > 20 ? 39 : Math.min(66, 1040 / n)) * u} face={font.textBold} lines={2}>{event}</Ink>
            {place !== '' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 * u }}>
                <Pin size={32 * u} />
                <Ink size={Math.min(34, 980 / letters(place)) * u}>{place}</Ink>
              </View>
            )}
          </View>
          <View style={{ position: 'absolute', left: 0, right: 0, top: (HEAD + 10) * u, height: (STRIP - HEAD - 10) * u, marginTop: -26 * u, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 18 * u }}>
            <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.num, fontSize: [366, 336, 290, 250][km.length - 4] * u, lineHeight: 318 * u, color: color.soot }}>
              {km}
            </Text>
            <Ink size={64 * u} face={font.textBold}>กม.</Ink>
          </View>
          <View style={{ position: 'absolute', left: 56 * u, right: 56 * u, top: STRIP * u, height: (COUPON - 8 - STRIP) * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
            <Fact label="เวลา" value={formatTime(run.activeMs)} u={u} />
            <Fact label="เพซ" value={formatPace(pace(run.distance, run.activeMs))} unit="/กม." u={u} />
          </View>
          <View {...motion('fade')} style={{ position: 'absolute', left: 140 * u, right: 140 * u, top: (COUPON + 14) * u, height: (TALL - COUPON - 28) * u, flexDirection: kcal ? 'column' : 'row', alignItems: 'center', justifyContent: kcal ? 'center' : 'space-between' }}>
            <Ink size={(kcal ? 26 : 30) * u} face={font.textBold}>{`${run.period ? `ออกวิ่ง ${run.period.count} รอบ` : raceOf(run.distance)}${sound}`}</Ink>
            {when !== '' && <Ink size={28 * u} tint={color.ash}>{when}</Ink>}
          </View>
          <SafetyPin x={54} y={50} turn={-28} u={u} />
          <SafetyPin x={WIDE - 54} y={50} turn={28} u={u} />
          <SafetyPin x={58} y={TALL - 48} turn={24} u={u} />
          <SafetyPin x={WIDE - 58} y={TALL - 48} turn={-24} u={u} />
        </View>
      </Tilt>
      {pictured && <Buddy face="happy" size={350 * scale * u} style={{ right: (70 + dx + 8 * scale) * u, top: (top + dy - 268 * scale) * u }} />}
    </>
  );
}
