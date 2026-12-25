import { memo, type ComponentType, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { BibCard } from './BibCard';
import { CalendarCard } from './CalendarCard';
import { inline, letters, squeeze } from './cardDetails';
import { ChristmasCard } from './ChristmasCard';
import { ClearLineCard, FactStack } from './ClearLineCard';
import { FoodCard } from './FoodCard';
import { CornerMedal, Medal } from './Medal';
import { motion } from './motion';
import { MusicCard } from './MusicCard';
import { NeonCard } from './NeonCard';
import { NewYearCard } from './NewYearCard';
import { NewspaperCard } from './NewspaperCard';
import { Patch } from './Patches';
import { PawMapCard } from './PawMapCard';
import { pet } from './pets';
import { Picture } from './Picture';
import { Pin } from './Pin';
import { PostcardCard } from './PostcardCard';
import { ReceiptCard } from './ReceiptCard';
import type { RecordKind } from './records';
import { RouteLine } from './RouteLine';
import { ScrapbookCard } from './ScrapbookCard';
import { SignCard } from './SignCard';
import { SkyCard } from './SkyCard';
import { StickerLayer, type Hands, type Pasted } from './StickerLayer';
import { StripCard } from './StripCard';
import { color, font } from './theme';
import { TicketCard } from './TicketCard';
import { formatKm, formatPace, formatTime, hasRoute, pace, routeShape, type Point, type Run } from './track';
import { WindowCard } from './WindowCard';

// ทุกขนาดในไฟล์นี้คิดบนการ์ดกว้าง 1080 แล้วคูณ u ตัวอย่างบนจอกับรูปที่ส่งออกจึงตรงกัน
// แต่ละแบบวางของลงในกรอบ width x height ที่ผู้เรียกเตรียมไว้
// date, clock, temp มาจาก cardDetails.ts เป็น '' เมื่อไม่ให้แสดง
type CardProps = {
  run: Run;
  title: string;
  place: string;
  date: string;
  clock: string;
  temp: string;
  kcal: string;
  photo: ReactNode;
  pictured: boolean; // ใส่รูปแล้ว ถ้ายัง photo เป็นพื้นสีเปล่า
  width: number;
  height: number;
  records: RecordKind[]; // สถิติที่รอบนี้ทำลายและให้ติดตราไว้ ปกติว่าง
  layout?: Pasted;
  hands?: Hands;
};

const face = pet.face!;

function describe(run: Run) {
  return {
    km: formatKm(run.distance),
    time: formatTime(run.activeMs),
    pace: formatPace(pace(run.distance, run.activeMs)),
  };
}

// สตอรี่มีแถบของแอปทับขอบล่าง จึงยกข้อความขึ้น
const bottomSpace = ({ width, height }: CardProps) => (height > width * 1.5 ? 150 : 56) * (width / 1080);

// หน่วยแยกออกจากตัวเลข เพราะวิดีโอนับเลขระยะทางขึ้นโดยแก้ข้อความทั้งชิ้น
function Num({ value, unit, size: full, tint, hero, count }: { value: string; unit?: string; size: number; tint: string; hero?: true; count?: true }) {
  const size = full * squeeze(value);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
      <Text
        {...(count && motion('count'))}
        allowFontScaling={false}
        numberOfLines={1}
        style={{ fontFamily: hero ? font.numItalic : font.num, fontSize: size, lineHeight: size * 1.2, paddingRight: size * 0.07, color: tint }}
      >
        {value}
      </Text>
      {unit && (
        <Text allowFontScaling={false} style={{ fontFamily: font.textBold, fontSize: size * (hero ? 0.25 : 0.4), color: tint }}>
          {unit}
        </Text>
      )}
    </View>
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

/** วันที่ เวลา อุณหภูมิในบรรทัดเดียว ปิดหมดแล้วไม่เหลือบรรทัดว่าง */
function When({ date, clock, temp, kcal, size, tint }: Pick<CardProps, 'date' | 'clock' | 'temp' | 'kcal'> & { size: number; tint: string }) {
  const text = inline(date, clock, temp, kcal);
  return text !== '' && <Thai size={size} tint={tint}>{text}</Thai>;
}

function Where({ place, size, tint }: { place: string; size: number; tint: string }) {
  return (
    place !== '' && (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }}>
        <Pin size={size * 1.15} />
        <View style={{ flexShrink: 1 }}>
          <Thai size={size} tint={tint}>{place}</Thai>
        </View>
      </View>
    )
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
      <View key={i} {...motion('pop')} style={{ position: 'absolute', top, [left ? 'left' : 'right']: size * -0.42 }}>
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
  const { run, title, place, date, clock, temp, kcal, photo, width, height } = props;
  const u = width / 1080;
  const s = describe(run);
  // ไม่มีอะไรอยู่ทางซ้ายแล้ว ให้เวลากับเพซเรียงแถวเดียวแทนการเหลือที่ว่าง
  const bare = title + date + clock + temp + kcal === '';
  const lift = bare ? 85 : 0;
  const coat = ((place ? 770 : 700) - lift) * u + bottomSpace(props);
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>{photo}</View>
      <Smudges distance={run.distance} width={width} bottom={height - coat + 60 * u} />
      <CornerMedal records={props.records} width={width} height={height} />
      <View {...motion('rise')} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: coat }}>
        <Svg width={width} height={coat} viewBox={`0 0 1080 ${coat / u}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
          <Path d={COAT.white} fill={color.fur} />
          <Path d={COAT.ginger} fill={color.ginger} />
          <Path d={COAT.soot} fill={color.soot} stroke={color.fur} strokeWidth={18} />
        </Svg>
        <View {...motion('fade')} style={{ position: 'absolute', left: 60 * u, top: 105 * u }}>
          <Num hero count value={s.km} unit="กม." size={270 * u} tint={color.fur} />
        </View>
        <View {...motion('fade')} style={{ position: 'absolute', left: 64 * u, top: 490 * u, width: 510 * u }}>
          {/* เกิน 14 ตัวจะขึ้นสองบรรทัด ต้องย่อก่อน ไม่งั้นดันวันเวลาลงไปทับสถานที่ */}
          {title !== '' && <Thai bold size={(letters(title) > 14 ? 48 : 62) * u} tint={color.soot}>{title}</Thai>}
          {/* ครบทุกอันยาวกว่ากรอบของชื่อนิดเดียว ยังไม่ถึงตัวเลขทางขวา */}
          <View style={{ marginRight: -90 * u }}>
            <When date={date} clock={clock} temp={temp} kcal={kcal} size={(kcal ? 25 : 36) * u} tint={color.ash} />
          </View>
        </View>
        <View {...motion('fade')} style={[{ position: 'absolute', left: 690 * u, top: 470 * u }, bare && { left: 64 * u, right: 64 * u, top: 490 * u, flexDirection: 'row', justifyContent: 'space-between' }]}>
          <Num value={s.time} size={104 * u} tint={color.soot} />
          <Num value={s.pace} unit="/กม." size={104 * u} tint={color.soot} />
        </View>
        <View {...motion('fade')} style={{ position: 'absolute', left: 64 * u, right: 64 * u, top: (705 - lift) * u }}>
          <Where place={place} size={42 * u} tint={color.soot} />
        </View>
      </View>
    </>
  );
}

function Polaroid(props: CardProps) {
  const { run, title, place, date, clock, temp, kcal, photo, width, height } = props;
  const u = width / 1080;
  const s = describe(run);
  const top = (height > width * 1.5 ? 330 : 245) * u;
  const head = 490 * u;
  return (
    <View style={{ flex: 1, paddingTop: top, paddingHorizontal: 64 * u, paddingBottom: bottomSpace(props) }}>
      {/* ใต้ตาแมวอยู่ที่ 59% ของไฟล์รูป ส่วนที่ต่ำกว่านั้นถูกรูปถ่ายบัง */}
      <View {...motion('pop')} style={{ position: 'absolute', right: 90 * u, top: top - head * 0.59 }}>
        <Picture source={face} style={{ width: head, height: head }} />
      </View>
      <View {...motion('photo')} style={{ flex: 1 }}>{photo}</View>
      <Smudges distance={run.distance} width={width} bottom={height * 0.62} />
      <CornerMedal records={props.records} width={width} height={height} />
      <View {...motion('fade')} style={{ paddingTop: 28 * u, paddingHorizontal: 12 * u }}>
        {title !== '' && <Thai bold size={50 * u} tint={color.soot}>{title}</Thai>}
        <Where place={place} size={40 * u} tint={color.soot} />
        <When date={date} clock={clock} temp={temp} kcal={kcal} size={36 * u} tint={color.ash} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Num hero count value={s.km} unit="กม." size={200 * u} tint={color.soot} />
          <View style={{ alignItems: 'flex-end' }}>
            <Num value={s.time} size={84 * u} tint={color.soot} />
            <Num value={s.pace} unit="/กม." size={84 * u} tint={color.soot} />
          </View>
        </View>
      </View>
    </View>
  );
}

const Route = memo(function Route({ points, u, bold = 1 }: { points: Point[]; u: number; bold?: number }) {
  const route = routeShape(points, 1000, 1000, 140);
  if (!route) {
    // ไม่มีเส้นทาง ให้แมวโผล่จากหลังแถบสีดำแทน ไม่บังหน้าคนกลางรูป
    return (
      <View {...motion('pop')} style={{ position: 'absolute', right: 40 * u, bottom: -125 * u }}>
        <Picture source={face} style={{ width: 560 * u, height: 560 * u }} />
      </View>
    );
  }
  const line = { d: route.d, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <View {...motion('route')} style={{ flex: 1 }}>
      <Svg width="100%" height="100%" viewBox="0 0 1000 1000">
        <Path {...line} stroke={color.fur} strokeWidth={38 * bold} />
        <Path {...line} stroke={color.ginger} strokeWidth={20 * bold} />
        <Circle cx={route.start.x} cy={route.start.y} r={24 * bold} fill={color.fur} stroke={color.soot} strokeWidth={10 * bold} />
        <Circle cx={route.end.x} cy={route.end.y} r={30 * bold} fill={color.eye} stroke={color.soot} strokeWidth={12 * bold} />
      </Svg>
    </View>
  );
});

function RouteCard(props: CardProps) {
  const { run, title, place, date, clock, temp, kcal, photo, width, height } = props;
  const u = width / 1080;
  const s = describe(run);
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>{photo}</View>
      <View {...motion('still')} style={[StyleSheet.absoluteFill, { backgroundColor: `${color.soot}73` }]} />
      <Smudges distance={run.distance} width={width} bottom={height * 0.62} />
      <View style={{ flex: 1 }}>
        <Route points={run.points} u={u} />
        {/* เส้นทางกว้างถึงมุมบน มุมล่างซ้ายเหนือแถบดำว่างกว่า */}
        <Medal records={props.records} u={u} style={{ left: 30 * u, bottom: 84 * u }} />
      </View>
      <View {...motion('rise')} style={{ backgroundColor: color.soot, paddingHorizontal: 60 * u, paddingBottom: bottomSpace(props) }}>
        <Svg width={width} height={92 * u} viewBox="0 0 1080 92" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: -90 * u }}>
          <Path d="M0 50C90 0 230 -10 330 40C450 0 560 10 640 60C760 10 880 -10 960 30C1010 20 1050 30 1080 50V92H0Z" fill={color.soot} />
        </Svg>
        {title !== '' && <Thai bold size={50 * u} tint={color.fur}>{title}</Thai>}
        <Where place={place} size={40 * u} tint={color.fur} />
        <When date={date} clock={clock} temp={temp} kcal={kcal} size={36 * u} tint={color.pad} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Num count value={s.km} unit="กม." size={106 * u} tint={color.ginger} />
          <Num value={s.time} size={106 * u} tint={color.fur} />
          <Num value={s.pace} unit="/กม." size={106 * u} tint={color.fur} />
        </View>
      </View>
    </>
  );
}

function Plain(props: CardProps) {
  const { run, title, place, date, clock, temp, kcal, photo, width, height } = props;
  const u = width / 1080;
  const s = describe(run);
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>{photo}</View>
      <Smudges distance={run.distance} width={width} bottom={height * 0.7} />
      <CornerMedal records={props.records} width={width} height={height} />
      <View
        {...motion('rise')}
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
          <Picture source={face} style={{ width: 150 * u, height: 150 * u }} />
        </View>
        <View style={{ flex: 1 }}>
          {title !== '' && <Thai bold size={40 * u} tint={color.fur}>{title}</Thai>}
          <Where place={place} size={34 * u} tint={color.fur} />
          <View style={{ flexDirection: 'row', gap: 36 * u }}>
            <Num count value={s.km} unit="กม." size={82 * u} tint={color.fur} />
            <Num value={s.time} size={82 * u} tint={color.fur} />
            <Num value={s.pace} unit="/กม." size={82 * u} tint={color.fur} />
          </View>
          <When date={date} clock={clock} temp={temp} kcal={kcal} size={30 * u} tint={color.pad} />
        </View>
      </View>
    </>
  );
}

function Label({ u, back, children }: { u: number; back: string; children: ReactNode }) {
  return (
    <View
      {...motion('pop')}
      style={{ maxWidth: 1000 * u, paddingHorizontal: 34 * u, paddingVertical: 8 * u, borderRadius: 70 * u, borderWidth: 6 * u, borderColor: color.soot, backgroundColor: back }}
    >
      {children}
    </View>
  );
}

function StickerCard({ run, title, place, date, clock, temp, kcal, photo, width, height, records, layout, hands }: CardProps) {
  const u = width / 1080;
  const s = describe(run);
  const route = layout?.stickers.find(({ kind }) => kind === 'route');
  const look = route && 'line' in route && route.line;
  return (
    <>
      <View {...motion('photo')} style={StyleSheet.absoluteFill}>{photo}</View>
      <StickerLayer
        width={width}
        height={height}
        layout={layout}
        hands={hands}
        km={s.km}
        facts={{
          route: hasRoute(run) && (
            <View {...motion('pop')} style={{ width: 400 * u, height: 400 * u }}>
              {look ? <RouteLine run={run} width={400} height={400} u={u} look={look} bold={0.8} /> : <Route points={run.points} u={u} bold={1.8} />}
            </View>
          ),
          distance: (
            <View {...motion('pop')} style={{ paddingLeft: 80 * u, paddingRight: 130 * u, paddingVertical: 34 * u }}>
              <Svg width="100%" height="100%" viewBox="0 0 640 360" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
                <Path
                  d="M400 90C410 30 500 0 550 40C610 40 640 110 610 160C640 220 600 270 550 260L400 200Z"
                  fill={color.ginger}
                  stroke={color.fur}
                  strokeWidth={14}
                />
                <Path
                  d="M50 120C50 50 130 20 200 45C260 5 360 10 410 50C490 40 550 90 535 150C590 190 580 280 510 290C470 345 380 350 320 325C250 355 150 350 115 305C50 300 10 240 30 190C10 160 25 130 50 120Z"
                  fill={color.soot}
                  stroke={color.fur}
                  strokeWidth={14}
                />
              </Svg>
              <Num hero count value={s.km} unit="กม." size={230 * u} tint={color.fur} />
            </View>
          ),
          title: title !== '' && (
            <Label u={u} back={color.soot}>
              <Thai bold size={(title.length > 24 ? 46 : 60) * u} tint={color.fur}>{title}</Thai>
            </Label>
          ),
          place: place !== '' && (
            <Label u={u} back={color.fur}>
              <Where place={place} size={44 * u} tint={color.soot} />
            </Label>
          ),
          time: (
            <Label u={u} back={color.ginger}>
              <Num value={s.time} size={84 * u} tint={color.soot} />
            </Label>
          ),
          pace: (
            <Label u={u} back={color.eye}>
              <Num value={s.pace} unit="/กม." size={84 * u} tint={color.soot} />
            </Label>
          ),
          stack: (
            <View style={{ alignItems: 'center', paddingHorizontal: 20 * u, paddingBottom: 12 * u }}>
              <FactStack run={run} u={u} size={0.9} edge={(tall) => ({ WebkitTextStroke: `${(4 + tall * 0.026) * u}px ${color.soot}`, paintOrder: 'stroke' })} />
            </View>
          ),
          date: date !== '' && (
            <Label u={u} back={color.pad}>
              <Thai size={(run.period ? 32 : 38) * u} tint={color.soot}>{date}</Thai>
            </Label>
          ),
          clock: clock !== '' && (
            <Label u={u} back={color.fur}>
              <Thai size={44 * u} tint={color.soot}>{clock}</Thai>
            </Label>
          ),
          temp: temp !== '' && (
            <Label u={u} back={color.eye}>
              <Thai size={44 * u} tint={color.soot}>{temp}</Thai>
            </Label>
          ),
          kcal: kcal !== '' && (
            <Label u={u} back={color.pad}>
              <Thai size={40 * u} tint={color.soot}>{kcal}</Thai>
            </Label>
          ),
          medal: records.length > 0 && <Medal records={records} u={u} />,
        }}
      />
    </>
  );
}

/** unlockAt คือระยะวิ่งรวมเป็นกิโลเมตร ตรงกับสถานีใน journey.ts · period คือใช้ได้เฉพาะการ์ดสรุปเดือนหรือปี */
export type Template = { name: string; Card: ComponentType<CardProps>; stickers?: true; unlockAt?: number; period?: true };

// ลำดับนี้คือลำดับใน "ดูทั้งหมด" ส่วนแถวใต้การ์ดเรียงเองใน library.ts
export const TEMPLATES: Template[] = [
  { period: true, name: 'ปฏิทินรถไฟ', Card: CalendarCard },
  { name: 'เส้นใส', Card: ClearLineCard },
  { name: 'สามสี', Card: Calico },
  { name: 'รอยเท้า', Card: PawMapCard },
  { name: 'จัดเอง', Card: StickerCard, stickers: true },
  { name: 'ใบเสร็จ', Card: ReceiptCard },
  { name: 'โพลารอยด์', Card: Polaroid },
  { name: 'ป้ายเลขวิ่ง', Card: BibCard },
  { name: 'เรียบ', Card: Plain },
  { name: 'เส้นทาง', Card: RouteCard },
  { name: 'นีออน', Card: NeonCard },
  { name: 'แถบข้อมูล', Card: StripCard },
  { name: 'เครื่องเล่นเพลง', Card: MusicCard },
  { name: 'สมุดภาพ', Card: ScrapbookCard },
  { name: 'วิ่งแล้วกิน', Card: FoodCard },
  { name: 'ฟ้าหลังวิ่ง', Card: SkyCard },
  { name: 'ริมหน้าต่าง', Card: WindowCard },
  { name: 'ตั๋วรถไฟ', Card: TicketCard, unlockAt: 7.5 },
  { name: 'ป้ายสถานี', Card: SignCard, unlockAt: 22.2 },
  { name: 'หนังสือพิมพ์', Card: NewspaperCard, unlockAt: 29.8 },
  { name: 'คริสต์มาส', Card: ChristmasCard },
  { name: 'ข้ามปี', Card: NewYearCard },
  { name: 'โปสการ์ด', Card: PostcardCard, unlockAt: 71.1 },
];

/** แบบที่รอบนี้ใช้ได้ */
export const templatesFor = (run: Run) => TEMPLATES.filter(({ period }) => !period || run.period);

/** แบบที่ถอดรูปกับฉากหลังออกแล้วยังดูดี จึงคัดลอกเป็นสติกเกอร์พื้นใสได้ */
export const SEE_THROUGH = ['จัดเอง', 'เส้นใส', 'นีออน'];

export const UNLOCKS = TEMPLATES.flatMap(({ name, unlockAt }) => (unlockAt ? [{ km: unlockAt, name }] : []));
