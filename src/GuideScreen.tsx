import { useRef, type ReactNode } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useBack } from './back';
import { device } from './device';
import { GUIDE } from './guide';
import { useInstall } from './install';
import { COLUMN, useLayout } from './layout';
import { mood, pet, READY, sound } from './pets';
import type { Tab } from './TabBar';
import { color, font } from './theme';

const MANUAL_PDF: string = ''; // ลิงก์ไฟล์คู่มือ PDF ใส่แล้วปุ่มดาวน์โหลดขึ้นเอง

const ART: { [id: string]: ReactNode } = {
  install: <Install />,
  run: <Buttons />,
  journey: <Rail />,
};

export function GuideScreen({ from, onBack }: { from: Tab; onBack(): void }) {
  useBack(onBack, from === 'home' ? 1 : 2); // กลับไปแท็บอื่น ยังถอยต่อไปหน้าแรกได้
  const install = useInstall();
  const insets = useSafeAreaInsets();
  const { short } = useLayout();
  const scroll = useRef<ScrollViewInstance>(null);
  const tops = useRef<{ [id: string]: number }>({});
  const jump = (y: number) => scroll.current?.scrollTo({ y, animated: false });

  return (
    <View style={[styles.page, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={[styles.header, styles.column]}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="กลับ" style={styles.link}>
          <Text style={styles.linkText}>🏠 กลับ</Text>
        </Pressable>
        <Pressable onPress={() => jump(0)} accessibilityRole="button" accessibilityLabel="สารบัญ" style={styles.link}>
          <Text style={styles.linkText}>สารบัญ ⬆️</Text>
        </Pressable>
      </View>
      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={[styles.column, styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.cover}>
          <Image source={pet.face!} style={short ? styles.faceShort : styles.face} accessible={false} />
          <View style={styles.flex}>
            <Text style={styles.title} accessibilityRole="header">
              คู่มือ 📖
            </Text>
            {/* ขึ้นบรรทัดเอง เพราะเบราว์เซอร์ตัดกลางชื่อน้อง */}
            <Text style={styles.small}>{`ฉบับ${pet.name}พาทัวร์${sound}\nอยากรู้เรื่องไหนแตะเลย`}</Text>
          </View>
        </View>
        {MANUAL_PDF !== '' && (
          <Pressable onPress={() => Linking.openURL(MANUAL_PDF)} accessibilityRole="link" style={({ pressed }) => [styles.download, pressed && styles.pressed]}>
            <Text style={styles.linkText}>ดาวน์โหลดคู่มือ PDF 📄</Text>
          </Pressable>
        )}
        <View style={styles.contents}>
          {GUIDE.map(({ id, emoji, title }) => (
            <Pressable
              key={id}
              onPress={() => jump(tops.current[id])}
              accessibilityRole="button"
              accessibilityLabel={title}
              style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
            >
              <Text style={styles.chipText}>
                {emoji} {title}
              </Text>
            </Pressable>
          ))}
        </View>
        {GUIDE.map((section) => (
          <View key={section.id} onLayout={(e) => (tops.current[section.id] = e.nativeEvent.layout.y)} style={styles.section}>
            <Text style={styles.heading} accessibilityRole="header">
              {section.title} {section.emoji}
              {section.star && ' ⭐'}
            </Text>
            {ART[section.id]}
            {section.id === 'install' && install && (
              <Pressable onPress={install} accessibilityRole="button" accessibilityLabel="ติดตั้งแอป" style={({ pressed }) => [styles.download, pressed && styles.pressed]}>
                <Text style={styles.linkText}>ติดตั้งแอป 📲</Text>
              </Pressable>
            )}
            {section.lines.map((line, i) => {
              // ฟีเจอร์เด่นมีอีโมจิของตัวเอง ใช้แทนจุดหน้าข้อ
              const [icon, text] = section.id === 'best' ? line.split(/ (.*)/) : [null, line];
              return <Step key={i} line={text} mark={section.steps ? i + 1 : icon} />;
            })}
          </View>
        ))}
        <Text style={styles.credit}>ผลิตโดยบ้านน้องปี๊ปปี๊ป</Text>
      </ScrollView>
    </View>
  );
}

// เบราว์เซอร์ไม่รู้จักคำนี้ ตัดบรรทัดกลางคำ อักขระกว้างศูนย์กันไว้
const whole = (line: string) => line.replaceAll('สตอรี่', 'ส\u2060ตอ\u2060รี่');

function Step({ line, mark }: { line: string; mark: number | string | null }) {
  return (
    <View style={styles.step}>
      {mark ? <Text style={typeof mark === 'number' ? styles.number : styles.mark}>{mark}</Text> : <View style={styles.dot} />}
      <Text style={[styles.body, styles.flex]}>
        {whole(line).split('"').map((part, i) => (i % 2 ? <Text key={i} style={styles.name}>{part}</Text> : part))}
      </Text>
    </View>
  );
}

const PEN = { fill: 'none', stroke: color.soot, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** ปุ่มที่ต้องหาในเบราว์เซอร์ iPhone อยู่ในแผ่นแชร์ Android อยู่ในเมนูจุดสามจุด */
function Install() {
  const android = device.system === 'android';
  return (
    <View
      style={styles.art}
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        android
          ? 'แตะปุ่มจุดสามจุดเรียงตั้ง แล้วแตะติดตั้ง'
          : 'แตะปุ่มแชร์รูปสี่เหลี่ยมมีลูกศรชี้ขึ้น แล้วแตะเพิ่มไปยังหน้าจอโฮมรูปสี่เหลี่ยมมีเครื่องหมายบวก'
      }
    >
      {android ? (
        <Tile label="จุดสามจุด">
          <Path d="M22 10V10.1M22 22V22.1M22 34V34.1" {...PEN} strokeWidth={6} />
        </Tile>
      ) : (
        <Tile label="แชร์">
          <Path d="M14 18H11V38H33V18H30M22 28V7M15 13L22 6L29 13" {...PEN} />
        </Tile>
      )}
      <Next />
      <Tile label={android ? 'ติดตั้ง' : 'เพิ่มไปยังโฮม'}>
        <Rect x={9} y={9} width={26} height={26} rx={7} {...PEN} />
        <Path d="M22 16V28M16 22H28" {...PEN} />
      </Tile>
      <Next />
      <View style={styles.tile}>
        <View style={[styles.icon, { backgroundColor: READY[0].palette.pad }]}>
          {/* ไอคอนบนหน้าจอโฮมเป็นหน้ารถด่วนเสมอ ไม่เปลี่ยนตามน้อง */}
          <Image source={READY[0].face!} style={styles.iconFace} accessible={false} />
        </View>
        <Text style={styles.tileText}>เปิดจากนี่</Text>
      </View>
    </View>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.tile}>
      <View style={styles.icon}>
        <Svg width={44} height={44} viewBox="0 0 44 44">
          {children}
        </Svg>
      </View>
      <Text style={styles.tileText}>{label}</Text>
    </View>
  );
}

function Next() {
  return (
    <Svg width={14} height={20} viewBox="0 0 14 20" style={styles.next}>
      <Path d="M3 3L11 10L3 17" {...PEN} />
    </Svg>
  );
}

/** ลำดับปุ่มของหน้าวิ่ง สีเดียวกับปุ่มจริง */
function Buttons() {
  return (
    <View style={styles.art} accessible accessibilityRole="image" accessibilityLabel="ลำดับปุ่ม เริ่มวิ่ง พัก แล้วจบการวิ่ง">
      <Text style={styles.button}>เริ่มวิ่ง 🐾</Text>
      <Next />
      <Text style={styles.button}>พัก {mood.rest}</Text>
      <Next />
      <Text style={[styles.button, styles.dark]}>จบการวิ่ง 🏁</Text>
    </View>
  );
}

/** ราง สถานีที่ผ่านแล้ว รถด่วน และสถานีถัดไป */
function Rail() {
  return (
    <View style={styles.art} accessible accessibilityRole="image" accessibilityLabel="รถด่วนวิ่งบนรางไปหาสถานีถัดไป">
      <Svg width={260} height={64} viewBox="0 0 260 64">
        <Line x1={6} x2={254} y1={52} y2={52} stroke={color.line} strokeWidth={14} strokeDasharray="5 9" />
        <Line x1={6} x2={254} y1={48} y2={48} stroke={color.pad} strokeWidth={4} />
        <Line x1={6} x2={128} y1={48} y2={48} stroke={color.ginger} strokeWidth={4} />
        <Circle cx={30} cy={48} r={8} fill={color.ginger} stroke={color.soot} strokeWidth={3} />
        <Circle cx={226} cy={48} r={8} fill={color.fur} stroke={color.ash} strokeWidth={3} />
        <Path d="M98 46V26C98 14 104 10 114 10H142C152 10 158 14 158 26V46Z" {...PEN} fill={color.ginger} />
        <Path d="M100 14L101 2L112 9M156 14L155 2L144 9" {...PEN} fill={color.soot} />
        <Rect x={108} y={18} width={40} height={13} rx={4} {...PEN} fill={color.fur} />
        <Circle cx={112} cy={39} r={2.500} fill={color.soot} />
        <Circle cx={144} cy={39} r={2.500} fill={color.soot} />
        <Path d="M218 30H234M226 30V22M219 8H233V22H219Z" {...PEN} fill={color.eye} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  link: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: font.textBold, fontSize: 17, lineHeight: 27, color: color.soot },
  content: { paddingTop: 4 },
  cover: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  face: { width: 104, height: 104 },
  faceShort: { width: 72, height: 72 },
  title: { fontFamily: font.textBold, fontSize: 26, lineHeight: 42, color: color.soot },
  small: { fontFamily: font.text, fontSize: 15, lineHeight: 24, color: color.ash },
  download: { minHeight: 52, marginTop: 8, borderRadius: 18, backgroundColor: color.ginger, alignItems: 'center', justifyContent: 'center' },
  contents: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 16, backgroundColor: color.padSoft, justifyContent: 'center' },
  chipText: { fontFamily: font.textMed, fontSize: 15, lineHeight: 24, color: color.soot },
  section: { gap: 10, paddingTop: 20, paddingBottom: 4 },
  heading: { fontFamily: font.textBold, fontSize: 21, lineHeight: 34, color: color.soot },
  step: { flexDirection: 'row', gap: 10 },
  number: {
    overflow: 'hidden',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: color.ginger,
    fontFamily: font.num,
    fontSize: 17,
    lineHeight: 26,
    textAlign: 'center',
    color: color.soot,
  },
  mark: { width: 26, fontSize: 18, lineHeight: 26, textAlign: 'center' },
  dot: { width: 8, height: 8, marginTop: 9, marginHorizontal: 9, borderRadius: 4, backgroundColor: color.ginger },
  body: { fontFamily: font.text, fontSize: 16, lineHeight: 26, color: color.soot },
  name: { fontFamily: font.textBold },
  art: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 20, backgroundColor: color.padSoft },
  tile: { width: 72, alignItems: 'center', gap: 4 },
  icon: { width: 56, height: 56, borderRadius: 14, backgroundColor: color.fur, alignItems: 'center', justifyContent: 'center' },
  iconFace: { width: 48, height: 48 },
  tileText: { fontFamily: font.textMed, fontSize: 12, lineHeight: 20, color: color.soot },
  next: { marginHorizontal: 2 },
  button: { overflow: 'hidden', paddingHorizontal: 12, borderRadius: 14, backgroundColor: color.ginger, fontFamily: font.textBold, fontSize: 15, lineHeight: 38, color: color.soot },
  dark: { backgroundColor: color.soot, color: color.fur },
  pressed: { opacity: 0.7 },
  credit: { marginTop: 28, textAlign: 'center', fontFamily: font.text, fontSize: 14, lineHeight: 22, color: color.ash },
});
