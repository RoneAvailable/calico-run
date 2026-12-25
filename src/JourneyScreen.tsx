import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { Button } from './Button';
import { Icon } from './Icon';
import { FIRST_TRIP, isFirstTrip, isUnchosen, kmLeft, lockText, progress, SHORT_TRIP, tripKm, tripMeters, type Trip } from './journey';
import { COLUMN, useLayout } from './layout';
import { MoodFace } from './MoodFace';
import { Patch } from './Patches';
import { pet, sound } from './pets';
import { linesOf, placeName, route, stationName, tripName } from './railway';
import { barlow, color, radius, space, thai } from './theme';
import { formatKm, type Run } from './track';
import { TripScreen } from './TripScreen';

const TOP = 56; // จากขอบบนถึงสถานีแรกที่เห็น
const TAIL = 88; // ใต้สถานีสุดท้าย พอให้ชื่อสองบรรทัดกับระยะที่เหลือ
const TRAIN = 94;
const RAIL = space.edge + TRAIN / 2; // กลางราง ขอบรถไฟจะได้ตรงกับข้อความข้างบน
const POST = 128; // กลางหลักกิโล
const FEW = 3; // สถานีที่เห็นก่อนกดดูทั้งสาย
const SHORT_KM = tripKm(route(SHORT_TRIP.from, SHORT_TRIP.to).at(-1)!.km);
const LINE_SHARE = 0.56; // จอนอน ฝั่งสถานีต้องกว้างกว่าฝั่งตัวเลข

type Props = { runs: Run[]; best: number; trip: Trip; onTrip(trip: Trip): void; unlocks: { km: number; name: string }[]; taps: number };

