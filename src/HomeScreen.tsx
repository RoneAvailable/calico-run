import { Alert, FlatList, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Patch } from './Patches';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace, routeShape, type Run } from './track';

export function HomeScreen({
  runs,
  onStart,
  onOpen,
  onDelete,
}: {
  runs: Run[];
  onStart(): void;
  onOpen(run: Run): void;
  onDelete(run: Run): void;
}) {
  const insets = useSafeAreaInsets();
  const empty = runs.length === 0;
  const cat = empty ? 280 : 200;

  return (
    <FlatList
      data={runs}
      keyExtractor={(run) => run.id}
      style={styles.page}
      contentContainerStyle={{ paddingBottom: 24 }}
      renderItem={({ item }) => <RunRow run={item} onOpen={onOpen} onDelete={onDelete} />}
      ListHeaderComponent={
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <View style={[styles.patch, { top: -50, left: -90 }]}>
            <Patch index={0} size={210} />
          </View>
          {/* รอยดำต้องอยู่ต่ำกว่าแถบสถานะ ไม่งั้นบังนาฬิกาของเครื่อง */}
          <View style={[styles.patch, { top: insets.top + 40, right: -66 }]}>
            <Patch index={1} size={150} />
          </View>
          <View style={[styles.patch, { top: insets.top + 14, right: 70 }]}>
            <Patch index={2} size={34} />
          </View>
          <View style={[styles.patch, { top: insets.top + 158, left: 22 }]}>
            <Patch index={3} size={30} />
          </View>
          <Image
            source={require('../assets/cat.png')}
            style={{ width: cat, height: cat, marginVertical: -cat * 0.12 }}
            accessible={false}
          />
          <Text style={styles.name} accessibilityRole="header">
            รถด่วน รัน
          </Text>
          <Text style={styles.tagline}>มาวิ่งกับรถด่วน กันเถอะ 🏃🐈💨</Text>
          {empty && (
            <Text style={styles.invite}>ครบทุกกิโล รถด่วนจะเปรอะเพิ่มหนึ่งรอย 🐾</Text>
          )}
          <Pressable
            onPress={onStart}
            accessibilityRole="button"
            accessibilityLabel="เริ่มวิ่ง"
            style={({ pressed }) => [styles.start, pressed && styles.pressed]}
          >
            <Text style={styles.startText}>เริ่มวิ่ง 🐾</Text>
          </Pressable>
          {!empty && (
            <Text style={styles.heading} accessibilityRole="header">
              รอยเท้าที่ผ่านมา 🐾
            </Text>
          )}
        </View>
      }
    />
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
    const title = `ลบรอบวันที่ ${date} ไหมเมี้ยว 🙀`;
    const detail = 'ลบแล้วเอากลับมาไม่ได้ และระยะสะสมของรถด่วนจะลดลงด้วยนะ';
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
  page: { flex: 1, backgroundColor: color.fur },
  header: { alignItems: 'center', paddingHorizontal: 20 },
  patch: { position: 'absolute' },
  name: { fontFamily: font.textBold, fontSize: 36, lineHeight: 56, color: color.soot },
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
  startText: { fontFamily: font.textBold, fontSize: 28, lineHeight: 44, color: color.soot },
  pressed: { opacity: 0.7 },
  heading: {
    alignSelf: 'flex-start',
    marginTop: 32,
    marginBottom: 4,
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
  details: { flex: 1 },
  small: { fontFamily: font.text, fontSize: 15, lineHeight: 24, color: color.ash },
  km: { fontFamily: font.numItalic, fontSize: 36, lineHeight: 42 },
  unit: { fontFamily: font.textMed, fontSize: 16, lineHeight: 42, color: color.soot },
  delete: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  deleteText: { fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.ash },
});
