import { memo, type ComponentType, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Patch } from './Patches';
import { Picture } from './Picture';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace, routeShape, type Point, type Run } from './track';

// ทุกขนาดในไฟล์นี้คิดบนการ์ดกว้าง 1080 แล้วคูณ u ตัวอย่างบนจอกับรูปที่ส่งออกจึงตรงกัน
// แต่ละแบบวางของลงในกรอบ width x height ที่ผู้เรียกเตรียมไว้
type CardProps = { run: Run; title: string; photo: ReactNode; width: number; height: number };

const cat = require('../assets/cat.png');
const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

function describe(run: Run) {
  const day = new Date(run.startedAt);
  return {
    km: formatKm(run.distance),
    time: formatTime(run.activeMs),
    pace: formatPace(pace(run.distance, run.activeMs)),
    date: `${day.getDate()} ${MONTHS[day.getMonth()]} ${day.getFullYear() + 543}`,
  };
}

// สตอรี่มีแถบของแอปทับขอบล่าง จึงยกข้อความขึ้น
const bottomSpace = ({ width, height }: CardProps) => (height > width * 1.5 ? 150 : 56) * (width / 1080);

function Num({ value, unit, size, tint, hero }: { value: string; unit?: string; size: number; tint: string; hero?: true }) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      style={{ fontFamily: hero ? font.numItalic : font.num, fontSize: size, lineHeight: size * 1.2, color: tint }}
    >
      {value}
      {unit && (
        <Text allowFontScaling={false} style={{ fontFamily: font.textBold, fontSize: size * (hero ? 0.25 : 0.4) }}>
          {` ${unit}`}
        </Text>
      )}
    </Text>
  );
}

function Thai({ children, size, tint, bold }: { children: string; size: number; tint: string; bold?: true }) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={bold ? 2 : 1}
      style={{ fontFamily: bold ? font.textBold : font.textMed, fontSize: size, lineHeight: size * 1.5, color: tint }}
    >
      {children}
    </Text>
  );
}

/** หนึ่งรอยต่อหนึ่งกิโลเต็ม เกาะขอบซ้ายขวาระหว่าง 0 ถึง bottom เท่านั้น */
const Smudges = memo(function Smudges({ distance, width, bottom }: { distance: number; width: number; bottom: number }) {
  const u = width / 1080;
  return Array.from({ length: Math.min(21, Math.floor(distance / 1000)) }, (_, i) => {
    const size = (120 + ((i * 53) % 4) * 20) * u;
    // รอยคู่ i, i+1 อยู่คนละขอบ และแต่ละขอบได้ทั้งดำและส้ม
    const pair = Math.floor(i / 2);
    const left = (i + pair) % 2;
    // เศษของอัตราส่วนทองกระจายรอยให้ห่างกันเสมอ ไม่ว่าจะมีกี่รอย
    const top = ((0.1 + left * 0.35 + pair * 0.618) % 1) * (bottom - size);
    return (
      <View key={i} style={{ position: 'absolute', top, [left ? 'left' : 'right']: size * -0.42 }}>
        <Patch index={i} size={size} />
      </View>
    );
  });
});

const COAT = {
  white: 'M0 150C70 70 170 70 250 110C380 20 520 60 600 120C700 60 800 100 860 150C930 60 1020 60 1080 100V1000H0Z',
  ginger: 'M1080 50C1000 0 900 40 880 130C800 170 780 260 810 340C770 400 690 410 650 470C590 540 640 610 610 690C590 780 640 880 620 1000H1080Z',
  soot: 'M-20 120C80 40 190 60 260 100C360 40 470 60 540 110C660 70 800 110 810 210C880 270 860 390 770 410C700 470 590 430 520 440C420 490 330 440 250 450C160 490 70 450 -20 470Z',
};

