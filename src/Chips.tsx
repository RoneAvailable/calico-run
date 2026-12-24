import { useLayoutEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { useLayout } from './layout';
import { clamp } from './stickers';
import { color, font } from './theme';

/** name คือชื่อให้อ่านออกเสียงเมื่อ label เป็นอีโมจิตัวเดียว ชิปจะเหลือเป็นวงกลม */
export function Chip({ label, name, selected, onPress }: { label: string; name?: string; selected: boolean; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected }}
      aria-pressed={selected}
      onPress={onPress}
      style={[styles.chip, name !== undefined && styles.round, selected && { borderColor: color.soot, backgroundColor: color.soot }]}
    >
      <Text style={[styles.chipText, selected && { color: color.fur }]}>{label}</Text>
    </Pressable>
  );
}

const EDGE = 20;
const places = new Map<string, number>(); // แถวที่มีชื่อเลื่อนค้างไว้ตรงไหน จำจนปิดแอป

/** แถวเลื่อนข้าง ใส่ name แล้วจำที่เลื่อนค้างไว้ และเมื่อ shown เปลี่ยน ชิ้นที่เลือกอยู่จะถูกเลื่อนมาให้เห็นทั้งชิ้น */
export function Chips({ children, name, shown, style }: { children: ReactNode; name?: string; shown?: string; style?: StyleProp<ViewStyle> }) {
  const { width, wide, short } = useLayout();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useLayoutEffect(() => {
    // shortcut: บนแอป iOS จริงไม่เลื่อนให้ ต้องวัดด้วย onLayout เมื่อออกแอป
    if (!name || Platform.OS !== 'web') return;
    const row = scroll.current!.getScrollableNode() as unknown as HTMLElement;
    const on = row.querySelector<HTMLElement>('[aria-pressed=true]');
    const x = places.get(name) ?? 0;
    row.scrollLeft = on ? clamp(x, on.offsetLeft + on.offsetWidth + EDGE - row.clientWidth, on.offsetLeft - EDGE) : x;
  }, [name, shown, width]);
  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onScroll={name ? (e) => void places.set(name, e.nativeEvent.contentOffset.x) : undefined}
      scrollEventThrottle={100}
      contentContainerStyle={[styles.chips, style ?? (wide && !short && styles.wrap)]}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { gap: 8, paddingHorizontal: EDGE },
  wrap: { width: '100%', flexWrap: 'wrap' }, // จอใหญ่ขึ้นบรรทัดใหม่ เมาส์เลื่อนข้างไม่ถนัด
  chip: { minWidth: 44, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1.5, borderColor: color.ash, borderRadius: 22 },
  round: { alignItems: 'center', paddingHorizontal: 0 },
  chipText: { fontFamily: font.textMed, fontSize: 15, lineHeight: 24, color: color.soot },
});
