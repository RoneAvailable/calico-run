import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import app from '../app.json';
import { useBack } from './back';
import { historyRows, tickOf, togglePick, type Month } from './history';
import { useInstall } from './install';
import { totalOf } from './journey';
import { COLUMN, useLayout } from './layout';
import { Patch } from './Patches';
import { mood, pet, sound } from './pets';
import { RECENT_DAYS, splitHistory } from './report';
import { seasonAt } from './season';
import { SeasonFace } from './SeasonArt';
import { color, font } from './theme';
import { formatKm, formatPace, formatTime, pace, routeShape, type Run } from './track';

const [version, stage] = app.expo.version.split('-'); // 0.2.0-beta ตัด -beta ออกเมื่อพร้อมใช้จริง ป้ายจะหายเอง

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
  const below = !empty ? 150 : short ? 0 : 300; // 300 เผื่อคำชวนสองบรรทัดบนจอแคบ และปุ่มคู่มือ
  const cat = Math.max(
    58, // จอนอนที่แถบที่อยู่เว็บกินที่ไป ภาพสูง 44 พอให้นิ้วแตะ
    Math.min(empty || !phone ? 280 : 200, short ? width * 0.36 : Infinity, (height - insets.top - insets.bottom - 91 - below) / 0.76),
  );

  // ป้ายเปลี่ยนน้องยื่นพ้นหน้าออกไปได้แค่ขอบคอลัมน์ที่น้องอยู่ จอแนวนอนที่ยังไม่เคยวิ่งมีปุ่มอยู่ข้าง ๆ จึงไม่ยื่น
  const room = beside ? Math.max(280, Math.min(width - insets.left - insets.right, COLUMN * 2) * 0.4) : width;
  const swapRight = short && empty ? 0 : Math.max(short ? -84 : -36, (cat - room) / 2 + 8);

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
    const detail = 'ลบแล้วเอากลับมาไม่ได้ การ์ดที่แต่งไว้ของรอบเหล่านี้กับยอดในรายงานก็หายด้วย และระยะวิ่งรวมจะลดลงนะ';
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
  const guide = (
    <Pressable
      onPress={onGuide}
      accessibilityRole="button"
      accessibilityLabel="คู่มือ"
      style={({ pressed }) => [styles.guide, short && styles.guideShort, pressed && styles.pressed]}
    >
      <Text style={short ? styles.guideText : styles.pill}>{short ? '📖\nคู่มือ' : '📖 คู่มือ'}</Text>
    </Pressable>
  );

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
        <Text style={[styles.tagline, season && width <= 340 && { fontSize: 15 }]}>
          {season === 'christmas' ? `เมอร์รี่คริสต์มาส มาวิ่งกับ${pet.name}กันเถอะ 🎄`
            : season === 'newyear' ? `สวัสดีปีใหม่ วิ่งข้ามปีกับ${pet.name}กันเถอะ 🎆`
              : <>มาวิ่งกับ{pet.name} กันเถอะ 🏃{mood.body}💨</>}
        </Text>
        {empty && (
          <Text style={styles.invite}>🐾 ครบทุกกิโล {pet.name}จะเปรอะเพิ่มหนึ่งรอย</Text>
        )}
        <View style={[styles.go, short && styles.goShort]}>
          <Pressable
            onPress={onStart}
            accessibilityRole="button"
            accessibilityLabel="เริ่มวิ่ง"
            style={({ pressed }) => [styles.start, short && styles.startShort, pressed && styles.pressed]}
          >
            <Text style={styles.startText}>เริ่มวิ่ง 🐾</Text>
          </Pressable>
          {/* จอเตี้ยไม่มีที่ให้อีกบรรทัด คู่มือจึงอยู่ข้างปุ่ม ส่วนปุ่มติดตั้งไปอยู่ในคู่มือ */}
          {short || !install ? (
            guide
          ) : (
            <View style={styles.links}>
              {guide}
              <Pressable onPress={install} accessibilityRole="button" accessibilityLabel="ติดตั้งแอป" style={({ pressed }) => [styles.guide, pressed && styles.pressed]}>
                <Text style={styles.pill}>📲 ติดตั้งแอป</Text>
              </Pressable>
            </View>
          )}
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
          beside && { bottom: short ? -80 : -50, left: -66 },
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
                <>
                  {row.first && (
                    <Text style={[styles.small, styles.fine, styles.older]}>รอบที่เกิน {RECENT_DAYS} วันพับไว้เป็นเดือน</Text>
                  )}
                  <MonthRow
                    month={row.month}
                    open={row.open}
                    tick={picked && tickOf(picked, row.month.runs)}
                    onFold={() => setTouched({ ...touched, [row.month.key]: !row.open })}
                    onToggle={toggle}
                  />
                </>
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
                    <View style={styles.headingRow}>
                      <Text style={styles.heading} accessibilityRole="header">
                        รอยเท้าที่ผ่านมา 🐾
                      </Text>
                      <Pressable
                        onPress={onReport}
                        accessibilityRole="button"
                        accessibilityLabel="ดูรายงานการวิ่ง"
                        style={({ pressed }) => [styles.link, pressed && styles.pressed]}
                      >
                        <Text style={styles.pill}>📊 ดูรายงาน</Text>
                      </Pressable>
                    </View>
                    <View style={styles.tipRow}>
                      <Text style={[styles.small, styles.flex]}>
                        {!picked
                          ? 'เซฟไว้แล้ว แตะทำรูปได้อีก ไม่ต้องวิ่งใหม่'
                          : `แตะรอบที่จะลบ${history.older.length ? ' หรือติ๊กที่เดือนเพื่อเลือกทั้งเดือน' : ''}`}
                      </Text>
                      {!picked && (
                        <Pressable onPress={() => setPicked(new Set())} accessibilityRole="button" style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                          <Text style={styles.pill}>เลือกลบ</Text>
                        </Pressable>
                      )}
                    </View>
                    {/* บอกตั้งแต่รอบแรก การ์ดใบแรกจะได้ไม่หายไปเงียบ ๆ */}
                    <Text style={[styles.small, styles.fine]}>การ์ดที่ไม่ได้แต่งต่อครบ {RECENT_DAYS} วันจะล้างให้เอง แต่รอบวิ่งไม่หาย</Text>
                  </View>
                )}
              </View>
            }
          />
          {picked && (
            <View style={styles.bar}>
              <Pressable onPress={() => setPicked(null)} accessibilityRole="button" style={({ pressed }) => [styles.barButton, pressed && styles.pressed]}>
                <Text style={styles.barText}>เลิกเลือก</Text>
              </Pressable>
              <Pressable
                onPress={askDelete}
                disabled={!picked.size}
                accessibilityRole="button"
                style={({ pressed }) => [styles.barButton, styles.delete, (pressed || !picked.size) && styles.dim]}
              >
                <Text style={[styles.barText, styles.deleteText]} accessibilityLiveRegion="polite">
                  ลบ {picked.size} รอบ
                </Text>
              </Pressable>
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
        <Svg width={16} height={16} viewBox="0 0 16 16">
          <Path d={open ? 'M2 5L8 11L14 5' : 'M5 2L11 8L5 14'} fill="none" stroke={color.soot} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <Text style={[styles.monthText, styles.flex]}>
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
          {tick === null && <Text style={styles.make}>ทำรูป 🎨</Text>}
        </View>
        {tick !== null && (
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
    maxWidth: 140, // น้องตัวเล็กกว่าป้ายได้ ป้ายห้ามโดนตัด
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
  go: { alignSelf: 'stretch', marginTop: 16 },
  goShort: { flexDirection: 'row', gap: 8, marginTop: 8 },
  start: {
    minHeight: 76,
    borderRadius: 26,
    backgroundColor: color.ginger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startShort: { flex: 1, minHeight: 60 },
  startText: { fontFamily: font.textBold, fontSize: 28, lineHeight: 44, color: color.soot },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  guide: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
  guideShort: { alignSelf: 'stretch', width: 60, borderRadius: 20, backgroundColor: color.padSoft },
  guideText: { fontFamily: font.textMed, fontSize: 14, lineHeight: 22, textAlign: 'center', color: color.soot },
  pressed: { opacity: 0.7 },
  past: { marginHorizontal: 20, marginBottom: 4 },
  pastBelow: { marginTop: 16 },
  // จอแคบมากชื่อหัวข้อกับปุ่มไม่พอบรรทัดเดียว ปุ่มลงไปบรรทัดใหม่แทนการบีบกัน
  headingRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  link: { minHeight: 44, justifyContent: 'center' },
  pill: {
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
  tick: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  fine: { fontSize: 13, lineHeight: 21 },
  older: { marginHorizontal: 20, marginTop: 16, marginBottom: 4 },
  month: { paddingVertical: 4 },
  fold: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  monthText: { fontFamily: font.text, fontSize: 16, lineHeight: 26, color: color.soot },
  monthName: { fontFamily: font.textBold },
  bar: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 8, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.fur },
  barButton: { flex: 1, minHeight: 48, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: color.padSoft },
  barText: { fontFamily: font.textBold, fontSize: 17, lineHeight: 27, color: color.soot },
  delete: { backgroundColor: color.soot },
  deleteText: { color: color.fur },
  dim: { opacity: 0.5 },
});
