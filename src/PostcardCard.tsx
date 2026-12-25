import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { headroom, inline, letters, squeeze } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { Name } from './NewspaperCard';
import { pet, sound } from './pets';
import { Picture } from './Picture';
import type { Template } from './templates';
import { color, font } from './theme';
import { Ink, Punches, Stat } from './TicketCard';
import { formatKm, formatPace, formatTime, pace } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const STRIPE = 30; // ขอบลายจดหมายอากาศ
const EDGE = 58;
const STAMP = { width: 320, height: 396 };
const MARK = 340;

/** ลายมือ: ไม่มีฟอนต์ลายมือไทย ใช้ตัวเอียงแทน เผื่อขอบขวาให้หางตัวเอียง */
export function Hand({ children, size, lines = 1 }: { children: string; size: number; lines?: 1 | 2 }) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={lines}
      style={[
        { fontFamily: font.textMed, fontStyle: 'italic', fontSize: size, lineHeight: size * 1.5, ...headroom(size), paddingRight: size * 0.2, textAlign: 'center', color: color.soot },
        // ใส่กับบรรทัดเดียวไม่ได้ มันสั่งให้ข้อความกลับมาตัดบรรทัด
        lines === 2 && ({ textWrap: 'balance' } as object),
      ]}
    >
      {children}
    </Text>
  );
}

/** แสตมป์รูปน้อง ราคาคือระยะที่วิ่ง */
function Stamp({ km, u }: { km: string; u: number }) {
  const { width, height } = STAMP;
  return (
    <View {...motion('pop')} style={{ position: 'absolute', right: (EDGE + 40) * u, top: (EDGE + 40) * u, width: width * u, height: height * u }}>
      <Svg width={width * u} height={height * u} viewBox={`0 0 ${width} ${height}`} style={StyleSheet.absoluteFill}>
        {/* เส้นประหัวกลมรอบขอบกลายเป็นฟันของแสตมป์ ชั้นล่างเป็นเงาให้เห็นขอบบนรูปสีขาว */}
        {[color.pad, color.fur].map((tint, i) => (
          <Rect key={tint} x={10 + 5 * (1 - i)} y={10 + 7 * (1 - i)} width={width - 20} height={height - 20} fill={tint} stroke={tint} strokeWidth={19} strokeLinecap="round" strokeDasharray="0.1 26" />
        ))}
        <Rect x={26} y={26} width={width - 52} height={height - 52} fill={color.ginger} />
      </Svg>
      <View style={{ position: 'absolute', left: 26 * u, right: 26 * u, top: 32 * u, bottom: 26 * u, alignItems: 'center' }}>
        <Name size={27 * u} tint={color.soot}>{`ไปรษณีย์ ${pet.name}`}</Name>
        <Picture source={pet.face!} style={{ width: 236 * u, height: 236 * u, marginTop: -14 * u }} />
        <View style={{ position: 'absolute', bottom: 2 * u, flexDirection: 'row', alignItems: 'baseline', gap: 6 * u }}>
          <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.num, fontSize: (km.length > 4 ? 98 * squeeze(km) : 118) * u, lineHeight: 100 * u, color: color.soot }}>
            {km}
          </Text>
          <Ink size={28 * u} face={font.textBold}>กม.</Ink>
        </View>
      </View>
    </View>
  );
}

