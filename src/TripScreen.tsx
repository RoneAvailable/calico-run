import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './back';
import { Button } from './Button';
import { Header } from './Header';
import { FIRST_TRIP, isFirstTrip, nextTrip, tripKm, type Trip } from './journey';
import { COLUMN, useLayout } from './layout';
import { sound } from './pets';
import { findPlaces, placeName, provinceOf, route, stationName } from './railway';
import { barlow, color, font, radius, space, thai } from './theme';
import { formatKm } from './track';

const POPULAR = ['อยุธยา', 'ลพบุรี', 'นครปฐม', 'พิษณุโลก', 'ขอนแก่น', 'เชียงใหม่'];

/** meters คือระยะที่วิ่งมาแล้วบนทริปปัจจุบัน ran คือเคยวิ่งแล้ว ยังไม่เคยก็ไม่มีระยะให้ห่วง */
type Props = { trip: Trip; arrived: boolean; meters: number; ran: boolean; onGo(trip: Trip): void; onBack(): void };

/** ถึงปลายทางแล้ว ขบวนจอดอยู่ที่นั่น จึงตั้งขากลับไว้ให้ก่อน ยกเว้นทริปแรกแบบสั้นที่ไปต่อได้ */
function firstPair(trip: Trip, arrived: boolean) {
  if (!arrived) return { from: trip.from, to: trip.to };
  return isFirstTrip(trip) && trip.to !== FIRST_TRIP.to ? { from: FIRST_TRIP.from, to: FIRST_TRIP.to } : { from: trip.to, to: trip.from };
}

/** เลือกปลายทางของขบวน ต้นทางพับไว้เพราะแทบไม่มีใครเปลี่ยน */
export function TripScreen({ trip, arrived, meters, ran, onGo, onBack }: Props) {
  const insets = useSafeAreaInsets();
  useBack(onBack);
  const { short, wide } = useLayout();
  const [pair, setPair] = useState(firstPair(trip, arrived));
  const [side, setSide] = useState<'from' | 'to'>('to');
  const [query, setQuery] = useState('');

  const other = side === 'from' ? 'to' : 'from';
  const picked = nextTrip(trip, meters, pair.from, pair.to, Date.now());
  const stations = route(pair.from, pair.to);
  const same = !arrived && pair.from === trip.from && pair.to === trip.to;
  const onward = picked.since === trip.since;
  const losing = !same && !arrived && !onward && meters > 0;
  // อีกฝั่งเป็นหนึ่งในหกที่นี้ ใช้กรุงเทพแทน จะได้ไม่ชวนไปที่เดิม
  const places = query.trim() ? findPlaces(query).map(({ name }) => name) : POPULAR.map((name) => (name === pair[other] ? 'กรุงเทพ' : name));

  function pick(name: string) {
    // แตะสถานีเดียวกับอีกฝั่ง คือสลับต้นทางกับปลายทาง
    setPair({ ...pair, ...(name === pair[other] && { [other]: pair[side] }), [side]: name });
    setSide('to');
    setQuery('');
    Keyboard.dismiss();
  }

  const top = (
    <View style={styles.column}>
      <Header title={side === 'to' ? 'ไปไหนดี' : 'ออกจากไหนดี'} onBack={onBack} />
      <View style={styles.other}>
        <Text style={[thai.body, styles.shrink]}>
          {side === 'to' ? 'ออกจาก' : 'ไป'} {placeName(pair[other])}
        </Text>
        <Button rank="link" label="เปลี่ยน" name={side === 'to' ? 'เปลี่ยนต้นทาง' : 'เปลี่ยนปลายทาง'} onPress={() => setSide(other)} />
      </View>
    </View>
  );

  const list = (
    <ScrollView style={styles.flex} contentContainerStyle={[styles.column, styles.list]} keyboardShouldPersistTaps="handled">
      <TextInput
        value={query}
        onChangeText={setQuery}
        accessibilityLabel="ค้นหาจังหวัด"
        placeholder="ค้นหาจังหวัดอื่นที่รถไฟไปถึง"
        placeholderTextColor={color.ash}
        autoCorrect={false}
        style={styles.input}
      />
      {places.length === 0 && (
        <Text style={thai.body} accessibilityLiveRegion="polite">
          ไม่เจอจังหวัดนี้ รถไฟอาจยังไปไม่ถึงนะ{sound}
        </Text>
      )}
      <View style={styles.places}>
        {places.map((name) => (
          <Place
            key={name}
            name={name}
            from={pair[other]}
            wide={wide && !short}
            named={query.trim() !== ''}
            on={name === pair[side]}
            // จังหวัดเดียวกันสองสถานีเป็นคู่กันไม่ได้
            off={name !== pair[other] && provinceOf(name) === provinceOf(pair[other])}
            onPick={pick}
          />
        ))}
      </View>
    </ScrollView>
  );

  const bottom = (
    <View style={styles.bottom}>
      <View style={styles.column}>
        <Text style={thai.label}>
          {placeName(pair.from)} → {placeName(pair.to)} <Text style={barlow.small}>{tripKm(stations[stations.length - 1].km)}</Text>
          {'\u00A0'}กม.
        </Text>
        {/* มือถือแนวนอนมีที่ให้บรรทัดเดียว คำเตือนสำคัญกว่า */}
        {ran && !same && !(short && losing) && (
          <Text style={thai.fine}>
            {onward ? `${formatKm(meters)} กม. ที่วิ่งมาแล้วไปด้วยกัน ไม่ต้องเริ่มใหม่` : 'เริ่มนับใหม่ที่ 0 กม. รอบเก่ากับแบบการ์ดยังอยู่ครบ'}
          </Text>
        )}
        {losing && <Text style={[thai.fine, styles.warn]}>ทริปเดิม {formatKm(meters)} กม. จะจบ ต่อไม่ได้แล้ว</Text>}
        <Button label={same ? 'กำลังวิ่งทริปนี้อยู่' : 'ออกเดินทาง'} emoji={same ? undefined : '🚂'} disabled={same} style={styles.go} onPress={() => onGo(picked)} />
      </View>
    </View>
  );

  const edges = { paddingTop: insets.top + 4, paddingLeft: insets.left, paddingRight: insets.right };
  if (short)
    return (
      <View style={[styles.page, styles.row, edges]}>
        <View style={styles.flex}>
          <ScrollView>{top}</ScrollView>
          {bottom}
        </View>
        <View style={styles.flex}>{list}</View>
      </View>
    );
  return (
    <View style={[styles.page, edges]}>
      {top}
      {list}
      {bottom}
    </View>
  );
}

