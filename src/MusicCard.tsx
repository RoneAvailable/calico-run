import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { inline, letters, squeeze } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { Buddy, PAW, PawGround } from './PaperBits';
import { Patch } from './Patches';
import { pet } from './pets';
import { Picture } from './Picture';
import { Pin } from './Pin';
import type { Template } from './templates';
import { color, font } from './theme';
import { Ink } from './TicketCard';
import { formatKm, formatPace, formatTime, pace } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx
const WIDE = 900; // ตัวเครื่อง
const INNER = 760; // ปกกับแถบเวลา
const EAR = 150; // หูสูงเหนือเครื่อง
const DOG = pet.kind === 'dog';

/** ตัวเครื่องเป็นหัวน้อง: แมวหูตั้งต่อกับเครื่อง หมาหูพับแปะทับมุม */
const shell = (tall: number) =>
  DOG
    ? `M100 6H800Q894 6 894 100V${tall - 86}Q894 ${tall - 6} 814 ${tall - 6}H86Q6 ${tall - 6} 6 ${tall - 86}V100Q6 6 100 6Z`
    : `M6 110L34 -106Q40 -144 74 -122L262 6H638L826 -122Q860 -144 866 -106L894 110V${tall - 86}Q894 ${tall - 6} 814 ${tall - 6}H86Q6 ${tall - 6} 6 ${tall - 86}Z`;
const COAT = ['M6 110L34 -106Q40 -144 74 -122L262 6Q258 96 176 104Q150 190 6 196Z', 'M894 110L866 -106Q860 -144 826 -122L638 6Q650 70 716 84Q730 176 894 182Z'];
const INSIDE = ['M52 52L70 -70L176 4Q92 20 52 52Z', 'M848 52L830 -70L724 4Q808 20 848 52Z'];
const FLAPS = ['M150 -26Q-20 -74 -44 110Q-52 262 24 268Q92 250 116 122Q136 60 150 -26Z', 'M750 -26Q920 -74 944 110Q952 262 876 268Q808 250 784 122Q764 60 750 -26Z'];

/** ป้ายหัวมน ซ้อนสองชั้นแทน borderWidth เพราะ html2canvas วาดขอบทีละด้าน */
function Pill({ back, u, style, children }: { back: string; u: number; style: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <View {...motion('pop')} style={[{ position: 'absolute', padding: 8 * u, borderRadius: 90 * u, backgroundColor: color.soot }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 * u, paddingLeft: 30 * u, paddingRight: 32 * u, borderRadius: 82 * u, backgroundColor: back }}>{children}</View>
    </View>
  );
}

