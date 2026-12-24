import { Alert, FlatList, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import app from '../app.json';
import { COLUMN, useLayout } from './layout';
import { Patch } from './Patches';
import { mood, pet, sound } from './pets';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace, routeShape, type Run } from './track';

const [version, stage] = app.expo.version.split('-'); // 0.2.0-beta ตัด -beta ออกเมื่อพร้อมใช้จริง ป้ายจะหายเอง

export function HomeScreen({
  runs,
  onStart,
  onPets,
  onReport,
  onOpen,
  onDelete,
}: {
  runs: Run[];
  onStart(): void;
  onPets(): void;
  onReport(): void;
  onOpen(run: Run): void;
  onDelete(run: Run): void;
}) {
  const insets = useSafeAreaInsets();
  const { width, height, wide, short } = useLayout();
  const empty = runs.length === 0;
  const phone = !wide && !short;
  const beside = !empty && !phone; // รอบที่ผ่านมาย้ายไปอยู่ขวา
  // จอเตี้ย แมวได้เฉพาะที่เหลือจากแถบเมนู ชื่อ และปุ่ม แนวนอนที่ยังไม่เคยวิ่งแมวอยู่ข้างชื่อ จึงไม่แย่งที่กัน
  const below = !empty ? 150 : short ? 0 : 242;
  const cat = Math.min(
    empty || !phone ? 280 : 200,
    short ? width * 0.36 : Infinity,
    (height - insets.top - insets.bottom - 91 - below) / 0.76,
  );

  // ป้ายเปลี่ยนน้องยื่นพ้นหน้าออกไปได้แค่ขอบคอลัมน์ที่น้องอยู่ จอแนวนอนที่ยังไม่เคยวิ่งมีปุ่มอยู่ข้าง ๆ จึงไม่ยื่น
  const room = beside ? Math.max(280, Math.min(width - insets.left - insets.right, COLUMN * 2) * 0.4) : width;
  const swapRight = short && empty ? 0 : Math.max(short ? -84 : -36, (cat - room) / 2 + 8);

  const hero = (
    <View style={[styles.hero, { paddingTop: insets.top + 12 }, short && empty && styles.heroRow]}>
      <Pressable
        onPress={onPets}
        accessibilityRole="button"
        accessibilityLabel="เปลี่ยนเพื่อนวิ่ง"
        style={({ pressed }) => pressed && styles.pressed}
      >
        {/* ภาพมีขอบใสบนล่าง ตัดออกที่ตัวภาพ กล่องปุ่มจะได้ไม่ซ้อนชื่อแอป */}
        <Image source={pet.face!} style={{ width: cat, height: cat, marginVertical: -cat * 0.12 }} accessible={false} />
        <Text numberOfLines={1} style={[styles.swap, { bottom: cat * 0.03, right: swapRight }]}>🔄 เปลี่ยนน้อง</Text>
      </Pressable>
      <View style={[styles.words, short && empty && styles.flex]}>
        <View>
          <Text style={styles.name} accessibilityRole="header">
            รถด่วน รัน
          </Text>
          <View style={styles.version} accessible accessibilityLabel={`รุ่น ${version}${stage ? ' ยังเป็นรุ่นทดลอง' : ''}`}>
            {stage && <Text style={styles.stage}>{stage}</Text>}
            <Text style={styles.number}>{version}</Text>
          </View>
        </View>
        <Text style={styles.tagline}>มาวิ่งกับ{pet.name} กันเถอะ 🏃{mood.body}💨</Text>
        {empty && (
          <Text style={styles.invite}>🐾 ครบทุกกิโล {pet.name}จะเปรอะเพิ่มหนึ่งรอย</Text>
        )}
        <Pressable
          onPress={onStart}
          accessibilityRole="button"
          accessibilityLabel="เริ่มวิ่ง"
          style={({ pressed }) => [styles.start, short && styles.startShort, pressed && styles.pressed]}
        >
          <Text style={styles.startText}>เริ่มวิ่ง 🐾</Text>
        </Pressable>
      </View>
    </View>
  );
  const patches = (
    <>
      <View style={[styles.patch, short ? { top: -50, left: -70 } : { top: -50, left: -90 }]}>
        <Patch index={0} size={short ? 150 : 210} />
      </View>
      {/* รอยดำต้องอยู่ต่ำกว่าแถบสถานะ ไม่งั้นบังนาฬิกาของเครื่อง จอแนวนอนหลบชื่อแอปลงไปมุมล่าง */}
      <View
        style={[
          styles.patch,
          beside && { bottom: short ? -80 : -50, left: -66 },
          !beside && (short ? { bottom: -80, right: -66 } : { top: insets.top + 40, right: -66 }),
        ]}
      >
        <Patch index={1} size={150} />
      </View>
      {!beside && (
        <View style={[styles.patch, { top: insets.top + 14, right: short ? 30 : 70 }]}>
          <Patch index={2} size={34} />
        </View>
      )}
      <View style={[styles.patch, { top: insets.top + (short ? 112 : 158), left: 22 }]}>
        <Patch index={3} size={30} />
      </View>
    </>
  );

  return (
    <View style={styles.page}>
      {!phone && patches}
      <View style={[styles.columns, { paddingLeft: insets.left, paddingRight: insets.right }]}>
        {beside && (
          <ScrollView style={styles.left} contentContainerStyle={styles.middle}>
            {hero}
          </ScrollView>
        )}
        <FlatList
          data={runs}
          keyExtractor={(run) => run.id}
          style={beside ? styles.right : styles.flex}
          contentContainerStyle={[{ paddingBottom: 24 }, beside && { paddingTop: insets.top + 12 }, empty && !phone && styles.middle]}
          renderItem={({ item }) => <RunRow run={item} onOpen={onOpen} onDelete={onDelete} />}
          ListHeaderComponent={
            <View>
              {phone && patches}
              {!beside && hero}
              {!empty && (
                <View style={[styles.past, !beside && styles.pastBelow]}>
                  <View style={styles.headingRow}>
                    <Text style={styles.heading} accessibilityRole="header">
                      รอยเท้าที่ผ่านมา 🐾
                    </Text>
                    <Pressable
                      onPress={onReport}
                      accessibilityRole="button"
                      accessibilityLabel="ดูรายงานการวิ่ง"
                      style={({ pressed }) => [styles.report, pressed && styles.pressed]}
                    >
                      <Text style={styles.reportText}>📊 ดูรายงาน</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.small}>เซฟไว้แล้ว แตะทำรูปได้อีก ไม่ต้องวิ่งใหม่</Text>
                </View>
              )}
            </View>
          }
        />
      </View>
    </View>
  );
}