export function JourneyScreen({ runs, best, trip, onTrip, unlocks, taps }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height, short } = useLayout();
  const scroll = useRef<ScrollViewInstance>(null);
  const track = useRef<ViewInstance>(null);
  const [choosing, setChoosing] = useState(false);
  useEffect(() => setChoosing(false), [taps]);
  const [all, setAll] = useState(false);
  // ระยะจริงระหว่างสถานีต่างกันมาก จึงวางห่างเท่ากันแล้วเลื่อนรถไฟตามสัดส่วนในช่วงนั้น
  // หาร 16 ลงตัว ทุกสถานีจึงตรงกับไม้หมอนพอดี จอแคบชื่อสถานีตกบรรทัดจึงห่างกว่า
  const gap = (short ? width * LINE_SHARE : width) < 360 ? 144 : 128;
  const stations = route(trip.from, trip.to);
  const total = tripMeters(runs, trip);
  const { at, next, toNext, ratio } = progress(total, stations);
  const last = stations.indexOf(at);
  const end = stations[stations.length - 1];
  const goal = tripKm(end.km);

  // ถึงปลายทางแล้วรถไฟอยู่ล่างสุด เหลือสถานีน้อยลงน้องที่กำลังดีใจจะได้อยู่ในจอ
  const few = next ? FEW : height < 620 ? 1 : 2;
  const skipped = all ? 0 : Math.max(0, Math.min(last, stations.length - few));
  const seen = all ? stations : stations.slice(skipped, skipped + few);
  const floor = TOP + (seen.length - 1) * gap;
  const train = Math.min(TOP + (last - skipped + ratio) * gap, floor);
  const railFrom = skipped > 0 ? TOP - 51 : TOP - 3; // มีสถานีก่อนหน้า รางจึงโผล่มาจากข้างบน
  const railTo = skipped + seen.length < stations.length ? floor + TAIL : floor;

  // แบบการ์ดปลดล็อกด้วยระยะวิ่งรวม มีแต่ทริปแรกที่ระยะนั้นตรงกับสถานี
  const first = isFirstTrip(trip);
  const gift = unlocks.filter(({ km }) => km * 1000 > best).sort((a, b) => a.km - b.km)[0];
  const giftAt = first && gift ? stations.find(({ km }) => km >= gift.km) : undefined;

  // เลื่อนก่อนวาดเฟรมแรก จะได้ไม่เห็นหน้ากระโดด กางทั้งสายแล้วรถไฟต้องยังอยู่ในจอ · ถามตำแหน่งจริงทุกครั้ง หมุนจอแล้วรางย้ายที่
  useLayoutEffect(() => {
    scroll.current?.scrollTo({ y: all || short ? (track.current?.offsetTop ?? 0) + train - height * 0.33 : 0, animated: false });
  }, [height, short, all, choosing, trip]);

  if (choosing)
    return (
      <TripScreen
        trip={trip}
        arrived={!next}
        meters={total}
        ran={runs.length > 0}
        onBack={() => setChoosing(false)}
        onGo={(picked) => {
          onTrip(picked);
          setChoosing(false);
        }}
      />
    );

  const shown = formatKm(total);
  const words = (
    <>
      <View style={[styles.column, { paddingTop: insets.top + 12 }]}>
        <Text style={thai.title} accessibilityRole="header">
          วิ่งสะสมไป{placeName(trip.to)}
        </Text>
        {next ? (
          <Text style={thai.fine}>
            วิ่งที่ไหนก็ได้ ทุกกิโลพาขบวนรถด่วนขยับไปตาม
            {/* เบราว์เซอร์ตัดบรรทัดกลางชื่อสาย */}
            <Text numberOfLines={1}>ทางรถไฟ{linesOf(stations)}</Text>
          </Text>
        ) : (
          <Text style={thai.heading}>
            ถึง{at.name}แล้ว{sound} 🎉
          </Text>
        )}
      </View>
      <View>
        {/* เลขยาวกินที่ถึงตรงนี้ */}
        {!short && shown.length + String(goal).length < 9 && (
          <View style={[styles.patch, { right: Math.min(0, width - 375) - 56 }]}>
            <Patch index={0} size={116} />
          </View>
        )}
        <Text style={[styles.column, styles.number]}>
          <Text style={barlow.large}>{shown}</Text>{' '}
          <Text style={barlow.small}>/{'\u00A0'}{goal}</Text>
          {'\u00A0'}กม.
        </Text>
      </View>
      <View style={styles.column}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`ขบวนไปแล้ว ${shown} จาก ${goal} กม.`}
          accessibilityValue={{ min: 0, max: goal, now: Math.min(Number(shown), goal) }}
          style={styles.bar}
        >
          <View style={[styles.done, { width: `${Math.min(100, total / end.km / 10)}%` }]} />
        </View>
        {!first && next && gift && <Text style={[thai.fine, styles.gift]}>{lockText(gift, best)}</Text>}
        {next ? (
          <>
            <Pressable
              onPress={() => setChoosing(true)}
              accessibilityRole="button"
              accessibilityLabel={`เปลี่ยนทริป ${tripName(trip)}`}
              style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
            >
              <View style={styles.chip}>
                <Text style={[thai.label, styles.shrink]}>{tripName(trip)}</Text>
                <Icon name="next" size={16} />
              </View>
            </Pressable>
            {isUnchosen(trip) && last === 0 && <Button rank="link" label={`ไปอยุธยาก่อน ${SHORT_KM} กม.`} style={styles.left} onPress={() => onTrip(SHORT_TRIP)} />}
          </>
        ) : first && !isUnchosen(trip) ? (
          <>
            <Button label="ไปต่อถึงเชียงใหม่" emoji="🐾" style={styles.go} onPress={() => onTrip(FIRST_TRIP)} />
            <Button rank="link" label="เลือกทริปอื่น" style={styles.left} onPress={() => setChoosing(true)} />
          </>
        ) : (
          <Button label="ไปไหนต่อดี" emoji="🐾" style={styles.go} onPress={() => setChoosing(true)} />
        )}
      </View>
    </>
  );

  const line = (
    <View ref={track} style={styles.line}>
      <View style={{ minHeight: floor + TAIL, paddingTop: TOP - barlow.medium.lineHeight / 2 }}>
        <Svg width={POST + 16} height={floor + TAIL} style={StyleSheet.absoluteFill}>
          {seen.map(({ name }, i) => {
            const y = TOP + i * gap;
            const here = skipped + i <= last;
            return (
              <G key={name} stroke={here ? color.soot : color.ash} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
                <Path d={`M${POST - 9} ${y + 20}V${y - 12}a9 9 0 0 1 18 0v32z`} fill={color.fur} />
                {here && <Path d={`M${POST - 9} ${y - 4}V${y - 12}a9 9 0 0 1 18 0v8z`} fill={color.ginger} />}
                <Line x1={POST - 14} x2={POST + 14} y1={y + 20} y2={y + 20} />
              </G>
            );
          })}
          <Track from={railFrom} to={railTo} rail={color.pad} sleeper={color.line} />
          <Track from={railFrom} to={train} rail={color.ginger} sleeper={color.soot} />
        </Svg>
        {seen.map((station, i) => {
          const here = station.km <= at.km;
          const got = first ? unlocks.find(({ km }) => km === station.km && km * 1000 <= best) : undefined;
          return (
            <View key={station.name} accessible style={[styles.stop, i < seen.length - 1 && { height: gap }]}>
              <Text style={[thai.label, styles.km, !here && styles.ahead]}>
                กม. <Text style={[barlow.medium, !here && styles.ahead]}>{station.km}</Text>
              </Text>
              <Text style={[thai.body, !here && styles.ahead]}>{stationName(station.name)}</Text>
              {station === giftAt ? (
                <Text style={thai.fine}>{lockText(gift, best)}</Text>
              ) : station === next ? (
                <Text style={thai.fine}>อีก {kmLeft(toNext)} กม.</Text>
              ) : (
                got && <Text style={thai.fine}>ได้แบบ{got.name}แล้ว</Text>
              )}
            </View>
          );
        })}
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`ขบวนรถด่วนถึง${at.name}แล้ว`}
          style={{ position: 'absolute', left: RAIL - TRAIN / 2, top: train - TRAIN / 2 }}
        >
          <Train arrived={!next} />
        </View>
      </View>
      {stations.length > few && <Button rank="link" label={all ? 'ดูแค่ช่วงนี้' : 'ดูทั้งสาย'} style={styles.more} onPress={() => setAll(!all)} />}
    </View>
  );

  const edges = { paddingLeft: insets.left, paddingRight: insets.right };
  if (short)
    return (
      <View style={[styles.page, styles.row, edges]}>
        <ScrollView style={styles.flex}>{words}</ScrollView>
        <ScrollView ref={scroll} style={{ flexGrow: 0, flexBasis: `${LINE_SHARE * 100}%` }}>
          {line}
        </ScrollView>
      </View>
    );
  return (
    <ScrollView ref={scroll} style={[styles.page, edges]}>
      {words}
      {line}
    </ScrollView>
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
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: space.edge },
  patch: { position: 'absolute', top: -4 },
  number: { ...thai.body, lineHeight: barlow.large.lineHeight, marginTop: space.inside },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: color.line },
  done: { height: 8, minWidth: 8, borderRadius: 4, backgroundColor: color.ginger },
  gift: { marginTop: space.inside },
  touch: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: space.inside },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingLeft: 14, paddingRight: 10, borderWidth: 1.5, borderColor: color.ash, borderRadius: radius.chip },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.5 },
  left: { alignSelf: 'flex-start' },
  go: { marginTop: space.control },
  line: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', marginTop: space.inside, paddingBottom: space.control },
  stop: { marginLeft: POST + 24, marginRight: space.edge },
  km: { lineHeight: barlow.medium.lineHeight },
  ahead: { color: color.ash },
  more: { alignSelf: 'flex-start', marginLeft: POST + 24 },
  cat: { position: 'absolute', left: 12, top: 5, width: 70, height: 70 },
});
