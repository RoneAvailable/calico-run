import { useLayoutEffect, useRef } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { kmLeft, progress, STATIONS, totalOf } from './journey';
import { Patch } from './Patches';
import { color, font } from './theme';
import { formatKm, type Run } from './track';

// ระยะจริงระหว่างสถานีต่างกันมาก จึงวางห่างเท่ากันแล้วเลื่อนรถไฟตามสัดส่วนในช่วงนั้น
const GAP = 112; // หาร 16 ลงตัว ทุกสถานีจึงตรงกับไม้หมอนพอดี
const TOP = 62; // จากขอบบนถึงสถานีแรก
const RAIL = 64; // กลางราง
const MARK = 132; // กลางจุดสถานี
const TRAIN = 94;
const END = TOP + (STATIONS.length - 1) * GAP;

export function JourneyScreen({ runs, unlocks }: { runs: Run[]; unlocks: { km: number; name: string }[] }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const total = totalOf(runs);
  const { at, next, toNext, ratio } = progress(total);
  const last = STATIONS.indexOf(at);
  const train = Math.min(TOP + (last + ratio) * GAP, END);

  // เลื่อนก่อนวาดเฟรมแรก จะได้ไม่เห็นหน้ากระโดด
  useLayoutEffect(() => {
    scroll.current?.scrollTo({ y: train - height * 0.33, animated: false });
  }, []);

  return (
    <View style={styles.page}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={{ position: 'absolute', top: insets.top + 20, right: -44 }}>
          <Patch index={0} size={132} />
        </View>
        <View style={{ position: 'absolute', top: insets.top + 24, right: 92 }}>
          <Patch index={1} size={28} />
        </View>
        <Text style={styles.label} accessibilityRole="header">
          รถด่วนวิ่งมาแล้ว 🚂
        </Text>
        <Text style={styles.unit}>
          <Text style={styles.total}>{formatKm(total)}</Text> กม.
        </Text>
        <Text style={styles.next}>
          {next ? (
            <>
              อีก <Text style={styles.toNext}>{kmLeft(toNext)}</Text> กม. ถึง{next.name} 🐾
            </>
          ) : (
            `ถึง${at.name}แล้วเมี้ยว 🎉`
          )}
        </Text>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 24 }}>
        <Svg width={MARK + 14} height={END + 20} style={styles.line}>
          {STATIONS.map((station, i) => {
            const y = TOP + i * GAP;
            const here = i <= last;
            return (
              <G key={station.name}>
                <Line x1={RAIL} x2={MARK} y1={y} y2={y} stroke={here ? color.soot : color.line} strokeWidth={6} />
                <Circle cx={MARK} cy={y} r={9} fill={here ? color.ginger : color.fur} stroke={here ? color.soot : color.ash} strokeWidth={3} />
              </G>
            );
          })}
          <Track from={TOP - 3} to={END} rail={color.pad} sleeper={color.line} />
          <Track from={TOP - 3} to={train} rail={color.ginger} sleeper={color.soot} />
        </Svg>
        {STATIONS.map((station, i) => (
          <View key={station.name} style={styles.station}>
            <View style={styles.sign}>
              <Text style={[styles.name, i <= last && styles.nameReached]}>{station.name}</Text>
              <Text style={styles.small}>
                <Text style={styles.km}>{station.km}</Text> กม.
              </Text>
            </View>
            {unlocks
              .filter(({ km }) => STATIONS.find((s) => s.km >= km) === station)
              .map(({ name }) => (
                <Text key={name} style={[styles.unlock, i <= last && styles.unlocked]}>
                  {i <= last ? `ได้แบบ${name}แล้ว 😻` : `ถึงแล้วได้แบบ${name} 🎁`}
                </Text>
              ))}
          </View>
        ))}
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`รถด่วนถึง${at.name}แล้ว`}
          style={{ position: 'absolute', left: RAIL - TRAIN / 2, top: train - TRAIN / 2 }}
        >
          <Train />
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
function Train() {
  return (
    <>
      <Svg width={TRAIN} height={TRAIN} viewBox="0 0 104 104">
        <Path d="M8 90V38C8 13 26 4 52 4S96 13 96 38V90Z" fill={color.ginger} />
        <Path d="M96 58V38C96 15 80 5 58 4C54 14 64 20 74 20C82 30 80 56 96 58Z" fill={color.soot} />
        <Path d="M8 74C20 68 34 76 52 72S84 70 96 74V90H8Z" fill={color.fur} />
        <Path d="M8 90V38C8 13 26 4 52 4S96 13 96 38V90Z" fill="none" stroke={color.soot} strokeWidth={4} />
        <Rect x={17} y={13} width={70} height={57} rx={16} fill={color.padSoft} stroke={color.soot} strokeWidth={3} />
        <Circle cx={22} cy={81} r={6} fill={color.eye} stroke={color.soot} strokeWidth={3} />
        <Circle cx={82} cy={81} r={6} fill={color.eye} stroke={color.soot} strokeWidth={3} />
        <Path d="M4 89H100L92 102H12Z" fill={color.soot} />
      </Svg>
      <Image source={require('../assets/cat.png')} style={styles.cat} accessible={false} />
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
    overflow: 'hidden',
  },
  label: { fontFamily: font.textBold, fontSize: 20, lineHeight: 32, color: color.soot },
  unit: { fontFamily: font.textMed, fontSize: 20, lineHeight: 60, color: color.soot },
  total: { fontFamily: font.numItalic, fontSize: 68 },
  next: { fontFamily: font.textMed, fontSize: 18, lineHeight: 28, color: color.soot },
  toNext: { fontFamily: font.num, fontSize: 22, lineHeight: 22 },
  line: { position: 'absolute' },
  station: { height: GAP, top: TOP - 14, marginLeft: MARK + 22, marginRight: 20 },
  sign: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  name: { fontFamily: font.textMed, fontSize: 18, lineHeight: 28, color: color.ash },
  nameReached: { fontFamily: font.textBold, color: color.soot },
  small: { fontFamily: font.text, fontSize: 14, lineHeight: 28, color: color.ash },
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