/** named คือบอกชื่อสถานีด้วย ค้นเจอหลายที่ชื่อคล้ายกันจะได้เลือกถูก */
function Place({ name, from, wide, named, on, off, onPick }: { name: string; from: string; wide: boolean; named: boolean; on: boolean; off: boolean; onPick(name: string): void }) {
  const { km } = route(from, name).at(-1)!;
  return (
    <Pressable
      onPress={() => onPick(name)}
      disabled={off}
      accessibilityRole="button"
      aria-pressed={on}
      style={({ pressed }) => [styles.place, wide && styles.placeWide, on && styles.placeOn, pressed && styles.pressed]}
    >
      <Text style={thai.label}>{placeName(name)}</Text>
      {off || name === from ? (
        <Text style={thai.fine}>{off ? 'อยู่จังหวัดเดียวกัน เลือกคู่กันไม่ได้' : 'แตะเพื่อสลับต้นทางกับปลายทาง'}</Text>
      ) : (
        <Text style={styles.far}>
          <Text style={barlow.medium}>{tripKm(km)}</Text> กม.
        </Text>
      )}
      {named && !off && name !== from && <Text style={thai.fine}>{placeName(name) === provinceOf(name) ? stationName(name) : `จังหวัด${provinceOf(name)}`}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: space.edge },
  other: { flexDirection: 'row', alignItems: 'center', gap: space.control },
  list: { paddingTop: space.inside, paddingBottom: space.edge, gap: space.control },
  // ตัวหนังสือในช่องพิมพ์เล็กกว่า 16 แล้ว Safari จะซูมหน้าเอง
  input: { minHeight: 48, paddingHorizontal: 14, borderWidth: 1.5, borderColor: color.ash, borderRadius: radius.box, fontFamily: font.text, fontSize: thai.body.fontSize, color: color.soot },
  places: { flexDirection: 'row', flexWrap: 'wrap', gap: space.inside },
  place: { flexBasis: '45%', flexGrow: 1, maxWidth: '50%', paddingVertical: space.inside, paddingHorizontal: 14, borderWidth: 2, borderColor: color.line, borderRadius: radius.box },
  placeWide: { flexBasis: '30%', maxWidth: '33%' },
  placeOn: { borderColor: color.soot },
  pressed: { opacity: 0.5 },
  far: { ...thai.body, lineHeight: barlow.medium.lineHeight },
  bottom: { paddingVertical: space.inside, borderTopWidth: 1, borderColor: color.line },
  warn: { fontFamily: font.textBold, color: color.soot },
  go: { marginTop: space.inside },
});
