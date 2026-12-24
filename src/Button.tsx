import { Pressable, StyleSheet, Text } from 'react-native';
import { color, font } from './theme';

/** ปุ่มใหญ่ของหน้าวิ่ง icon คือแสดงแต่อีโมจิ ให้ที่กับปุ่มข้าง ๆ */
export function Button({
  label,
  emoji,
  onPress,
  kind = 'main',
  disabled = false,
  icon = false,
}: {
  label: string;
  emoji: string;
  onPress(): void;
  kind?: 'main' | 'dark' | 'soft';
  disabled?: boolean;
  icon?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, icon && styles.icon, styles[kind], (pressed || disabled) && styles.dim]}
    >
      <Text style={[styles.buttonText, kind === 'main' && styles.mainText, kind === 'dark' && styles.darkText]}>
        {icon ? emoji : `${label} ${emoji}`}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    minHeight: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { flexGrow: 0, flexBasis: 56 },
  main: { backgroundColor: color.ginger },
  dark: { backgroundColor: color.soot },
  soft: { backgroundColor: color.padSoft },
  dim: { opacity: 0.5 },
  buttonText: { fontFamily: font.textBold, fontSize: 18, lineHeight: 28, color: color.soot },
  mainText: { fontSize: 28, lineHeight: 44 },
  darkText: { color: color.fur },
});
