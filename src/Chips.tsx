import { useEffect, useLayoutEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useLayout } from './layout';
import { clamp } from './stickers';
import { color, radius, space, thai } from './theme';

/** name คือชื่อให้อ่านออกเสียงเมื่อ label สั้นไป ต้องมีคำใน label อยู่ด้วย */
export function Chip({ label, name, compact, selected, onPress }: { label: string; compact?: boolean; name?: string; selected: boolean; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected }}
      aria-pressed={selected}
      onPress={onPress}
      style={styles.touch}
    >
      <View style={[styles.chip, compact && { paddingHorizontal: 4 }, selected && { borderColor: color.soot, backgroundColor: color.soot }]}>
        <Text style={[compact ? styles.small : thai.label, selected && { color: color.fur }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const places = new Map<string, number>(); // แถวที่มีชื่อเลื่อนค้างไว้ตรงไหน จำจนปิดแอป

/** แถวเลื่อนข้าง ใส่ name แล้วจำที่เลื่อนค้างไว้ และเมื่อ shown เปลี่ยน ชิ้นที่เลือกอยู่จะถูกเลื่อนมาให้เห็นทั้งชิ้น */
export function Chips({ children, name, shown, style }: { children: ReactNode; name?: string; shown?: string; style?: StyleProp<ViewStyle> }) {
  const { width, wide, short } = useLayout();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const reach = () => {
    // shortcut: บนแอป iOS จริงไม่เลื่อนให้ ต้องวัดด้วย onLayout เมื่อออกแอป
    if (!name || Platform.OS !== 'web') return;
    const row = scroll.current!.getScrollableNode() as unknown as HTMLElement;
    const on = row.querySelector<HTMLElement>('[aria-pressed=true]');
    const x = places.get(name) ?? 0;
    if (row.contains(document.activeElement)) on?.focus({ preventScroll: true });
    row.scrollLeft = on ? clamp(x, on.offsetLeft + on.offsetWidth + space.edge - row.clientWidth, on.offsetLeft - space.edge) : x;
  };
  useLayoutEffect(reach, [name, shown, width]);
  // เลือกจากหน้ารวมแล้ว Modal คืนโฟกัสให้ปุ่มท้ายแถวหลัง layout effect เบราว์เซอร์เลื่อนไปหาปุ่มนั้น (Safari เลื่อนทีหลังอีก) จึงย้ายโฟกัสมาที่ชิ้นที่เลือก
  useEffect(reach, [name, shown, width]);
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
  chips: { columnGap: space.inside, paddingHorizontal: space.edge },
  wrap: { width: '100%', flexWrap: 'wrap' }, // จอใหญ่ขึ้นบรรทัดใหม่ เมาส์เลื่อนข้างไม่ถนัด
  touch: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, // ชิปเห็นสูง 36 แต่นิ้วแตะได้ 44
  small: { ...thai.fine, color: color.soot },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1.5, borderColor: color.ash, borderRadius: radius.chip },
});