function Calico(props: CardProps) {
  const { run, title, photo, width, height } = props;
  const u = width / 1080;
  const s = describe(run);
  const coat = 700 * u + bottomSpace(props);
  return (
    <>
      <View style={StyleSheet.absoluteFill}>{photo}</View>
      <Smudges distance={run.distance} width={width} bottom={height - coat + 60 * u} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: coat }}>
        <Svg width={width} height={coat} viewBox={`0 0 1080 ${coat / u}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
          <Path d={COAT.white} fill={color.fur} />
          <Path d={COAT.ginger} fill={color.ginger} />
          <Path d={COAT.soot} fill={color.soot} stroke={color.fur} strokeWidth={18} />
        </Svg>
        <View style={{ position: 'absolute', left: 60 * u, top: 105 * u }}>
          <Num hero value={s.km} unit="กม." size={270 * u} tint={color.fur} />
        </View>
        <View style={{ position: 'absolute', left: 64 * u, top: 490 * u, width: 510 * u }}>
          {title !== '' && <Thai bold size={(title.length > 24 ? 48 : 62) * u} tint={color.soot}>{title}</Thai>}
          <Thai size={36 * u} tint={color.ash}>{s.date}</Thai>
        </View>
        <View style={{ position: 'absolute', left: 690 * u, top: 470 * u }}>
          <Num value={s.time} size={104 * u} tint={color.soot} />
          <Num value={s.pace} unit="/กม." size={104 * u} tint={color.soot} />
        </View>
      </View>
    </>
  );
}

function Polaroid(props: CardProps) {
  const { run, title, photo, width, height } = props;
  const u = width / 1080;
  const s = describe(run);
  const top = (height > width * 1.5 ? 330 : 245) * u;
  const face = 490 * u;
  return (
    <View style={{ flex: 1, backgroundColor: color.fur, paddingTop: top, paddingHorizontal: 64 * u, paddingBottom: bottomSpace(props) }}>
      {/* ใต้ตาแมวอยู่ที่ 59% ของไฟล์รูป ส่วนที่ต่ำกว่านั้นถูกรูปถ่ายบัง */}
      <Picture source={cat} style={{ position: 'absolute', right: 90 * u, top: top - face * 0.59, width: face, height: face }} />
      <View style={{ flex: 1 }}>{photo}</View>
      <Smudges distance={run.distance} width={width} bottom={height * 0.62} />
      <View style={{ paddingTop: 28 * u, paddingHorizontal: 12 * u }}>
        {title !== '' && <Thai bold size={50 * u} tint={color.soot}>{title}</Thai>}
        <Thai size={36 * u} tint={color.ash}>{s.date}</Thai>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Num hero value={s.km} unit="กม." size={200 * u} tint={color.soot} />
          <View style={{ alignItems: 'flex-end' }}>
            <Num value={s.time} size={84 * u} tint={color.soot} />
            <Num value={s.pace} unit="/กม." size={84 * u} tint={color.soot} />
          </View>
        </View>
      </View>
    </View>
  );
}

const Route = memo(function Route({ points, u }: { points: Point[]; u: number }) {
  const route = routeShape(points, 1000, 1000, 140);
  if (!route) {
    // ไม่มีเส้นทาง ให้แมวโผล่จากหลังแถบสีดำแทน ไม่บังหน้าคนกลางรูป
    return <Picture source={cat} style={{ position: 'absolute', right: 40 * u, bottom: -125 * u, width: 560 * u, height: 560 * u }} />;
  }
  const line = { d: route.d, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1000 1000">
      <Path {...line} stroke={color.fur} strokeWidth={38} />
      <Path {...line} stroke={color.ginger} strokeWidth={20} />
      <Circle cx={route.start.x} cy={route.start.y} r={24} fill={color.fur} stroke={color.soot} strokeWidth={10} />
      <Circle cx={route.end.x} cy={route.end.y} r={30} fill={color.eye} stroke={color.soot} strokeWidth={12} />
    </Svg>
  );
});

function RouteCard(props: CardProps) {
  const { run, title, photo, width, height } = props;
  const u = width / 1080;
  const s = describe(run);
  return (
    <>
      <View style={StyleSheet.absoluteFill}>{photo}</View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `${color.soot}73` }]} />
      <Smudges distance={run.distance} width={width} bottom={height * 0.62} />
      <View style={{ flex: 1 }}>
        <Route points={run.points} u={u} />
      </View>
      <View style={{ backgroundColor: color.soot, paddingHorizontal: 60 * u, paddingBottom: bottomSpace(props) }}>
        <Svg width={width} height={92 * u} viewBox="0 0 1080 92" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: -90 * u }}>
          <Path d="M0 50C90 0 230 -10 330 40C450 0 560 10 640 60C760 10 880 -10 960 30C1010 20 1050 30 1080 50V92H0Z" fill={color.soot} />
        </Svg>
        {title !== '' && <Thai bold size={50 * u} tint={color.fur}>{title}</Thai>}
        <Thai size={36 * u} tint={color.pad}>{s.date}</Thai>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Num value={s.km} unit="กม." size={106 * u} tint={color.ginger} />
          <Num value={s.time} size={106 * u} tint={color.fur} />
          <Num value={s.pace} unit="/กม." size={106 * u} tint={color.fur} />
        </View>
      </View>
    </>
  );
}

function Plain(props: CardProps) {
  const { run, title, photo, width, height } = props;
  const u = width / 1080;
  const s = describe(run);
  return (
    <>
      <View style={StyleSheet.absoluteFill}>{photo}</View>
      <Smudges distance={run.distance} width={width} bottom={height * 0.7} />
      <View
        style={{
          position: 'absolute',
          left: 48 * u,
          right: 48 * u,
          bottom: bottomSpace(props),
          flexDirection: 'row',
          alignItems: 'center',
          gap: 28 * u,
          padding: 28 * u,
          borderRadius: 48 * u,
          backgroundColor: `${color.soot}CC`,
        }}
      >
        <View style={{ width: 132 * u, height: 132 * u, borderRadius: 66 * u, backgroundColor: color.fur, alignItems: 'center', justifyContent: 'center' }}>
          <Picture source={cat} style={{ width: 150 * u, height: 150 * u }} />
        </View>
        <View style={{ flex: 1 }}>
          {title !== '' && <Thai bold size={40 * u} tint={color.fur}>{title}</Thai>}
          <View style={{ flexDirection: 'row', gap: 36 * u }}>
            <Num value={s.km} unit="กม." size={82 * u} tint={color.fur} />
            <Num value={s.time} size={82 * u} tint={color.fur} />
            <Num value={s.pace} unit="/กม." size={82 * u} tint={color.fur} />
          </View>
          <Thai size={30 * u} tint={color.pad}>{s.date}</Thai>
        </View>
      </View>
    </>
  );
}

export type Template = { name: string; Card: ComponentType<CardProps> };

export const TEMPLATES: Template[] = [
  { name: 'สามสี', Card: Calico },
  { name: 'โพลารอยด์', Card: Polaroid },
  { name: 'เส้นทาง', Card: RouteCard },
  { name: 'เรียบ', Card: Plain },
];
