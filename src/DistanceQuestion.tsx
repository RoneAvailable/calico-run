import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './Button';
import { Chip } from './Chips';
import { COLUMN, useLayout } from './layout';
import { MoodSpot } from './MoodFace';
import { sound } from './pets';
import { readDistance, type Unit } from './steps';
import { barlow, color, font, radius, space, thai } from './theme';
import { formatKm } from './track';

const UNITS: Unit[] = ['เมตร', 'กม.'];
const write = (meters: number, unit: Unit) => (unit === 'กม.' ? formatKm(meters) : String(Math.round(meters)));

/** ถามระยะจากหน้าจอของลู่ตอนจบ ใส่ค่าที่กะจากก้าวไว้ให้ก่อน ไม่แก้ก็ได้ค่าเดิมเป๊ะ */
export function DistanceQuestion({ meters, steps, onSave, onBack }: { meters: number; steps: number; onSave(meters: number): void; onBack(): void }) {
  const insets = useSafeAreaInsets();
  const { short } = useLayout();
  const counted = meters >= 1;
  // ไม่ถึงกิโลบอกเป็นเมตร เดินสั้น ๆ จะได้เห็นเลขจริง ไม่ใช่ 0.02
  const natural: Unit = counted && meters < 1000 ? 'เมตร' : 'กม.';
  const [unit, setUnit] = useState(natural);
  const [text, setText] = useState(counted ? write(meters, natural) : '');
  const answer = counted && text === write(meters, unit) ? meters : readDistance(text, unit);
  const save = () => answer !== null && onSave(answer);

  function change(next: Unit) {
    if (answer !== null) setText(write(answer, next));
    setUnit(next);
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[
        styles.content,
        short && styles.beside,
        { paddingTop: insets.top + (short ? 12 : 24), paddingBottom: insets.bottom + 16, paddingLeft: insets.left + 20, paddingRight: insets.right + 20 },
      ]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={short && styles.half}>
        <Text style={thai.title} accessibilityRole="header">
          ลู่บอกว่าไกลแค่ไหน
        </Text>
        <Text style={thai.body}>
          {steps > 0
            ? `นับได้ ${steps.toLocaleString('th-TH')} ก้าว${counted ? ` กะให้ราว ${write(meters, natural)} ${natural}` : ''} ถ้าหน้าจอลู่บอกไม่ตรง แก้ได้เลย${sound}`
            : `รอบนี้ไม่ได้นับก้าว ดูระยะบนหน้าจอลู่แล้วพิมพ์ได้เลย${sound}`}
        </Text>
        <TextInput
          accessibilityLabel={`ระยะบนลู่ เป็น${unit === 'กม.' ? 'กิโลเมตร' : 'เมตร'}`}
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          inputMode="decimal"
          maxLength={7}
          selectTextOnFocus
          placeholder={unit === 'กม.' ? '0.00' : '0'}
          placeholderTextColor={color.ash}
          returnKeyType="done"
          style={styles.input}
        />
        <View role="group" aria-label="หน่วยของระยะ" style={styles.units}>
          {UNITS.map((name) => (
            <Chip key={name} label={name} selected={name === unit} onPress={() => change(name)} />
          ))}
        </View>
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {text.trim() !== '' && answer === null ? (unit === 'กม.' ? 'พิมพ์เป็นตัวเลขตั้งแต่ 0.01 ถึง 100 นะ เช่น 5.2' : 'ถ้าลู่บอกเป็นกิโล แตะ กม. ก่อนนะ') : ''}
        </Text>
      </View>
      <View style={[styles.rest, short && styles.half]}>
        <View style={styles.buttons}>
          <Button label="บันทึก" emoji="🏁" onPress={save} disabled={answer === null} />
          <Button rank="secondary" label="ยังไม่จบ กลับไปก่อน" onPress={onBack} />
        </View>
        <View style={styles.spot}>
          <MoodSpot face="happy" />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  // ชิดบนไว้ คีย์บอร์ดขึ้นมาแล้วยังเห็นทั้งช่องและปุ่ม
  content: { flexGrow: 1, width: '100%', maxWidth: COLUMN, alignSelf: 'center', gap: 12 },
  beside: { maxWidth: COLUMN * 1.5, flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  half: { flex: 1 },
  input: {
    ...barlow.large,
    height: 88,
    marginTop: space.control,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: color.soot,
    borderRadius: radius.box,
  },
  units: { flexDirection: 'row', gap: space.inside, marginTop: 4 },
  hint: { ...thai.body, minHeight: thai.body.lineHeight, fontFamily: font.textMed },
  rest: { flexGrow: 1, alignSelf: 'stretch' },
  buttons: { gap: space.inside },
  spot: { flexGrow: 1 },
});
