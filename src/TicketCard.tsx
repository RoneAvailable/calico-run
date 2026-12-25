import { memo, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { headroom, squeeze } from './cardDetails';
import { CornerMedal } from './Medal';
import { motion } from './motion';
import { Patch } from './Patches';
import { pet } from './pets';
import { Picture } from './Picture';
import { Pin } from './Pin';
import type { Template } from './templates';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const HEAD = 124; // แถบส้มหัวตั๋ว
const ROW = 76;
const STUB = 204; // หางตั๋วใต้รอยปรุ
const THICK = 12; // ความหนาของกระดาษแข็งที่เห็นใต้ขอบ

export function Ink({ children, size, face = font.textMed, tint = color.soot, lines = 1 }: { children: string; size: number; face?: string; tint?: string; lines?: 1 | 2 }) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={lines}
      style={[{ fontFamily: face, fontSize: size, lineHeight: size * 1.5, ...headroom(size), flexShrink: 1, color: tint }, lines === 2 && ({ textWrap: 'balance' } as object)]}
    >
      {children}
    </Text>
  );
}

function Row({ label, u, children }: { label: string; u: number; children: ReactNode }) {
  return (
    <View style={{ height: ROW * u, flexDirection: 'row', alignItems: 'center', gap: 12 * u }}>
      <View style={{ minWidth: 118 * u }}>
        <Ink size={28 * u} tint={color.ash}>{label}</Ink>
      </View>
      {children}
    </View>
  );
}

export function Stat({ label, value, unit, u }: { label: string; value: string; unit?: string; u: number }) {
  return (
    <View style={{ width: 268 * u }}>
      <Ink size={28 * u} tint={color.ash}>{label}</Ink>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 * u }}>
        <Text allowFontScaling={false} style={{ fontFamily: font.num, fontSize: 86 * squeeze(value) * u, lineHeight: 82 * u, color: color.soot }}>
          {value}
        </Text>
        {unit && <Ink size={32 * u} face={font.textBold}>{unit}</Ink>}
      </View>
    </View>
  );
}

/** นายตรวจเจาะตั๋วหนึ่งรูต่อหนึ่งกิโลเต็ม */
export const Punches = memo(function Punches({ distance, u }: { distance: number; u: number }) {
  return Array.from({ length: Math.min(21, Math.floor(distance / 1000)) }, (_, i) => (
    <View key={i} {...motion('pop')} style={{ position: 'absolute', left: (42 + i * 43) * u, bottom: 12 * u }}>
      <Patch index={i} size={40 * u} />
    </View>
  ));
});

