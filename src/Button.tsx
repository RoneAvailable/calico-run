import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { color, font, radius, space, thai } from './theme';

/**
 * primary มีได้ปุ่มเดียวต่อหน้า และเป็นปุ่มเดียวที่ใส่อีโมจิ · secondary เป็นกรอบ · link เป็นข้อความ
 * name คือชื่อให้อ่านออกเสียงเมื่อ label สั้นไป ต้องมีคำใน label อยู่ด้วย · style ใช้จัดที่ทางเท่านั้น
 */
export function Button({ label, name = label, emoji, rank = 'primary', disabled = false, style, onPress }: {
  label: string;
  name?: string;
  emoji?: string;
  rank?: 'primary' | 'secondary' | 'link';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress(): void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={name}
      style={({ pressed }) => [styles.button, styles[rank], style, (pressed || disabled) && styles.dim]}
    >
      <Text style={rank === 'link' ? styles.linkText : [styles.text, rank === 'secondary' && styles.quiet]}>{emoji ? `${label} ${emoji}` : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  primary: { minHeight: 56, paddingHorizontal: space.edge, borderRadius: radius.button, backgroundColor: color.ginger },
  secondary: { minHeight: 48, paddingHorizontal: space.edge, borderRadius: radius.button, borderWidth: 2, borderColor: color.soot },
  link: { minWidth: 44, minHeight: 44 },
  text: { ...thai.heading, textAlign: 'center' },
  quiet: { fontFamily: font.textMed },
  // เส้นใต้เป็นขอบกล่อง ไม่ใช้ขีดเส้นใต้ของตัวหนังสือ มันตัดผ่านสระอุ สระอู
  linkText: { ...thai.label, borderBottomWidth: 2, borderBottomColor: color.ginger },
  dim: { opacity: 0.5 },
});
