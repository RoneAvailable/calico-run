import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { thai } from './theme';

/** แถวบนของหน้าที่กลับได้ children คือของฝั่งขวา ชื่อหน้าอยู่บรรทัดถัดลงมา */
export function Header({ title, onBack, children }: { title?: string; onBack(): void; children?: ReactNode }) {
  return (
    <>
      <View style={styles.row}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="กลับ" style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="back" size={22} />
          <Text style={thai.label}>กลับ</Text>
        </Pressable>
        {children}
      </View>
      {title !== undefined && (
        <Text style={thai.title} accessibilityRole="header">
          {title}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, paddingRight: 8, marginLeft: -6 }, // ปลายลูกศรจะได้ตรงกับขอบของชื่อหน้า
  pressed: { opacity: 0.5 },
});
