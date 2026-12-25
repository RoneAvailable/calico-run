import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { inline, letters } from './cardDetails';
import { Medal } from './Medal';
import { motion } from './motion';
import { pet } from './pets';
import { Picture } from './Picture';
import { halo, RouteLine } from './RouteLine';
import type { Template } from './templates';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace, type Run } from './track';

// ทุกขนาดคิดบนการ์ดกว้าง 1080 แล้วคูณ u เหมือน templates.tsx

/** ตัวหนังสือขาวบรรทัดเดียว ไม่จำกัดบรรทัด เพราะกรอบที่ตัดข้อความจะตัดเงากับเส้นขอบไปด้วย ผู้เรียกต้องย่อให้พอเอง */
export function White({ children, size, face = font.textMed, tint = color.fur, edge }: { children: string; size: number; face?: string; tint?: string; edge: object }) {
  return (
    <Text allowFontScaling={false} style={[{ fontFamily: face, fontSize: size, lineHeight: size * 1.5, color: tint }, { whiteSpace: 'nowrap' } as object, edge]}>
      {children}
    </Text>
  );
}

/** ระยะ เพซ เวลา ซ้อนกันตรงกลาง · edge คือเงาหรือเส้นขอบที่ทำให้อ่านออกบนรูป ตามขนาดตัวหนังสือ */
export function FactStack({ run, u, size = 1, edge }: { run: Run; u: number; size?: number; edge(tall: number): object }) {
  const facts = [
    ['ระยะ', formatKm(run.distance), 'กม.', 200],
    ['เพซ', formatPace(pace(run.distance, run.activeMs)), '/กม.', 132],
    ['เวลา', formatTime(run.activeMs), '', 132],
  ] as const;
  return facts.map(([label, value, unit, tall], i) => (
    <View key={label} {...motion('fade')} style={{ alignItems: 'center', marginTop: i ? 24 * size * u : 0 }}>
      <White size={38 * size * u} face={font.textBold} edge={edge(38 * size)}>{label}</White>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 * size * u, marginTop: -12 * size * u }}>
        <Text
          {...(!i && motion('count'))}
          allowFontScaling={false}
          style={[{ fontFamily: font.num, fontSize: tall * size * u, lineHeight: tall * 0.98 * size * u, color: color.fur }, edge(tall * size)]}
        >
          {value}
        </Text>
        {unit !== '' && <White size={tall * 0.27 * size * u} face={font.textBold} edge={edge(tall * 0.27 * size)}>{unit}</White>}
      </View>
    </View>
  ));
}

/** เส้นทางสีขาวกลางรูป กับตัวเลขสามบรรทัด */
export function ClearLineCard({ run, title, place, date, clock, temp, kcal, photo, pictured, records, width, height }: ComponentProps<Template['Card']>) {
  const u = width / 1080;
  // สตอรี่มีแถบของแอปทับขอบบนกับขอบล่าง
  const story = height > width * 1.5;
  const [top, bottom] = story ? [256, 164] : [48, 44];
  const size = story ? 1 : 0.84;
  const when = inline(date, clock, temp, kcal);
  const words = (title ? 88 : 0) + (place ? 58 : 0) + (when ? 54 : 0);
  const facts = 650 * size;
  const mark = 92;
  const edge = halo(u);
  const tall = height / u;
  const hill = bottom - 20;
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>{photo}</View>
      <View {...motion('still')} style={StyleSheet.absoluteFill}>
        {pictured ? (
          <Svg width={width} height={height}>
            <Defs>
              {/* เข้มสุดหลังตัวหนังสือ ขอบรูปยังสดใส */}
              <RadialGradient id="clear-shade" cx="0.5" cy="0.56" r="0.62">
                <Stop offset="0" stopColor={color.soot} stopOpacity={0.58} />
                <Stop offset="0.55" stopColor={color.soot} stopOpacity={0.46} />
                <Stop offset="1" stopColor={color.soot} stopOpacity={0.28} />
              </RadialGradient>
            </Defs>
            <Rect width={width} height={height} fill="url(#clear-shade)" />
          </Svg>
        ) : (
          // เอาเงาสำหรับรูปไปทับสีสดของน้องแล้วสีจะขุ่น ไม่มีรูปจึงใช้สีเข้มของน้องเป็นพื้น สีสดเป็นเนินข้างล่าง
          <Svg width={width} height={height} viewBox={`0 0 1080 ${tall}`}>
            <Rect width={1080} height={tall} fill={pet.palette.deep ?? pet.palette.patch[1]} />
            <Path d={`M0 ${tall - hill - 250}C210 ${tall - hill - 210} 270 ${tall - hill} 540 ${tall - hill}S870 ${tall - hill - 210} 1080 ${tall - hill - 250}V${tall}H0Z`} fill={color.ginger} />
          </Svg>
        )}
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: top * u, bottom: bottom * u, alignItems: 'center' }}>
        <View {...motion('fade')} style={{ height: words * u, alignItems: 'center' }}>
          {title !== '' && <White size={Math.min(58, 1500 / letters(title)) * u} face={font.textBold} edge={edge}>{title}</White>}
          {place !== '' && <White size={Math.min(38, 1500 / letters(place)) * u} edge={edge}>{place}</White>}
          {when !== '' && <White size={34 * u} edge={edge}>{when}</White>}
        </View>
        <RouteLine run={run} width={920} height={height / u - top - bottom - words - facts - mark} u={u} look="white" bold={1.2} />
        <View style={{ height: facts * u, alignItems: 'center' }}>
          <FactStack run={run} u={u} size={size} edge={() => edge} />
        </View>
        {/* ข้างเพซกับเวลา แถวระยะเกินร้อยกิโลกว้างมาถึงตรงนี้ */}
        <Medal records={records} u={u} style={{ left: 36 * u, bottom: (mark + 14) * u }} />
        <View {...motion('pop')} style={{ height: mark * u, flexDirection: 'row', alignItems: 'center', gap: 14 * u }}>
          <View style={{ width: 80 * u, height: 80 * u, borderRadius: 40 * u, backgroundColor: color.fur, alignItems: 'center', justifyContent: 'center' }}>
            <Picture source={pet.face!} style={{ width: 88 * u, height: 88 * u }} />
          </View>
          <White size={36 * u} face={font.textBold} edge={edge}>{`${pet.name}พาวิ่ง`}</White>
        </View>
      </View>
    </>
  );
}
