import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { useBack } from './back';
import { pet } from './pets';
import { color, font, thai } from './theme';

const TABS = [
  { name: 'home', label: 'ออกวิ่ง', Icon: Paw },
  { name: 'journey', label: 'ทริปรถด่วน', Icon: Train },
  { name: 'feedback', label: `บอก${pet.name}`, Icon: Bubble },
] as const;
export type Tab = (typeof TABS)[number]['name'];

/** news คือแท็บที่มีของใหม่ยังไม่ได้เปิดดู ขึ้นจุดที่ไอคอน */
export function TabBar({ tab, news, onChange }: { tab: Tab; news?: Tab; onChange(tab: Tab): void }) {
  const insets = useSafeAreaInsets();
  useBack(tab !== 'home' && (() => onChange('home')));
  return (
    <View role="tablist" style={[styles.bar, { paddingBottom: insets.bottom + 4 }]}>
      {TABS.map(({ name, label, Icon }) => {
        const on = tab === name;
        return (
          <Pressable
            key={name}
            onPress={() => onChange(name)}
            role="tab"
            aria-selected={on}
            accessibilityLabel={news === name ? `${label} มีคำตอบใหม่` : label}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <View style={[styles.icon, on && styles.iconOn]}>
              <Icon on={on} />
              {news === name && <View style={styles.dot} />}
            </View>
            <Text style={[styles.label, on && styles.labelOn]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** อุ้งเท้าสามสี สีขึ้นเฉพาะแท็บที่เลือกอยู่ */
function Paw({ on }: { on: boolean }) {
  const ginger = on ? color.ginger : color.ash;
  const soot = on ? color.soot : color.ash;
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      <Path d="M14 13c4 0 8 5 8 8.500c0 3-2.5 4-4.5 3.500c-1.5-.4-2.300-1-3.5-1s-2 .6-3.5 1c-2 .5-4.5-.5-4.5-3.500c0-3.5 4-8.5 8-8.500z" fill={ginger} />
      <Ellipse cx={4.5} cy={13} rx={2.8} ry={3.5} fill={ginger} />
      <Ellipse cx={10} cy={6.5} rx={3} ry={3.8} fill={soot} />
      <Ellipse cx={18} cy={6.5} rx={3} ry={3.8} fill={soot} />
      <Ellipse cx={23.5} cy={13} rx={2.8} ry={3.5} fill={ginger} />
    </Svg>
  );
}

/** หัวรถจักรมีหูแมว */
function Train({ on }: { on: boolean }) {
  const line = on ? color.soot : color.ash;
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      <Path d="M5 11L5.5 2L12 6Z" fill={line} />
      <Path d="M23 11L22.5 2L16 6Z" fill={line} />
      <Path d="M5 22V12C5 7 9 5 14 5S23 7 23 12V22Z" fill={on ? color.ginger : color.fur} stroke={line} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M8.5 10.500H19.500V15H8.500Z" fill={color.fur} stroke={line} strokeWidth={1.5} strokeLinejoin="round" />
      <Circle cx={9} cy={18.5} r={1.5} fill={line} />
      <Circle cx={19} cy={18.5} r={1.5} fill={line} />
      <Path d="M3 26L6 22H22L25 26Z" fill={line} />
    </Svg>
  );
}

/** กรอบคำพูดมีหูแมว */
function Bubble({ on }: { on: boolean }) {
  const line = on ? color.soot : color.ash;
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      <Path d="M4 12L4.5 2.500L12 8Z" fill={on ? color.ginger : color.ash} />
      <Path d="M24 12L23.5 2.500L16 8Z" fill={line} />
      <Path
        d="M14 7C20.5 7 25 10.5 25 15.500S20.5 23 14 23c-1.300 0-2.5-.1-3.600-.4L5 26l1.200-5.500C4.200 19.200 3 17.5 3 15.500C3 10.5 7.5 7 14 7Z"
        fill={color.fur}
        stroke={line}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Circle cx={10} cy={15} r={1.8} fill={line} />
      <Circle cx={18} cy={15} r={1.8} fill={line} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: 6,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: color.line,
    backgroundColor: color.fur,
  },
  tab: { flex: 1, maxWidth: 160, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 60, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: color.padSoft },
  // ขอบเข้มไว้ เพราะสีหลักของน้องบางตัวอ่อนจนกลืนกับพื้นขาว
  dot: { position: 'absolute', top: 0, right: 10, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: color.soot, backgroundColor: color.ginger },
  label: { ...thai.fine, fontFamily: font.textMed },
  labelOn: { fontFamily: font.textBold, color: color.soot },
  pressed: { opacity: 0.7 },
});
