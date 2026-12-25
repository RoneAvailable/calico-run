import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './back';
import type { Trip } from './journey';
import { COLUMN, useLayout } from './layout';
import { mood } from './pets';
import { findPlaces, placeName, provinceOf, route, type Station } from './railway';
import { color, font } from './theme';
import { formatKm } from './track';

const SIDES = [
  { side: 'from', label: 'ต้นทาง' },
  { side: 'to', label: 'ปลายทาง' },
] as const;
type Side = (typeof SIDES)[number]['side'];

/** meters คือระยะที่วิ่งมาแล้วบนเส้นปัจจุบัน */
type Props = { trip: Trip; arrived: boolean; meters: number; onGo(trip: Trip): void; onBack(): void };

/** เลือกจังหวัดต้นทางและปลายทางของขบวน */
export function TripScreen({ trip, arrived, meters, onGo, onBack }: Props) {
  const insets = useSafeAreaInsets();
  useBack(onBack);
  const { short, wide } = useLayout();
  // ถึงปลายทางแล้ว ขบวนจอดอยู่ที่นั่น จึงตั้งขากลับไว้ให้ก่อน
  const [pair, setPair] = useState(arrived ? { from: trip.to, to: trip.from } : { from: trip.from, to: trip.to });
  const [side, setSide] = useState<Side>(arrived ? 'to' : 'from');
  const [query, setQuery] = useState('');

  const lines = findPlaces(query);
  const stations = route(pair.from, pair.to);
  const same = !arrived && pair.from === trip.from && pair.to === trip.to;
  const losing = !same && !arrived && meters > 0;

  const other = side === 'from' ? 'to' : 'from';
  // สถานีอื่นในจังหวัดเดียวกับอีกฝั่งกดไม่ได้ จะได้ไม่มีเส้นทางที่ต้นทางกับปลายทางเป็นจังหวัดเดียวกัน
  const blocked = ({ name, province }: Station) => name !== pair[other] && province === provinceOf(pair[other]);

  function pick(name: string) {
    // แตะสถานีเดียวกับอีกฝั่ง คือสลับต้นทางกับปลายทาง
    setPair({ ...pair, ...(name === pair[other] && { [other]: pair[side] }), [side]: name });
    setSide('to');
    setQuery('');
    Keyboard.dismiss();
  }

  const top = (
    <View style={styles.column}>
      <View style={styles.head}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="กลับ" style={styles.back}>
          <Text style={styles.strong}>🚂 กลับ</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          ขบวนนี้ไปไหนดี 🎫
        </Text>
      </View>
      <View style={styles.slots}>
        {SIDES.map((s) => (
          <Pressable
            key={s.side}
            onPress={() => setSide(s.side)}
            accessibilityRole="button"
            accessibilityLabel={`${s.label} ${placeName(pair[s.side])}`}
            aria-pressed={side === s.side}
            style={[styles.slot, side === s.side && styles.slotOn]}
          >
            <Text style={styles.small}>{s.label}</Text>
            <Text numberOfLines={1} style={styles.strong}>{placeName(pair[s.side])}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const bottom = (
    <View style={styles.bottom}>
      <View style={styles.column}>
        <Text style={styles.strong}>
          ระยะทาง <Text style={styles.km}>{stations[stations.length - 1].km}</Text> กม. · {stations.length} สถานี
        </Text>
        <Text style={styles.small}>
          เส้นใหม่เริ่มที่ 0 กม. นับเฉพาะรอบหลังจากนี้
          {/* มือถือแนวนอนมีที่ให้สองบรรทัด คำเตือนสำคัญกว่า */}
          {!(short && losing) && ' รอบเก่ากับแบบการ์ดยังอยู่ครบ'}
        </Text>
        {losing && <Text style={[styles.small, styles.warn]}>เส้นเดิม {formatKm(meters)} กม. จะจบ ต่อไม่ได้แล้ว</Text>}
        <Pressable
          onPress={() => onGo({ ...pair, since: Date.now() })}
          disabled={same}
          accessibilityRole="button"
          accessibilityLabel={same ? 'กำลังวิ่งเส้นนี้อยู่' : 'ออกเดินทาง'}
          style={({ pressed }) => [styles.go, short && styles.goShort, (pressed || same) && { opacity: 0.5 }]}
        >
          <Text style={styles.goText}>{same ? 'กำลังวิ่งเส้นนี้อยู่ 🐾' : 'ออกเดินทาง 🚂'}</Text>
        </Pressable>
      </View>
    </View>
  );

  const list = (
    <ScrollView style={styles.flex} contentContainerStyle={[styles.column, styles.list]} keyboardShouldPersistTaps="handled">
      <TextInput
        value={query}
        onChangeText={setQuery}
        accessibilityLabel="ค้นหาจังหวัด"
        placeholder="ค้นหาจังหวัด เช่น ขอนแก่น"
        placeholderTextColor={color.ash}
        autoCorrect={false}
        style={styles.input}
      />
      <Text style={styles.small}>มีเฉพาะจังหวัดที่ทางรถไฟต่อถึงกันนะ</Text>
      {lines.length === 0 && (
        <Text style={[styles.strong, styles.none]} accessibilityLiveRegion="polite">
          ไม่เจอจังหวัดนี้ {mood.cry} รถไฟอาจยังไปไม่ถึง
        </Text>
      )}
      {lines.map(({ name, places }) => (
        <View key={name}>
          <Text style={styles.line} accessibilityRole="header">
            {name}
          </Text>
          <View style={styles.places}>
            {places.map((place) => (
              <Place
                key={place.name}
                place={place}
                wide={wide && !short}
                role={SIDES.find((s) => pair[s.side] === place.name)?.label}
                off={blocked(place) ? `จ.เดียวกับ${SIDES.find((s) => s.side === other)!.label}` : undefined}
                onPick={pick}
              />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );

  const edges = { paddingLeft: insets.left, paddingRight: insets.right };
  if (short)
    return (
      <View style={[styles.page, styles.row, edges]}>
        <View style={[styles.left, { paddingTop: insets.top }]}>
          <ScrollView>{top}</ScrollView>
          {bottom}
        </View>
        <View style={[styles.flex, { paddingTop: insets.top }]}>{list}</View>
      </View>
    );
  return (
    <View style={[styles.page, edges, { paddingTop: insets.top + 4 }]}>
      {top}
      {list}
      {bottom}
    </View>
  );
}

/** off คือเหตุผลที่เลือกสถานีนี้ไม่ได้ */
function Place({ place: { name, province }, wide, role, off, onPick }: { place: Station; wide: boolean; role?: string; off?: string; onPick(name: string): void }) {
  return (
    <Pressable
      onPress={() => onPick(name)}
      disabled={off !== undefined}
      accessibilityRole="button"
      accessibilityLabel={`${province} สถานี${name}${role ? ` เป็น${role}อยู่` : off ? ` เลือกไม่ได้ ${off}` : ''}`}
      aria-pressed={role !== undefined}
      style={({ pressed }) => [styles.place, wide && styles.placeWide, role && styles.placeOn, off && styles.placeOff, pressed && { opacity: 0.7 }]}
    >
      <Text style={[styles.strong, off && styles.nameOff]}>{placeName(name)}</Text>
      <Text style={[styles.small, role && { color: color.soot }]}>{role ?? off ?? (placeName(name) === province ? `สถานี${name}` : `จ.${province}`)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
  left: { width: '50%', borderRightWidth: 1, borderColor: color.line },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: 20 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  back: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  title: { flexShrink: 1, fontFamily: font.textBold, fontSize: 20, lineHeight: 32, color: color.soot },
  strong: { fontFamily: font.textBold, fontSize: 16, lineHeight: 26, color: color.soot },
  small: { fontFamily: font.text, fontSize: 14, lineHeight: 22, color: color.ash },
  warn: { fontFamily: font.textBold, color: color.soot },
  slots: { flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 10 },
  slot: { flex: 1, minHeight: 56, paddingVertical: 2, paddingHorizontal: 10, borderRadius: 18, borderWidth: 3, borderColor: color.line },
  slotOn: { borderColor: color.soot, backgroundColor: color.padSoft },
  list: { paddingTop: 10, paddingBottom: 20 },
  // ตัวหนังสือในช่องพิมพ์เล็กกว่า 16 แล้ว Safari จะซูมหน้าเอง
  input: { minHeight: 48, marginBottom: 4, paddingHorizontal: 16, borderWidth: 2, borderColor: color.line, borderRadius: 16, fontFamily: font.text, fontSize: 17, color: color.soot },
  none: { marginTop: 16, textAlign: 'center' },
  line: { marginTop: 14, marginBottom: 6, fontFamily: font.textBold, fontSize: 18, lineHeight: 30, color: color.soot },
  places: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  place: { width: '48%', minHeight: 56, paddingVertical: 5, paddingHorizontal: 9, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', backgroundColor: color.padSoft },
  placeWide: { width: '32%' },
  placeOn: { borderColor: color.soot, backgroundColor: color.pad },
  placeOff: { borderColor: color.line, backgroundColor: color.fur },
  nameOff: { fontFamily: font.text, color: color.ash },
  bottom: { paddingTop: 6, paddingBottom: 8, borderTopWidth: 1, borderColor: color.line },
  km: { fontFamily: font.num, fontSize: 22 },
  go: { minHeight: 52, marginTop: 6, borderRadius: 18, backgroundColor: color.ginger, alignItems: 'center', justifyContent: 'center' },
  goShort: { minHeight: 46, marginTop: 4 },
  goText: { fontFamily: font.textBold, fontSize: 20, lineHeight: 32, color: color.soot },
});
