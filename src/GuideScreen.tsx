import { useRef, type ReactNode } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useBack } from './back';
import { Button } from './Button';
import { device } from './device';
import { GUIDE } from './guide';
import { Header } from './Header';
import { Icon } from './Icon';
import { useInstall } from './install';
import { COLUMN, useLayout } from './layout';
import { mood, pet, READY, sound } from './pets';
import { Row } from './Row';
import type { Tab } from './TabBar';
import { barlow, color, font, radius, space, thai } from './theme';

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
        <Header onBack={onBack}>
          <Button rank="link" label="สารบัญ" onPress={() => jump(0)} />
        </Header>
      </View>
      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={[styles.column, styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.cover}>
          <Image source={pet.face!} style={short ? styles.faceShort : styles.face} accessible={false} />
          <View style={styles.flex}>
            <Text style={thai.title} accessibilityRole="header">
              คู่มือ
            </Text>
            <Text style={thai.body}>{`ฉบับ${pet.name}พาทัวร์${sound}`}</Text>
          </View>
        </View>
        {MANUAL_PDF !== '' && <Button rank="secondary" label="ดาวน์โหลดคู่มือ PDF" onPress={() => Linking.openURL(MANUAL_PDF)} />}
        <View style={styles.contents}>
          {GUIDE.map(({ id, title }) => (
            <Row key={id} label={whole(title)} style={styles.entry} onPress={() => jump(tops.current[id])} />
          ))}
        </View>
        {GUIDE.map((section) => (
          <View key={section.id} onLayout={(e) => (tops.current[section.id] = e.nativeEvent.layout.y)} style={styles.section}>
            <View style={styles.heading}>
              <Text style={thai.heading} accessibilityRole="header">
                {whole(section.title)}
              </Text>
              {section.star && <Icon name="star" size={18} color={color.ginger} />}
            </View>
            {ART[section.id]}
            {section.id === 'install' && install && <Button label="ติดตั้งแอป" onPress={install} />}
            {section.lines.map((line, i) => {
              // ฟีเจอร์เด่นมีอีโมจิของตัวเอง ใช้แทนจุดหน้าข้อ
              const [icon, text] = section.id === 'best' ? line.split(/ (.*)/) : [null, line];
              return <Step key={i} line={text} mark={section.steps ? i + 1 : icon} />;
            })}
          </View>
        ))}
        <Text style={[thai.fine, styles.credit]}>ผลิตโดยบ้านน้องปี๊ปปี๊ป</Text>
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
      <Text style={[thai.body, styles.flex]}>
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
      style={[styles.art, styles.tiles]}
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
      <Icon name="next" size={20} />
      <Tile label={android ? 'ติดตั้ง' : 'เพิ่มไปยังโฮม'}>
        <Rect x={9} y={9} width={26} height={26} rx={7} {...PEN} />
        <Path d="M22 16V28M16 22H28" {...PEN} />
      </Tile>
      <Icon name="next" size={20} />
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

/** ลำดับปุ่มของหน้าวิ่ง สีเดียวกับปุ่มจริง */
function Buttons() {
  return (
    <View style={styles.art} accessible accessibilityRole="image" accessibilityLabel="ลำดับปุ่ม เริ่มวิ่ง พัก แล้วจบการวิ่ง">
      <Text style={styles.button}>เริ่มวิ่ง 🐾</Text>
      <Icon name="next" size={20} />
      <Text style={styles.button}>พัก {mood.rest}</Text>
      <Icon name="next" size={20} />
      <Text style={[styles.button, styles.quiet]}>จบการวิ่ง</Text>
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
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: space.edge },
  header: { paddingVertical: 4 },
  content: { paddingTop: 4 },
  cover: { flexDirection: 'row', alignItems: 'center', gap: space.control },
  face: { width: 104, height: 104 },
  faceShort: { width: 72, height: 72 },
  contents: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: space.control },
  entry: { width: '47%' },
  section: { gap: space.inside, paddingTop: space.between },
  heading: { flexDirection: 'row', alignItems: 'center', gap: space.inside },
  step: { flexDirection: 'row', gap: space.inside },
  number: { ...barlow.small, width: 20 },
  mark: { ...thai.body, width: 24, textAlign: 'center' },
  dot: { width: 8, height: 8, marginTop: 9, marginHorizontal: 6, borderRadius: 4, backgroundColor: color.ginger },
  name: { fontFamily: font.textBold },
  art: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.inside, paddingVertical: space.control, paddingHorizontal: space.inside, borderRadius: radius.box, backgroundColor: color.padSoft },
  tiles: { flexWrap: 'nowrap', gap: 4 },
  tile: { flex: 1, maxWidth: 88, alignItems: 'center', gap: 4 },
  icon: { width: 56, height: 56, borderRadius: radius.box, backgroundColor: color.fur, alignItems: 'center', justifyContent: 'center' },
  iconFace: { width: 48, height: 48 },
  tileText: { ...thai.fine, textAlign: 'center', color: color.soot },
  button: { ...thai.fine, overflow: 'hidden', paddingHorizontal: 12, borderRadius: radius.chip, backgroundColor: color.ginger, fontFamily: font.textBold, lineHeight: 36, color: color.soot },
  quiet: { borderWidth: 2, borderColor: color.soot, backgroundColor: color.fur, lineHeight: 32 },
  credit: { marginTop: space.between },
});
