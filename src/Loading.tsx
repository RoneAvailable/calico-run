import { Text, View } from 'react-native';
import { color, font } from './theme';

/** ระหว่างรอ: รถด่วนเดินกับจุดไข่ปลา */
export function Loading({ label }: { label: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ alignItems: 'center' }}>
      <Text style={{ fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.soot }}>{label}...</Text>
    </View>
  );
}
