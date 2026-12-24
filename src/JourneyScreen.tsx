import { useLayoutEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { isFirstTrip, kmLeft, progress, tripMeters, type Trip } from './journey';
import { COLUMN, useLayout } from './layout';
import { MoodFace } from './MoodFace';
import { Patch } from './Patches';
import { mood, pet, sound } from './pets';
import { placeName, route } from './railway';
import { color, font } from './theme';
import { formatKm, type Run } from './track';
import { TripScreen } from './TripScreen';

// ระยะจริงระหว่างสถานีต่างกันมาก จึงวางห่างเท่ากันแล้วเลื่อนรถไฟตามสัดส่วนในช่วงนั้น
const GAP = 112; // หาร 16 ลงตัว ทุกสถานีจึงตรงกับไม้หมอนพอดี
const TOP = 62; // จากขอบบนถึงสถานีแรก
const RAIL = 64; // กลางราง
const MARK = 132; // กลางจุดสถานี
const TRAIN = 94;

type Props = { runs: Run[]; best: number; trip: Trip; onTrip(trip: Trip): void; unlocks: { km: number; name: string }[] };

export function JourneyScreen({ runs, best, trip, onTrip, unlocks }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height, short } = useLayout();
  const scroll = useRef<ScrollViewInstance>(null);
  const [choosing, setChoosing] = useState(false);
  const stations = route(trip.from, trip.to);
  const end = TOP + (stations.length - 1) * GAP;
  const total = tripMeters(runs, trip);
  const { at, next, toNext, ratio } = progress(total, stations);
  const last = stations.indexOf(at);
  const train = Math.min(TOP + (last + ratio) * GAP, end);

  // แบบการ์ดปลดล็อกด้วยระยะวิ่งรวม มีแต่เส้นแรกที่ระยะนั้นตรงกับสถานี
  const first = isFirstTrip(trip);
  const gift = first ? undefined : unlocks.filter(({ km }) => km * 1000 > best).sort((a, b) => a.km - b.km)[0];

  // จอแคบกว่า iPhone ปกติ ขยับรอยเปรอะออกไปทางขอบ ไม่ให้ไปอยู่ใต้ชื่อสถานี
  const shift = Math.min(0, width - 375);

  // เลื่อนก่อนวาดเฟรมแรก จะได้ไม่เห็นหน้ากระโดด และเลื่อนใหม่เมื่อหมุนจอหรือเปลี่ยนเส้นทาง รถไฟจะได้ไม่หลุดไปนอกจอ
  useLayoutEffect(() => {
    scroll.current?.scrollTo({ y: train - height * 0.33, animated: false });
  }, [height, choosing, trip]);

  if (choosing)
    return (
      <TripScreen
        trip={trip}
        arrived={!next}
        meters={total}
        onBack={() => setChoosing(false)}
        onGo={(picked) => {
          onTrip(picked);
          setChoosing(false);
        }}
      />
    );

  const words = (
    <View style={styles.column}>
      <Text style={[styles.label, short && styles.labelShort]} accessibilityRole="header">
        ขบวนรถด่วนวิ่งมาแล้ว 🚂
      </Text>
      <Text style={[styles.unit, short && styles.unitShort]}>
        <Text style={[styles.total, short && styles.totalShort]}>{formatKm(total)}</Text> กม.
      </Text>
      <Text style={[styles.next, short && styles.nextShort]}>
        {next ? (
          <>
            อีก <Text style={styles.toNext}>{kmLeft(toNext)}</Text> กม. ถึง{next.name} 🐾
          </>
        ) : (
          `ถึง${at.name}แล้ว${sound} 🎉`
        )}
      </Text>
      {gift && (
        <Text style={styles.gift}>
          🎁 วิ่งรวมอีก {kmLeft(gift.km * 1000 - best)} กม. ได้แบบ{gift.name}
        </Text>
      )}
      <Pressable
        onPress={() => setChoosing(true)}
        accessibilityRole="button"
        accessibilityLabel={next ? `เปลี่ยนเส้นทางรถไฟ ตอนนี้ ${placeName(trip.from)} ถึง ${placeName(trip.to)}` : 'เลือกเส้นทางต่อไป'}
        style={({ pressed }) => [styles.trip, !next && styles.tripDone, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.tripText}>
          {next ? `🎫 ${placeName(trip.from)} → ${placeName(trip.to)}` : 'สุดทางแล้ว ไปไหนต่อดี 🎫'}
        </Text>
        {next && <Text style={styles.change}>เปลี่ยน</Text>}
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.page, short && styles.row, { paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={[styles.header, short && styles.headerLeft, { paddingTop: insets.top + 12 }]}>
        <View style={[{ position: 'absolute' }, short ? { bottom: Math.min(-30, height - 400), right: -30 } : { top: insets.top + 20, right: shift - 44 }]}>
          <Patch index={0} size={132} />
        </View>
        <View style={[{ position: 'absolute' }, short ? { bottom: 8, right: 108 } : { top: insets.top + 24, right: shift + 92 }]}>
          <Patch index={1} size={28} />
        </View>
        {short ? <ScrollView>{words}</ScrollView> : words}
      </View>
      <ScrollView ref={scroll} contentContainerStyle={styles.stations}>
        <Svg width={MARK + 14} height={end + 20} style={{ position: 'absolute' }}>
          {stations.map((station, i) => {
            const y = TOP + i * GAP;
            const here = i <= last;
            return (
              <G key={station.name}>
                <Line x1={RAIL} x2={MARK} y1={y} y2={y} stroke={here ? color.soot : color.line} strokeWidth={6} />
                <Circle cx={MARK} cy={y} r={9} fill={here ? color.ginger : color.fur} stroke={here ? color.soot : color.ash} strokeWidth={3} />
              </G>
            );
          })}
          <Track from={TOP - 3} to={end} rail={color.pad} sleeper={color.line} />
          <Track from={TOP - 3} to={train} rail={color.ginger} sleeper={color.soot} />
        </Svg>
        {stations.map((station, i) => (
          <View key={station.name} style={[styles.station, shift < 0 && styles.stationNarrow]}>
            <View style={styles.sign}>
              <Text style={[styles.name, i <= last && styles.nameReached]}>{station.name}</Text>
              <Text style={styles.small}>
                <Text style={styles.km}>{station.km}</Text> กม.
              </Text>
            </View>
            {first &&
              unlocks
                .filter(({ km }) => stations.find((s) => s.km >= km) === station)
                .map(({ name, km }) => (
                  <Text key={name} style={[styles.unlock, km * 1000 <= best && styles.unlocked]}>
                    {km * 1000 <= best ? `ได้แบบ${name}แล้ว ${mood.love}` : `ถึงแล้วได้แบบ${name} 🎁`}
                  </Text>
                ))}
          </View>
        ))}
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`ขบวนรถด่วนถึง${at.name}แล้ว`}
          style={{ position: 'absolute', left: RAIL - TRAIN / 2, top: train - TRAIN / 2 }}
        >
          <Train arrived={!next} />
        </View>
      </ScrollView>
    </View>
  );
}

function Track({ from, to, rail, sleeper }: { from: number; to: number; rail: string; sleeper: string }) {
  return (
    <>
      <Line x1={RAIL} x2={RAIL} y1={from} y2={to} stroke={sleeper} strokeWidth={46} strokeDasharray="6 10" />
      <Line x1={RAIL - 14} x2={RAIL - 14} y1={from} y2={to} stroke={rail} strokeWidth={5} />
      <Line x1={RAIL + 14} x2={RAIL + 14} y1={from} y2={to} stroke={rail} strokeWidth={5} />
    </>
  );
}

/** หน้าหัวรถจักร วิ่งเข้าหาคนดู */
function Train({ arrived }: { arrived: boolean }) {
  return (
    <>
      <Svg width={TRAIN} height={TRAIN} viewBox="0 0 104 104">
        <Path d="M8 90V38C8 13 26 4 52 4S96 13 96 38V90Z" fill={color.ginger} />
        <Path d="M96 58V38C96 15 80 5 58 4C54 14 64 20 74 20C82 30 80 56 96 58Z" fill={pet.palette.patch[1]} />
        <Path d="M8 74C20 68 34 76 52 72S84 70 96 74V90H8Z" fill={color.fur} />
        <Path d="M8 90V38C8 13 26 4 52 4S96 13 96 38V90Z" fill="none" stroke={color.soot} strokeWidth={4} />
        <Rect x={17} y={13} width={70} height={57} rx={16} fill={color.padSoft} stroke={color.soot} strokeWidth={3} />
        <Circle cx={22} cy={81} r={6} fill={color.eye} stroke={color.soot} strokeWidth={3} />
        <Circle cx={82} cy={81} r={6} fill={color.eye} stroke={color.soot} strokeWidth={3} />
        <Path d="M4 89H100L92 102H12Z" fill={color.soot} />
      </Svg>
      <Image source={pet.face!} style={styles.cat} accessible={false} />
      {/* ภาพสองชุดวางหัวตรงกัน จึงทับหน้าเดิมสนิท และภาพนี้ไม่มาก็ยังมีคนขับ */}
      {arrived && <MoodFace face="love" style={styles.cat} />}
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  row: { flexDirection: 'row' },
  header: { paddingBottom: 12, borderBottomWidth: 1, borderColor: color.line, overflow: 'hidden' },
  headerLeft: { width: '42%', paddingBottom: 0, borderBottomWidth: 0, borderRightWidth: 1 },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: 20 },
  label: { fontFamily: font.textBold, fontSize: 20, lineHeight: 32, color: color.soot },
  labelShort: { fontSize: 17, lineHeight: 28 },
  unit: { fontFamily: font.textMed, fontSize: 20, lineHeight: 60, color: color.soot },
  unitShort: { lineHeight: 52 },
  total: { fontFamily: font.numItalic, fontSize: 68 },
  totalShort: { fontSize: 56 },
  next: { fontFamily: font.textMed, fontSize: 18, lineHeight: 28, color: color.soot },
  nextShort: { fontSize: 16, lineHeight: 26 },
  toNext: { fontFamily: font.num, fontSize: 22, lineHeight: 22 },
  gift: { fontFamily: font.text, fontSize: 15, lineHeight: 24, color: color.soot },
  trip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 44,
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: color.padSoft,
  },
  tripDone: { minHeight: 56, justifyContent: 'center', backgroundColor: color.ginger },
  tripText: { flexShrink: 1, fontFamily: font.textBold, fontSize: 16, lineHeight: 26, color: color.soot },
  change: { fontFamily: font.text, fontSize: 14, lineHeight: 26, color: color.soot, textDecorationLine: 'underline' },
  stations: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingBottom: 24 },
  station: { height: GAP, top: TOP - 14, marginLeft: MARK + 22, marginRight: 20 },
  stationNarrow: { marginRight: 12 },
  // จอแคบ ชื่อยาวกับเลขสี่หลักอยู่บรรทัดเดียวกันไม่พอ ให้เลขลงบรรทัดใหม่ · ช่องไฟ 6 ให้ชุมทางบางซื่อที่มีป้ายของขวัญยังอยู่บรรทัดเดียว
  sign: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, justifyContent: 'space-between', alignItems: 'baseline' },
  name: { flexShrink: 1, fontFamily: font.textMed, fontSize: 18, lineHeight: 28, color: color.ash },
  nameReached: { fontFamily: font.textBold, color: color.soot },
  small: { flexShrink: 0, fontFamily: font.text, fontSize: 14, lineHeight: 28, color: color.ash },
  km: { fontFamily: font.num, fontSize: 18 },
  unlock: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 14,
    fontFamily: font.textMed,
    fontSize: 15,
    lineHeight: 24,
    color: color.soot,
    backgroundColor: color.padSoft,
  },
  unlocked: { backgroundColor: color.ginger },
  cat: { position: 'absolute', left: 12, top: 5, width: 70, height: 70 },
});