function RunRow({
  run,
  onOpen,
  onDelete,
}: {
  run: Run;
  onOpen(run: Run): void;
  onDelete(run: Run): void;
}) {
  const date = new Date(run.startedAt).toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const route = routeShape(run.points, 68, 68, 10);

  function askDelete() {
    const title = `ลบรอบวันที่ ${date} ไหม${sound} ${mood.shock}`;
    const detail = 'ลบแล้วเอากลับมาไม่ได้ การ์ดที่แต่งไว้ของรอบนี้ก็หายด้วย และระยะวิ่งรวมจะลดลงนะ';
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n${detail}`)) onDelete(run);
      return;
    }
    Alert.alert(title, detail, [
      { text: 'เก็บไว้', style: 'cancel' },
      { text: 'ลบ', style: 'destructive', onPress: () => onDelete(run) },
    ]);
  }

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onOpen(run)}
        accessibilityRole="button"
        accessibilityHint="เปิดการ์ดของรอบนี้"
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
      >
        <View style={styles.route}>
          {route && (
            <Svg width={68} height={68}>
              <Path
                d={route.d}
                fill="none"
                stroke={color.soot}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          )}
          {run.indoor && (
            <Text style={styles.indoor}>
              ลู่วิ่ง{run.steps ? <Text style={styles.steps}>{`\n${run.steps.toLocaleString('th-TH')} ก้าว`}</Text> : ''}
            </Text>
          )}
        </View>
        <View style={styles.details}>
          <Text style={styles.small}>{date}</Text>
          <Text style={styles.unit}>
            <Text style={styles.km}>{formatKm(run.distance)}</Text> กม.
          </Text>
          <Text style={styles.small}>
            เวลา {formatTime(run.activeMs)}
            {'   '}
            {formatPace(pace(run.distance, run.activeMs))} นาที/กม.
          </Text>
          <Text style={styles.make}>ทำรูป 🎨</Text>
        </View>
      </Pressable>
      <Pressable
        onPress={askDelete}
        accessibilityRole="button"
        accessibilityLabel={`ลบรอบวันที่ ${date}`}
        style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
      >
        <Text style={styles.deleteText}>ลบ</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur, overflow: 'hidden' },
  columns: { flex: 1, flexDirection: 'row', width: '100%', maxWidth: COLUMN * 2, alignSelf: 'center' },
  flex: { flex: 1 },
  // รอบที่ผ่านมาได้ที่มากกว่า เวลากับเพซจะได้อยู่บรรทัดเดียว
  left: { flex: 1, minWidth: 280 },
  right: { flex: 1, flexGrow: 1.5, maxWidth: COLUMN }, // ScrollView ของเว็บตั้ง flexGrow ไว้เอง ใส่แค่ flex: 1.5 ไม่มีผล
  middle: { flexGrow: 1, justifyContent: 'center' },
  hero: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', alignItems: 'center', paddingHorizontal: 20 },
  heroRow: { maxWidth: COLUMN * 1.5, flexDirection: 'row', gap: 20 },
  words: { alignSelf: 'stretch', alignItems: 'center' },
  patch: { position: 'absolute' },
  name: { fontFamily: font.textBold, fontSize: 36, lineHeight: 56, color: color.soot },
  // ลอยอยู่ขวาชื่อ ชื่อจะได้ยังอยู่กลางจอ
  version: { position: 'absolute', left: '100%', top: 8, marginLeft: 6, alignItems: 'center' },
  stage: { overflow: 'hidden', paddingHorizontal: 7, borderRadius: 9, backgroundColor: color.soot, fontFamily: font.textBold, fontSize: 12, lineHeight: 18, color: color.fur },
  number: { fontFamily: font.text, fontSize: 12, lineHeight: 18, color: color.ash },
  swap: {
    position: 'absolute',
    overflow: 'hidden',
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: color.padSoft,
    fontFamily: font.textMed,
    fontSize: 13,
    lineHeight: 28,
    color: color.soot,
  },
  tagline: { fontFamily: font.text, fontSize: 16, lineHeight: 26, color: color.ash, textAlign: 'center' },
  invite: {
    marginTop: 12,
    fontFamily: font.text,
    fontSize: 18,
    lineHeight: 28,
    color: color.soot,
    textAlign: 'center',
  },
  start: {
    alignSelf: 'stretch',
    minHeight: 76,
    marginTop: 16,
    borderRadius: 26,
    backgroundColor: color.ginger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startShort: { minHeight: 60, marginTop: 8 },
  startText: { fontFamily: font.textBold, fontSize: 28, lineHeight: 44, color: color.soot },
  pressed: { opacity: 0.7 },
  past: { marginHorizontal: 20, marginBottom: 4 },
  pastBelow: { marginTop: 32 },
  // จอแคบมากชื่อหัวข้อกับปุ่มไม่พอบรรทัดเดียว ปุ่มลงไปบรรทัดใหม่แทนการบีบกัน
  headingRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  report: { minHeight: 44, justifyContent: 'center' },
  reportText: {
    overflow: 'hidden',
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: color.padSoft,
    fontFamily: font.textMed,
    fontSize: 14,
    lineHeight: 32,
    color: color.soot,
  },
  heading: {
    fontFamily: font.textBold,
    fontSize: 20,
    lineHeight: 32,
    color: color.soot,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  route: { width: 68, height: 68, borderRadius: 18, backgroundColor: color.padSoft },
  indoor: { margin: 'auto', textAlign: 'center', fontFamily: font.textMed, fontSize: 15, lineHeight: 22, color: color.soot },
  steps: { fontSize: 12 },
  details: { flex: 1 },
  small: { fontFamily: font.text, fontSize: 15, lineHeight: 24, color: color.ash },
  km: { fontFamily: font.numItalic, fontSize: 36, lineHeight: 42 },
  unit: { fontFamily: font.textMed, fontSize: 16, lineHeight: 42, color: color.soot },
  make: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    marginTop: 4,
    paddingHorizontal: 12,
    borderRadius: 15,
    backgroundColor: color.pad,
    fontFamily: font.textBold,
    fontSize: 15,
    lineHeight: 30,
    color: color.soot,
  },
  delete: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  deleteText: { fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.ash },
});
