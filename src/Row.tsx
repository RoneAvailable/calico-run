import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from './Icon';
import { color, space, thai } from './theme';

/** แถวข้อความที่แตะแล้วเปิด ใส่ open เมื่อกางอยู่ในหน้าเดิม ไม่ใส่คือพาไปหน้าอื่น · children อยู่ชิดลูกศร เช่นจำนวน */
export function Row({ label, open, onPress, style, children }: { label: string; open?: boolean; onPress(): void; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" aria-expanded={open} style={({ pressed }) => [styles.row, style, pressed && styles.pressed]}>
      <Text style={styles.label}>{label}</Text>
      {children}
      <Icon name={open ? 'down' : 'next'} size={20} color={color.ash} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.inside, minHeight: 56, paddingVertical: space.inside, borderBottomWidth: 1, borderBottomColor: color.line },
  label: { ...thai.label, flex: 1 },
  pressed: { opacity: 0.5 },
});