/** ตั๋วรถไฟกระดาษแข็งวางทับขอบล่างของรูป */
export function TicketCard({ run, title, place, date, clock, temp, kcal, photo, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  const km = formatKm(run.distance);
  const rows = (title ? 1 : 0) + (place ? 1 : 0) + (clock || temp || kcal ? 1 : 0);
  const tall = 572 + rows * ROW;
  const tear = tall - STUB;
  // สตอรี่มีแถบของแอปทับขอบล่าง 150 รอยเจาะอยู่ใต้แถบนั้นได้ แต่ข้อความต้องพ้น
  const top = height - (tall + (height > width * 1.5 ? 96 : 48)) * u;
  const paper = `M20 0H964Q984 0 984 20V${tear - 34}A34 34 0 0 0 984 ${tear + 34}V${tall - 20}Q984 ${tall} 964 ${tall}H20Q0 ${tall} 0 ${tall - 20}V${tear + 34}A34 34 0 0 0 0 ${tear - 34}V20Q0 0 20 0Z`;
  // ลายน้ำหยุดก่อนถึงรอยบากข้างตั๋ว ไม่งั้นเส้นลอยอยู่ในรู
  const waves = Array.from({ length: Math.floor((tear - HEAD - 67) / 26) }, (_, i) => `M0 ${HEAD + 40 + i * 26}q41 -34 82 0${'t82 0'.repeat(11)}`).join('');
  const lines = Array.from({ length: rows }, (_, i) => `M178 ${HEAD + 16 + ROW * (i + 1)}H936`).join('');
  return (
    <>
      <View {...motion('still')} style={[StyleSheet.absoluteFill, { backgroundColor: color.soot }]} />
      <View {...motion('photo')} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top + 200 * u }}>{photo}</View>
      <CornerMedal records={records} width={width} height={height} />
      <View {...motion('pop')} style={{ position: 'absolute', right: 76 * u, top: top - 222 * u }}>
        <Picture source={pet.face!} style={{ width: 350 * u, height: 350 * u }} />
      </View>
      <View {...motion('rise')} style={{ position: 'absolute', left: 48 * u, top, width: 984 * u, height: tall * u }}>
        <Svg width={984 * u} height={(tall + THICK) * u} viewBox={`0 0 984 ${tall + THICK}`} preserveAspectRatio="none" style={{ position: 'absolute' }}>
          <Path d={paper} transform={`translate(0 ${THICK})`} fill={color.pad} />
          {/* กระดาษสีครีมคือขาวทับด้วยเหลืองตาแมวจาง ๆ */}
          <Path d={paper} fill={color.fur} />
          <Path d={paper} fill={color.eye} fillOpacity={0.24} />
          <Path d={waves} fill="none" stroke={color.pad} strokeOpacity={0.4} strokeWidth={3} />
          <Path d={`M0 ${HEAD}V20Q0 0 20 0H964Q984 0 984 20V${HEAD}Z`} fill={color.ginger} />
          <Path d={`M0 ${HEAD + 9}H984`} stroke={color.soot} strokeWidth={4} />
          <Path d={lines} stroke={color.ash} strokeWidth={2} />
          <Path d={`M306 ${tear + 26}V${tear + 138}`} stroke={color.ash} strokeWidth={2} />
          <Path d={`M52 ${tear}H940`} stroke={color.soot} strokeWidth={9} strokeLinecap="round" strokeDasharray="0.1 22" />
        </Svg>
        <View {...motion('fade')} style={{ height: HEAD * u, paddingHorizontal: 48 * u, flexDirection: 'row', alignItems: 'center', gap: 18 * u }}>
          <Ink size={34 * u}>ขบวน</Ink>
          <View style={{ flex: 1 }}>
            <Ink size={60 * u} face={font.textBold}>รถด่วน</Ink>
          </View>
          <Ink size={34 * u}>เลขที่</Ink>
          <Ink size={60 * u} face={font.num}>{String(Math.floor(run.startedAt / 1000) % 1e6).padStart(6, '0')}</Ink>
        </View>
        <View {...motion('pop')} style={{ position: 'absolute', right: 55 * u, top: -42 * u }}>
          <Svg width={296 * u} height={72 * u} viewBox="-4 -4 296 72">
            {pet.paws.map((fill, i) => (
              <Path
                key={i}
                d="M4 30C4 12 18 4 34 4S64 12 64 30V36C64 52 50 60 34 60S4 52 4 36ZM25 58V44M43 58V44"
                x={i * 220}
                fill={fill}
                stroke={color.soot}
                strokeWidth={8}
                strokeLinecap="round"
              />
            ))}
          </Svg>
        </View>
        <View {...motion('fade')} style={{ paddingHorizontal: 48 * u, paddingTop: 16 * u }}>
          {title !== '' && (
            <Row label="ผู้โดยสาร" u={u}>
              <Ink size={(title.length > 24 ? 38 : 48) * u} face={font.textBold}>{title}</Ink>
            </Row>
          )}
          {place !== '' && (
            <Row label="สถานที่" u={u}>
              <Pin size={40 * u} />
              <Ink size={(place.length > 24 ? 36 : 44) * u}>{place}</Ink>
            </Row>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: (kcal ? 32 : 72) * u }}>
            {clock !== '' && (
              <Row label="ออกเดินทาง" u={u}>
                <Ink size={44 * u}>{clock}</Ink>
              </Row>
            )}
            {temp !== '' && (
              <Row label="อากาศ" u={u}>
                <Ink size={44 * u}>{temp}</Ink>
              </Row>
            )}
            {!!kcal && <Ink size={40 * u}>{kcal}</Ink>}
          </View>
        </View>
        <View {...motion('fade')} style={{ position: 'absolute', left: 48 * u, top: (tear - 214) * u, flexDirection: 'row', alignItems: 'baseline' }}>
          <Text
            {...motion('count')}
            allowFontScaling={false}
            style={{ fontFamily: font.numItalic, fontSize: 232 * squeeze(km) * u, lineHeight: 200 * u, paddingRight: 14 * u, color: color.soot }}
          >
            {km}
          </Text>
          <Ink size={58 * u} face={font.textBold}>กม.</Ink>
        </View>
        <View {...motion('fade')} style={{ position: 'absolute', left: 48 * u, top: (tear + 14) * u, flexDirection: 'row', gap: 14 * u }}>
          <Stat label="เวลา" value={formatTime(run.activeMs)} u={u} />
          <Stat label="เพซ" value={formatPace(pace(run.distance, run.activeMs))} unit="/กม." u={u} />
        </View>
        <View {...motion('fade')} style={{ position: 'absolute', right: 48 * u, top: (tear + 102) * u }}>
          <Ink size={26 * u} tint={color.ash}>{`โปรดเก็บตั๋วไว้ให้${pet.kind === 'dog' ? 'หมา' : 'แมว'}ตรวจ`}</Ink>
        </View>
        <Punches distance={run.distance} u={u} />
        <View {...motion('pop')} style={{ position: 'absolute', right: 30 * u, top: (tear - 200) * u }}>
          <View style={{ width: 296 * u, height: 296 * u, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }] }}>
            <Svg width="100%" height="100%" viewBox="0 0 310 310" style={StyleSheet.absoluteFill}>
              <Circle cx={155} cy={155} r={147} fill="none" stroke={color.ginger} strokeWidth={11} />
              <Circle cx={155} cy={155} r={125} fill="none" stroke={color.ginger} strokeWidth={5} />
              <Path d="M3 118H307V192H3Z" fill={color.ginger} />
              <Path d="M78 228H232M106 250H204" stroke={color.ginger} strokeWidth={8} />
              <Path d="M122 72V80M143 54V62M167 54V62M188 72V80" stroke={color.ginger} strokeWidth={20} strokeLinecap="round" />
              <Path d="M155 76C170 76 183 88 183 98C183 109 168 107 155 107S127 109 127 98C127 88 140 76 155 76Z" fill={color.ginger} />
            </Svg>
            {/* ชื่อเดือนเต็มของการ์ดสรุปไม่มีจุดแคบ ๆ อย่าง ธ.ค. จึงกว้างกว่าวันที่ที่มีจำนวนตัวเท่ากัน */}
            <Ink size={Math.min(43, (run.period ? 460 : 560) / date.length) * u} face={font.textBold}>{date || 'ตรวจแล้ว'}</Ink>
          </View>
        </View>
      </View>
    </>
  );
}