/** ตราประทับ พื้นขาวจาง ๆ ให้อ่านออกบนรูปทุกสี · wide คือชื่อเดือนเต็ม กว้างกว่าวันที่ย่อที่มีจำนวนตัวเท่ากัน */
function Postmark({ place, date, when, wide, u }: { place: string; date: string; when: string; wide: boolean; u: number }) {
  const n = letters(place);
  return (
    <View {...motion('pop')} style={{ position: 'absolute', right: (EDGE + 40 + STAMP.width - 26) * u, top: (EDGE + 20) * u }}>
      <View style={{ width: MARK * u, height: MARK * u, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-10deg' }] }}>
        <Svg width={MARK * u} height={MARK * u} viewBox="0 0 340 340" style={StyleSheet.absoluteFill}>
          <Circle cx={170} cy={170} r={164} fill={color.fur} fillOpacity={0.92} stroke={color.soot} strokeWidth={9} />
          <Circle cx={170} cy={170} r={150} fill="none" stroke={color.soot} strokeWidth={3} />
        </Svg>
        {when !== '' && <Ink size={Math.min(26, 450 / letters(when)) * u}>{when}</Ink>}
        {place !== '' && (
          <Text
            allowFontScaling={false}
            numberOfLines={3}
            style={[
              { width: 280 * u, fontFamily: font.textBold, fontSize: Math.min(40, 900 / n) * u, lineHeight: Math.min(40, 900 / n) * 1.45 * u, textAlign: 'center', color: color.soot },
              { textWrap: 'balance' } as object,
            ]}
          >
            {place}
          </Text>
        )}
        {date !== '' && <Ink size={(place ? 32 : Math.min(46, (wide ? 450 : 520) / letters(date))) * u} face={font.textBold}>{date}</Ink>}
        {place + date === '' && <Ink size={56 * u} face={font.textBold}>ส่งแล้ว</Ink>}
      </View>
    </View>
  );
}

/** ด้านรูปของโปสการ์ด น้องส่งมาจากที่ที่ไปวิ่ง */
export function PostcardCard({ run, title, place, date, clock, temp, kcal, photo, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  const tall = height / u;
  // สตอรี่มีแถบของแอปทับขอบล่าง ตรงนั้นเหลือแต่กระดาษกับรอยเปรอะ
  const foot = height > width * 1.5 ? 156 : 92;
  const greeting = title || `คิดถึงนะ${sound}`;
  const n = letters(greeting);
  const long = n > 18;
  const size = long ? Math.min(66, 2000 / n) : Math.min(100, 1400 / n);
  const stripes = [0, 1].map((k) => Array.from({ length: Math.ceil((1080 + tall) / 160) }, (_, i) => `M${i * 160 + k * 80} -20l${-tall - 40} ${tall + 40}`).join(''));
  return (
    <>
      <Svg width={width} height={height} viewBox={`0 0 1080 ${tall}`} style={StyleSheet.absoluteFill}>
        {stripes.map((d, i) => (
          <Path key={i} d={d} stroke={pet.palette.patch[i]} strokeWidth={34} />
        ))}
        <Rect x={STRIPE} y={STRIPE} width={1080 - 2 * STRIPE} height={tall - 2 * STRIPE} fill={color.fur} />
      </Svg>
      <View {...motion('photo')} style={{ position: 'absolute', left: EDGE * u, right: EDGE * u, top: EDGE * u, bottom: (foot + 142) * u }}>{photo}</View>
      {/* ซ้ายของตราไปรษณีย์ สตอรี่เลื่อนลงให้พ้นแถบของแอป */}
      <Medal records={records} u={u} style={{ left: 84 * u, top: (height > width * 1.5 ? 440 : 84) * u }} />
      <Stamp km={formatKm(run.distance)} u={u} />
      <Postmark place={place} date={date} when={inline(clock, temp, kcal)} wide={!!run.period} u={u} />
      <View {...motion('pop')} style={{ position: 'absolute', left: 36 * u, bottom: (foot + 158) * u, maxWidth: 960 * u }}>
        <View style={{ paddingLeft: 60 * u, paddingRight: 50 * u, paddingTop: 16 * u, paddingBottom: 24 * u, transform: [{ rotate: '-3deg' }] }}>
          <Svg width="100%" height="100%" viewBox="0 0 600 140" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
            <Path d="M0 18C120 6 330 12 588 4L576 30L598 58L580 84L596 118C420 132 200 122 0 138Z" fill={color.fur} />
          </Svg>
          <Svg width="100%" height={24 * u} viewBox="0 0 600 24" preserveAspectRatio="none" style={{ position: 'absolute', left: 60 * u, bottom: 14 * u }}>
            <Path d="M4 12C140 4 300 10 470 4C400 8 340 10 290 20" fill="none" stroke={color.ginger} strokeWidth={6} strokeLinecap="round" />
          </Svg>
          <Hand size={size * u} lines={2}>{greeting}</Hand>
        </View>
      </View>
      <View {...motion('fade')} style={{ position: 'absolute', left: 72 * u, right: 72 * u, bottom: foot * u, flexDirection: 'row' }}>
        <Stat label="เวลา" value={formatTime(run.activeMs)} u={u} />
        <Stat label="เพซ" value={formatPace(pace(run.distance, run.activeMs))} unit="/กม." u={u} />
        <View style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end' }}>
          <Hand size={44 * u}>{`จาก${pet.name}`}</Hand>
        </View>
      </View>
      <View style={{ position: 'absolute', left: STRIPE * u, right: STRIPE * u, bottom: STRIPE * u }}>
        <Punches distance={run.distance} u={u} />
      </View>
    </>
  );
}
