import { memo, useMemo, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { inline, letters } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { Buddy, PAW, PawGround, Tape, Tilt, torn } from './PaperBits';
import { pet, sound } from './pets';
import { Pin } from './Pin';
import { Hand } from './PostcardCard';
import type { Template } from './templates';
import { color, font } from './theme';
import { Punches } from './TicketCard';
import { formatKm, formatPace, formatTime, pace, routeShape } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const SHADE = 14;
const STAR = 'M50 6L62 36L95 39L70 60L78 93L50 75L22 93L30 60L5 39L38 36Z';
const HEART = 'M50 88C20 66 6 48 8 30C10 10 38 6 50 28C62 6 90 10 92 30C94 48 80 66 50 88Z';

/** กระดาษฉีก ชั้นขาวโผล่รอบขอบเหมือนเนื้อกระดาษข้างใน ใส่ style แล้วกระดาษยืดตามข้อความ */
function Scrap({ wide, tall, seed, tint, u, style, children }: { wide: number; tall: number; seed: number; tint: string; u: number; style?: ViewStyle; children: ReactNode }) {
  return (
    <View style={style ?? { width: wide * u, height: tall * u }}>
      {/* เผื่อที่ให้เงา อยู่นอกกรอบ svg แล้วไม่ติดไปในรูปที่บันทึก */}
      <View style={{ position: 'absolute', left: 0, right: -SHADE * u, top: 0, bottom: -SHADE * u }}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${wide + SHADE} ${tall + SHADE}`} preserveAspectRatio="none">
          <Path d={torn(wide, tall, seed)} fill={color.soot} fillOpacity={0.2} transform="translate(6 9)" />
          <Path d={torn(wide, tall, seed)} fill={color.fur} />
          <Path d={torn(wide, tall, seed + 50, 6)} fill={tint} />
        </Svg>
      </View>
      {children}
    </View>
  );
}

function Doodle({ d, size, x, y, turn, u }: { d: string; size: number; x: number; y: number; turn: number; u: number }) {
  return (
    <View {...motion('pop')} style={{ position: 'absolute', left: x * u, top: y * u }}>
      <Svg width={size * u} height={size * u} viewBox="-10 -10 120 120">
        <Path d={d} fill={color.eye} stroke={color.soot} strokeWidth={8} strokeLinejoin="round" transform={`rotate(${turn} 50 50)`} />
      </Svg>
    </View>
  );
}

/** เส้นทางวาดด้วยเมจิก: สีไฮไลต์อยู่ใต้ เส้นหมึกอยู่บน */
const Marker = memo(function Marker({ route }: { route: NonNullable<ReturnType<typeof routeShape>> }) {
  const line = { d: route.d, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <View {...motion('route')} style={{ flex: 1 }}>
      <Svg width="100%" height="100%" viewBox="0 0 1000 1000">
        <Path {...line} stroke={color.ginger} strokeWidth={70} />
        <Path {...line} stroke={color.soot} strokeWidth={22} />
        <Circle cx={route.start.x} cy={route.start.y} r={34} fill={color.fur} stroke={color.soot} strokeWidth={20} />
        <Circle cx={route.end.x} cy={route.end.y} r={44} fill={color.eye} stroke={color.soot} strokeWidth={20} />
      </Svg>
    </View>
  );
});

/** รอบที่ไม่มีเส้นทาง วาดรอยเท้าเดินวนแทน */
function Circling() {
  return (
    <View style={{ flex: 1 }}>
      <Svg width="100%" height="100%" viewBox="0 0 1000 1000">
        {Array.from({ length: 8 }, (_, i) => (
          <Path key={i} d={PAW} fill={i % 2 ? color.ginger : color.soot} transform={`rotate(${i * 45} 500 500) translate(${i % 2 ? 415 : 445} 130) scale(1.5)`} />
        ))}
      </Svg>
    </View>
  );
}

function Note({ label, value, unit, turn, tint, x, y, u }: { label: string; value: string; unit?: string; turn: number; tint: string; x: number; y: number; u: number }) {
  return (
    <Tilt turn={turn} style={{ position: 'absolute', left: x * u, top: y * u }}>
      <View {...motion('pop')}>
        <Scrap wide={248} tall={158} seed={x} tint={tint} u={u}>
          <View style={{ height: 158 * u, alignItems: 'center', justifyContent: 'center' }}>
            <Hand size={30 * u}>{unit ? `${label} ${unit}` : label}</Hand>
            <Text allowFontScaling={false} style={{ fontFamily: font.num, fontSize: (value.length > 8 ? 58 : value.length > 5 ? 66 : 80) * u, lineHeight: 80 * u, color: color.soot }}>{value}</Text>
          </View>
        </Scrap>
      </View>
    </Tilt>
  );
}

/** หน้าสมุดบันทึกวันวิ่ง รูปติดเทป เส้นทางวาดมือ น้องแอบหลังรูป */
export function ScrapbookCard({ run, title, place, date, clock, temp, kcal, photo, pictured, records, width, height }: ComponentProps<Template['Card']>) {
  const route = useMemo(() => (run.distance > 0 ? routeShape(run.points, 1000, 1000, 110) : null), [run]);
  const u = width / 1080;
  const tall = height / u;
  const story = height > width * 1.5;
  const when = inline(date, clock, temp, kcal);
  const heading = title || `ไดอารี่ของ${pet.name}`;
  const n = letters(heading);
  const km = formatKm(run.distance);
  const at = story
    ? { title: 258, photo: 420, frame: 740, map: 1070, side: 450, km: 1190, notes: 1440, words: 1622 }
    : { title: 44, photo: 200, frame: 530, map: 650, side: 400, km: 756, notes: 970, words: 1146 };
  const lines = Array.from({ length: Math.ceil(tall / 54) }, (_, i) => `M0 ${i * 54 + 20}H1080${i < 20 ? `M${i * 54 + 20} 0V${tall}` : ''}`).join('');
  const holes = Array.from({ length: Math.ceil(tall / 90) }, (_, i) => i * 90 + 45);
  return (
    <>
      <Svg width={width} height={height} viewBox={`0 0 1080 ${tall}`} style={StyleSheet.absoluteFill}>
        <Rect width={1080} height={tall} fill={color.padSoft} />
        <Path d={lines} stroke={color.pad} strokeOpacity={0.55} strokeWidth={3} />
        <Path d={holes.map((y) => `M44 ${y}a11 11 0 1 0 0.1 0Z`).join('')} fill={color.soot} />
        <Path d={holes.map((y) => `M-10 ${y - 4}Q34 ${y - 16} 44 ${y + 10}`).join('')} fill="none" stroke={color.ash} strokeWidth={9} strokeLinecap="round" />
      </Svg>
      {pictured && <Buddy face="normal" size={(story ? 430 : 340) * u} style={{ left: (story ? 520 : 570) * u, top: (at.photo - (story ? 268 : 212)) * u }} />}
      <Tilt turn={1.8} style={{ position: 'absolute', left: 116 * u, top: at.photo * u, width: 850 * u, height: at.frame * u }}>
        {/* อยู่ครบตั้งแต่เฟรมแรกของวิดีโอ แอปเอาเฟรมแรกไปเป็นภาพปก */}
        <View {...motion('still')} style={StyleSheet.absoluteFill}>
          <Svg width={(850 + SHADE) * u} height={(at.frame + SHADE) * u} viewBox={`0 0 ${850 + SHADE} ${at.frame + SHADE}`} style={{ position: 'absolute' }}>
            <Rect x={8} y={12} width={850} height={at.frame} fill={color.soot} fillOpacity={0.22} />
            <Rect width={850} height={at.frame} fill={color.fur} />
          </Svg>
          <View {...motion('photo')} style={{ position: 'absolute', left: 24 * u, right: 24 * u, top: 24 * u, bottom: 24 * u, overflow: 'hidden' }}>
            {photo}
            {!pictured && <PawGround width={802 * u} height={(at.frame - 48) * u} />}
          </View>
          {!pictured && <Buddy face="happy" size={at.frame * 0.84 * u} style={{ left: (850 - at.frame * 0.84) * 0.5 * u, top: at.frame * 0.1 * u }} />}
          <Tape u={u} turn={-38} style={{ left: -100 * u, top: -96 * u }} />
          <Tape u={u} turn={42} style={{ right: -98 * u, top: -96 * u }} />
        </View>
      </Tilt>
      <Tilt turn={-2.4} style={{ position: 'absolute', left: 84 * u, top: at.title * u }}>
        <View {...motion('fade')}>
          <Scrap wide={420} tall={124} seed={3} tint={color.eye} u={u} style={{ minWidth: 300 * u, maxWidth: 490 * u, paddingVertical: 15 * u, paddingHorizontal: 28 * u }}>
            <Hand size={(n > 12 ? Math.min(42, 1200 / n) : 52) * u} lines={2}>{heading}</Hand>
          </Scrap>
        </View>
      </Tilt>
      <Tilt turn={-4} style={{ position: 'absolute', right: 40 * u, top: at.map * u }}>
        <View {...motion('pop')}>
          <Scrap wide={at.side} tall={at.side} seed={20} tint={color.fur} u={u}>
            <View style={{ position: 'absolute', left: 26 * u, right: 26 * u, top: 40 * u, bottom: 62 * u, alignItems: 'center' }}>
              <View style={{ height: '100%', aspectRatio: 1 }}>{route ? <Marker route={route} /> : <Circling />}</View>
            </View>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 16 * u, alignItems: 'center' }}>
              <Hand size={32 * u}>{route ? 'เส้นทางวันนี้' : run.period ? `ออกวิ่ง ${run.period.count} รอบ` : 'วนอยู่ตรงนี้แหละ'}</Hand>
            </View>
          </Scrap>
          <Tape u={u} turn={4} style={{ left: (at.side / 2 - 115) * u, top: -112 * u }} />
        </View>
      </Tilt>
      <View {...motion('fade')} style={{ position: 'absolute', left: 84 * u, top: at.km * u }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <View>
            <Svg width="100%" height={80 * u} viewBox="0 0 440 80" preserveAspectRatio="none" style={{ position: 'absolute', left: -14 * u, top: 146 * u }}>
              <Path d="M14 34C130 14 290 22 426 16C300 34 160 40 40 60C180 48 280 50 390 56" fill="none" stroke={color.ginger} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.numItalic, fontSize: [230, 204, 176, 150][km.length - 4] * u, lineHeight: 210 * u, paddingRight: 14 * u, color: color.soot }}>
              {km}
            </Text>
          </View>
          <Hand size={54 * u}>กม.</Hand>
        </View>
      </View>
      <Note label="เวลา" value={formatTime(run.activeMs)} turn={-3} tint={color.eye} x={78} y={at.notes} u={u} />
      <Note label="เพซ" unit="ต่อกิโล" value={formatPace(pace(run.distance, run.activeMs))} turn={2.5} tint={color.pad} x={344} y={at.notes + 8} u={u} />
      <View {...motion('fade')} style={{ position: 'absolute', left: 92 * u, right: 48 * u, top: at.words * u }}>
        {place !== '' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 * u }}>
            <Pin size={44 * u} />
            <Hand size={Math.min(46, 1250 / letters(place)) * u}>{place}</Hand>
          </View>
        )}
        {when !== '' && <View style={{ alignItems: 'flex-start' }}><Hand size={Math.min(38, 1070 / letters(when)) * u}>{when}</Hand></View>}
      </View>
      <Tilt turn={-6} style={{ position: 'absolute', right: 62 * u, top: (at.words + 52) * u }}>
        <View {...motion('pop')}>
          <Hand size={45 * u}>{`เก่งมาก${sound}`}</Hand>
          <Svg width="100%" height={16 * u} viewBox="0 0 300 16" preserveAspectRatio="none">
            <Path d="M6 9C80 2 190 3 292 7" fill="none" stroke={color.ginger} strokeWidth={9} strokeLinecap="round" />
          </Svg>
        </View>
      </Tilt>
      <Medal records={records} u={u * 0.8} style={{ left: 56 * u, top: (at.photo + at.frame - 300) * u }} />
      <Doodle d={STAR} size={76} x={78} y={at.photo + at.frame - 40} turn={-12} u={u} />
      <Doodle d={HEART} size={66} x={960} y={at.photo + at.frame * 0.55} turn={14} u={u} />
      <View style={{ position: 'absolute', left: 40 * u, right: 0, bottom: (story ? 20 : 0) * u }}>
        <Punches distance={run.distance} u={u} />
      </View>
    </>
  );
}
