import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { useBack } from './back';
import { Button } from './Button';
import { historyRows, tickOf, togglePick, type Month } from './history';
import { Icon } from './Icon';
import { useInstall } from './install';
import { totalOf } from './journey';
import { COLUMN, useLayout } from './layout';
import { Patch } from './Patches';
import { mood, pet, sound } from './pets';
import { splitHistory } from './report';
import { seasonAt } from './season';
import { SeasonFace } from './SeasonArt';
import { barlow, color, font, radius, space, thai } from './theme';
import { formatKm, formatPace, formatTime, pace, routeShape, type Run } from './track';

export function HomeScreen({
  runs,
  onStart,
  onPets,
  onReport,
  onGuide,
  onOpen,
  onDelete,
}: {
  runs: Run[];
  onStart(): void;
  onPets(): void;
  onReport(): void;
  onGuide(): void;
  onOpen(run: Run): void;
  onDelete(runs: Run[]): void;
}) {
  const insets = useSafeAreaInsets();
  const { width, height, wide, short } = useLayout();
  const [season, setSeason] = useState(() => seasonAt(Date.now()));
  useEffect(() => {
    // หน้าแรกอาจเปิดค้างข้ามปี
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      const now = Date.now();
      setSeason(seasonAt(now));
      timer = setTimeout(refresh, new Date(now).setHours(24, 0, 0, 0) - now);
    }
    refresh();
    return () => clearTimeout(timer);
  }, []);
  const empty = runs.length === 0;
  const phone = !wide && !short;
  const beside = !empty && !phone; // รอบที่ผ่านมาย้ายไปอยู่ขวา
  // จอเตี้ย แมวได้เฉพาะที่เหลือจากแถบเมนู ชื่อ และปุ่ม แนวนอนที่ยังไม่เคยวิ่งแมวอยู่ข้างชื่อ จึงไม่แย่งที่กัน
  const below = !empty ? 190 : short ? 0 : 245; // 245 เผื่อคำชวนสองบรรทัดบนจอแคบ
  const cat = Math.max(
    58, // จอนอนที่แถบที่อยู่เว็บกินที่ไป ภาพสูง 44 พอให้นิ้วแตะ
    Math.min(empty || !phone ? 280 : 200, short ? width * 0.36 : Infinity, (height - insets.top - insets.bottom - 91 - below) / 0.76),
  );

  const history = useMemo(() => splitHistory(runs, Date.now()), [runs]);
  const [touched, setTouched] = useState<{ [month: string]: boolean }>({});
  const [picked, setPicked] = useState<Set<string> | null>(null); // null คือไม่ได้กำลังเลือกลบ
  useBack(picked && (() => setPicked(null)));
  const toggle = useCallback((some: Run[]) => setPicked((old) => old && togglePick(old, some)), []);

  function askDelete() {
    const chosen = runs.filter((run) => picked!.has(run.id));
    const remove = () => {
      setPicked(null);
      onDelete(chosen);
    };
    const title = `ลบ ${chosen.length} รอบ รวม ${formatKm(totalOf(chosen))} กม. ไหม${sound} ${mood.shock}`;
    const detail = 'ลบแล้วเอากลับมาไม่ได้ การ์ดที่แต่งไว้ของรอบเหล่านี้กับยอดในสถิติก็หายด้วย และระยะวิ่งรวมจะลดลงนะ';
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n${detail}`)) remove();
      return;
    }
    Alert.alert(title, detail, [
      { text: 'เก็บไว้', style: 'cancel' },
      { text: 'ลบ', style: 'destructive', onPress: remove },
    ]);
  }

  const install = useInstall();
  const hero = (
    <View style={[styles.hero, { paddingTop: insets.top + 12 }, short && empty && styles.heroRow]}>
      <Pressable
        onPress={onPets}
        accessibilityRole="button"
        accessibilityLabel="เปลี่ยนเพื่อนวิ่ง"
        style={({ pressed }) => pressed && styles.pressed}
      >
        {/* ภาพมีขอบใสบนล่าง ตัดออกที่ตัวภาพ กล่องปุ่มจะได้ไม่ซ้อนชื่อแอป */}
        {season ? (
          <View style={{ height: cat * 0.76, justifyContent: 'flex-end', alignItems: 'center', width: cat }}>
            <View style={{ bottom: -cat * 0.07 }}>
              <SeasonFace size={cat * (pet.kind === 'dog' ? 0.72 : 0.83)} season={season} />
            </View>
          </View>
        ) : (
          <Image source={pet.face!} style={{ width: cat, height: cat, marginVertical: -cat * 0.12 }} accessible={false} />
        )}
      </Pressable>
      <View style={[styles.words, short && empty && styles.flex]}>
        <Text style={thai.title} accessibilityRole="header">
          รถด่วน รัน
        </Text>
        <Text style={[thai.body, styles.center]}>
          {season === 'christmas' ? 'เมอร์รี่คริสต์มาส 🎄'
            : season === 'newyear' ? 'สวัสดีปีใหม่ 🎆'
              : `มาวิ่งกับ${pet.name}กันเถอะ`}
        </Text>
        {empty && <Text style={[thai.fine, styles.center]}>ครบทุกกิโล {pet.name}จะเปรอะเพิ่มหนึ่งรอย</Text>}
        <Button label="เริ่มวิ่ง" emoji="🐾" style={styles.start} onPress={onStart} />
        <View style={styles.links}>
          <Button rank="link" label="เปลี่ยนน้อง" onPress={onPets} />
          <Button rank="link" label="คู่มือ" onPress={onGuide} />
          {/* จอเตี้ยลิงก์ที่สามไปทับรอยเปรอะ ปุ่มติดตั้งมีในคู่มือด้วย */}
          {install && !short && <Button rank="link" label="ติดตั้งแอป" onPress={install} />}
        </View>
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
          beside && (short ? { bottom: -80, left: -108 } : { bottom: -50, left: -66 }), // จอเตี้ยลิงก์ใต้ปุ่มลงมาถึงมุมนี้
          !beside && (short ? { bottom: -80, right: -66 } : { top: insets.top + 40, right: -66 }),
        ]}
      >
        <Patch index={1} size={150} />
      </View>
      {!beside && (
        <View style={[styles.patch, { top: insets.top + 14, right: short ? 8 : 70 }]}>
          <Patch index={2} size={34} />
        </View>
      )}
      {/* จอเตี้ยกว่านี้ชื่อแอปเลื่อนขึ้นมาทับที่ของรอยนี้ */}
      {height >= 320 && (
        <View style={[styles.patch, { top: insets.top + (short ? 112 : 158), left: 22 }]}>
          <Patch index={3} size={30} />
        </View>
      )}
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
        <View style={beside ? styles.right : styles.flex}>
          <FlatList
            data={historyRows(history, touched)}
            keyExtractor={(row) => (row.month ? row.month.key : row.run.id)}
            style={styles.flex}
            contentContainerStyle={[{ paddingBottom: 24 }, beside && { paddingTop: insets.top + 12 }, empty && !phone && styles.middle]}
            renderItem={({ item: row }) =>
              row.month ? (
                <MonthRow
                  month={row.month}
                  open={row.open}
                  tick={picked && tickOf(picked, row.month.runs)}
                  onFold={() => setTouched({ ...touched, [row.month.key]: !row.open })}
                  onToggle={toggle}
                />
              ) : (
                <RunRow run={row.run} tick={picked && picked.has(row.run.id)} onOpen={onOpen} onToggle={toggle} />
              )
            }
            ListHeaderComponent={
              <View>
                {phone && patches}
                {!beside && hero}
                {!empty && (
                  <View style={[styles.past, !beside && styles.pastBelow]}>
                    <Text style={thai.heading} accessibilityRole="header">
                      รอยเท้าที่ผ่านมา
                    </Text>
                    <View style={styles.links}>
                      <Button rank="link" label="สถิติ" onPress={onReport} />
                      {!picked && <Button rank="link" label="แก้ไข" onPress={() => setPicked(new Set())} />}
                    </View>
                  </View>
                )}
              </View>
            }
          />
          {picked && (
            <View style={styles.bar}>
              <Button rank="link" label="เลิกเลือก" onPress={() => setPicked(null)} />
              <View style={styles.flex} accessibilityLiveRegion="polite">
                <Button rank="secondary" label={`ลบ ${picked.size} รอบ`} disabled={!picked.size} onPress={askDelete} />
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

type Tick = ReturnType<typeof tickOf>;

function Box({ tick }: { tick: Tick }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Rect x={1.5} y={1.5} width={23} height={23} rx={7} fill={tick ? color.ginger : color.fur} stroke={tick ? color.soot : color.ash} strokeWidth={2} />
      {tick && (
        <Path d={tick === 'mixed' ? 'M8 13H18' : 'M7.5 13.5L11.5 17.5L18.5 9'} fill="none" stroke={color.soot} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </Svg>
  );
}

function MonthRow({ month, open, tick, onFold, onToggle }: { month: Month; open: boolean; tick: Tick | null; onFold(): void; onToggle(runs: Run[]): void }) {
  return (
    <View style={[styles.row, styles.month]}>
      <Pressable onPress={onFold} accessibilityRole="button" aria-expanded={open} style={({ pressed }) => [styles.fold, pressed && styles.pressed]}>
        <Icon name={open ? 'down' : 'next'} size={20} color={color.ash} />
        <Text style={[thai.body, styles.flex]}>
          {/* ช่องว่างแบบตัดบรรทัดไม่ได้ ตัวเลขจะได้ไม่หลุดจากหน่วย */}
          <Text style={styles.monthName}>{month.name}</Text> · {month.runs.length}{'\u00A0'}รอบ · {formatKm(month.distance)}{'\u00A0'}กม.
        </Text>
      </Pressable>
      {tick !== null && (
        <Pressable
          onPress={() => onToggle(month.runs)}
          role="checkbox"
          aria-checked={tick}
          accessibilityLabel={`เลือกทั้งเดือน ${month.name}`}
          style={({ pressed }) => [styles.tick, pressed && styles.pressed]}
        >
          <Box tick={tick} />
        </Pressable>
      )}
    </View>
  );
}

/** tick เป็น null คือไม่ได้กำลังเลือกลบ */
const RunRow = memo(function RunRow({ run, tick, onOpen, onToggle }: {
  run: Run;
  tick: boolean | null;
  onOpen(run: Run): void;
  onToggle(runs: Run[]): void;
}) {
  const date = new Date(run.startedAt).toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const route = routeShape(run.points, 68, 68, 10);

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => (tick === null ? onOpen(run) : onToggle([run]))}
        role={tick === null ? 'button' : 'checkbox'}
        aria-checked={tick ?? undefined}
        accessibilityHint={tick === null ? 'เปิดการ์ดของรอบนี้' : undefined}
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
              ลู่วิ่ง{run.steps ? `\n${run.steps.toLocaleString('th-TH')}\nก้าว` : ''}
            </Text>
          )}
        </View>
        <View style={styles.details}>
          <Text style={thai.fine}>{date}</Text>
          <Text style={styles.unit}>
            <Text style={barlow.medium}>{formatKm(run.distance)}</Text> กม.
          </Text>
          <Text style={thai.fine}>
            เวลา {formatTime(run.activeMs)}
            {'   '}
            {formatPace(pace(run.distance, run.activeMs))}{'\u00A0'}นาที/กม.
          </Text>
        </View>
        {tick === null ? (
          <Icon name="next" size={20} color={color.ash} />
        ) : (
          <View style={styles.tick}>
            <Box tick={tick} />
          </View>
        )}
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur, overflow: 'hidden' },
  columns: { flex: 1, flexDirection: 'row', width: '100%', maxWidth: COLUMN * 2, alignSelf: 'center' },
  flex: { flex: 1 },
  // รอบที่ผ่านมาได้ที่มากกว่า เวลากับเพซจะได้อยู่บรรทัดเดียว
  left: { flex: 1, minWidth: 280 },
  right: { flex: 1, flexGrow: 1.5, maxWidth: COLUMN }, // ScrollView ของเว็บตั้ง flexGrow ไว้เอง ใส่แค่ flex: 1.5 ไม่มีผล
  middle: { flexGrow: 1, justifyContent: 'center' },
  hero: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', alignItems: 'center', paddingHorizontal: space.edge },
  heroRow: { maxWidth: COLUMN * 1.5, flexDirection: 'row', gap: space.edge },
  words: { alignSelf: 'stretch', alignItems: 'center' },
  center: { textAlign: 'center' },
  patch: { position: 'absolute' },
  start: { alignSelf: 'stretch', marginTop: space.control },
  links: { flexDirection: 'row', gap: space.edge },
  pressed: { opacity: 0.7 },
  // จอแคบมากชื่อหัวข้อกับลิงก์ไม่พอบรรทัดเดียว ลิงก์ลงไปบรรทัดใหม่แทนการบีบกัน
  past: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: space.edge },
  pastBelow: { marginTop: space.control },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: space.edge,
    paddingVertical: space.control,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.control },
  route: { width: 68, height: 68, borderRadius: radius.box, backgroundColor: color.padSoft },
  indoor: { ...thai.fine, margin: 'auto', textAlign: 'center', color: color.soot },
  details: { flex: 1 },
  unit: { ...thai.body, lineHeight: barlow.medium.lineHeight },
  tick: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  month: { paddingVertical: 4 },
  fold: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.inside },
  monthName: { fontFamily: font.textBold },
  bar: { flexDirection: 'row', gap: space.edge, paddingHorizontal: space.edge, paddingVertical: space.inside, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.fur },
});