function Icon({ d, size, u, solid }: { d: string; size: number; u: number; solid?: true }) {
  return (
    <Svg width={size * u} height={size * u} viewBox="0 0 100 100">
      <Path d={d} fill={solid ? color.soot : 'none'} stroke={color.soot} strokeWidth={solid ? 10 : 9} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** แถบเวลา น้องเดินมาถึงปลายเพลง ทิ้งรอยเท้าไว้กิโลเต็มละหนึ่งรอย */
function Bar({ distance, u }: { distance: number; u: number }) {
  const steps = Math.min(21, Math.floor(distance / 1000));
  return (
    <View style={{ width: INNER * u, height: 90 * u }}>
      <Svg width={INNER * u} height={90 * u} viewBox={`0 0 ${INNER} 90`}>
        <Rect x={4} y={52} width={INNER - 8} height={24} rx={12} fill={color.ginger} stroke={color.soot} strokeWidth={7} />
        {Array.from({ length: steps }, (_, i) => (
          <Path key={i} d={PAW} fill={color.soot} transform={`translate(${((i + 0.5) * (INNER - 110)) / steps - 17} ${i % 2 ? 0 : 12}) rotate(90 17 17) scale(0.34)`} />
        ))}
      </Svg>
      <View {...motion('pop')} style={{ position: 'absolute', right: -34 * u, top: -6 * u }}>
        <Picture source={pet.face!} style={{ width: 128 * u, height: 128 * u }} />
      </View>
    </View>
  );
}

/** เครื่องเล่นเพลงหน้าน้อง รูปเป็นปก ชื่อเป็นชื่อเพลง ปุ่มเล่นเป็นอุ้งเท้า */
export function MusicCard({ run, title, place, date, clock, temp, kcal, photo, pictured, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  const story = height > width * 1.5;
  const when = inline(date, clock, temp, kcal);
  const km = formatKm(run.distance);
  const big = 132 * squeeze(km); // ป้ายยาวกว่านี้บังปากน้องบนปก
  const song = title || `วิ่งไปกับ${pet.name}`;
  const top = story ? 330 : 164;
  const cover = story ? { wide: 700, tall: 700 } : { wide: INNER, tall: 470 };
  const cute = cover.tall * 0.8; // น้องบนปกที่ยังไม่มีรูป
  const play = story ? 180 : 156;
  const tall = height / u - top - (story ? 130 : 40);
  return (
    <>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color.ginger }]} />
      {[[720, story ? 60 : -120, 520, 1], [-210, story ? 700 : 420, 430, 3], [700, story ? 1500 : 980, 560, 5]].map(([x, y, size, index]) => (
        <View key={y} {...motion('pop')} style={{ position: 'absolute', left: x * u, top: y * u }}>
          <Patch index={index} size={size * u} />
        </View>
      ))}
      {/* อยู่ครบตั้งแต่เฟรมแรกของวิดีโอ แอปเอาเฟรมแรกไปเป็นภาพปก */}
      <View {...motion('still')} style={{ position: 'absolute', left: 90 * u, top: top * u, width: WIDE * u, height: tall * u, alignItems: 'center' }}>
        <Svg width={(WIDE + 120) * u} height={(tall + EAR + 20) * u} viewBox={`-60 ${-EAR} ${WIDE + 120} ${tall + EAR + 20}`} style={{ position: 'absolute', left: -60 * u, top: -EAR * u }}>
          <Path d={shell(tall)} fill={color.soot} transform="translate(0 14)" />
          <Path d={shell(tall)} fill={color.fur} />
          {!DOG && COAT.map((d, i) => <Path key={d} d={d} fill={pet.palette.patch[1 - i]} />)}
          {!DOG && INSIDE.map((d) => <Path key={d} d={d} fill={color.pad} />)}
          <Path d={shell(tall)} fill="none" stroke={color.soot} strokeWidth={12} strokeLinejoin="round" />
          {DOG && FLAPS.map((d) => <Path key={d} d={d} fill={pet.palette.patch[0]} stroke={color.soot} strokeWidth={12} strokeLinejoin="round" />)}
        </Svg>
        <View style={{ height: 112 * u, paddingTop: 14 * u, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={32 * u} face={font.textBold}>กำลังวิ่งอยู่ในหัว</Ink>
          {when !== '' && <Ink size={Math.min(26, 820 / letters(when)) * u} tint={color.ash}>{when}</Ink>}
        </View>
        <View style={{ width: cover.wide * u, height: cover.tall * u }}>
          {/* หดเข้ามาใต้กรอบ ไม่งั้นขอบรูปแลบออกนอกเส้น */}
          <View {...motion('photo')} style={{ position: 'absolute', left: 5 * u, right: 5 * u, top: 5 * u, bottom: 5 * u, borderRadius: 26 * u, overflow: 'hidden' }}>
            {photo}
            {!pictured && <PawGround width={cover.wide * u} height={cover.tall * u} />}
          </View>
          {/* กรอบต้องมีป้ายของตัวเอง ไม่งั้นในวิดีโออยู่ใต้รูป */}
          <View {...motion('still')} style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" viewBox={`0 0 ${cover.wide} ${cover.tall}`}>
              <Rect x={5} y={5} width={cover.wide - 10} height={cover.tall - 10} rx={27} fill="none" stroke={color.soot} strokeWidth={10} />
            </Svg>
          </View>
          {!pictured && <Buddy face="love" size={cute * u} style={{ left: ((cover.wide - cute) / 2 + 14) * u, top: cover.tall * 0.1 * u }} />}
          <Pill u={u} back={color.eye} style={{ left: -44 * u, bottom: 26 * u }}>
            <Text {...motion('count')} allowFontScaling={false} style={{ fontFamily: font.numItalic, fontSize: big * u, lineHeight: big * 1.06 * u, paddingRight: 8 * u, color: color.soot }}>
              {km}
            </Text>
            <Ink size={40 * u} face={font.textBold}>กม.</Ink>
          </Pill>
          <Pill u={u} back={color.fur} style={{ right: -44 * u, top: 34 * u }}>
            <Text allowFontScaling={false} style={{ fontFamily: font.num, fontSize: 66 * u, lineHeight: 80 * u, color: color.soot }}>
              {formatPace(pace(run.distance, run.activeMs))}
            </Text>
            <Ink size={30 * u} face={font.textBold}>/กม.</Ink>
          </Pill>
          {/* ข้างแก้มน้อง ยื่นพ้นขอบปกเหมือนป้ายอื่น */}
          <Medal records={records} u={u * 0.7} style={{ right: (story ? -70 : -44) * u, bottom: 8 * u }} />
        </View>
        <View style={{ width: INNER * u, flex: 1, justifyContent: 'space-evenly' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 * u }}>
            <View {...motion('fade')} style={{ flex: 1 }}>
              <Ink size={Math.max(42, Math.min(60, 1140 / letters(song))) * u} face={font.textBold} lines={2}>{song}</Ink>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 * u }}>
                {place !== '' && <Pin size={36 * u} />}
                <Ink size={Math.min(38, 1060 / letters(place || pet.name)) * u} tint={color.ash}>{place || pet.name}</Ink>
              </View>
            </View>
          </View>
          <View>
            <Bar distance={run.distance} u={u} />
            <View {...motion('fade')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Ink size={40 * u} face={font.num} tint={color.ash}>0:00</Ink>
              <Ink size={64 * u} face={font.num}>{formatTime(run.activeMs)}</Ink>
            </View>
          </View>
          <View {...motion('fade')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Icon u={u} size={64} d="M8 28H24C46 28 54 72 76 72H90M8 72H24C46 72 54 28 76 28H90M78 14L92 28L78 42M78 58L92 72L78 86" />
            <Icon u={u} size={84} solid d="M84 20V80L36 50ZM20 20V80" />
            <Svg width={play * u} height={play * u} viewBox="0 0 180 180">
              <Circle cx={90} cy={96} r={82} fill={color.soot} />
              <Circle cx={90} cy={86} r={80} fill={color.ginger} stroke={color.soot} strokeWidth={9} />
              <Path d={PAW} fill={color.soot} transform="translate(37 30) scale(1.06)" />
            </Svg>
            <Icon u={u} size={84} solid d="M16 20V80L64 50ZM80 20V80" />
            <Icon u={u} size={64} d="M12 46V38Q12 24 28 24H84M70 8L86 24L70 40M88 54V62Q88 76 72 76H16M30 60L14 76L30 92" />
          </View>
        </View>
      </View>
    </>
  );
}
