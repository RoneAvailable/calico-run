import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './Button';
import { COLUMN, useLayout } from './layout';
import { MoodSpot } from './MoodFace';
import { mood, sound } from './pets';
import { readDistance, type Unit } from './steps';
import { color, font } from './theme';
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
        <Text style={styles.title} accessibilityRole="header">
          ลู่บอกว่าไกลแค่ไหน {mood.nose}
        </Text>
        <Text style={styles.body}>
          {steps > 0
            ? `นับได้ ${steps.toLocaleString('th-TH')} ก้าว${counted ? ` กะให้ราว ${write(meters, natural)} ${natural}` : ''} ถ้าหน้าจอลู่บอกไม่ตรง แก้ได้เลย${sound}`
            : `รอบนี้ไม่ได้นับก้าว ดูระยะบนหน้าจอลู่แล้วพิมพ์ได้เลย${sound}`}
        </Text>
        <View style={styles.field}>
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
              <Pressable
                key={name}
                onPress={() => change(name)}
                accessibilityRole="button"
                accessibilityState={{ selected: name === unit }}
                aria-pressed={name === unit}
                style={[styles.unit, name === unit && { backgroundColor: color.soot }]}
              >
                <Text style={[styles.unitText, name === unit && { color: color.fur }]}>{name}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {text.trim() !== '' && answer === null ? (unit === 'กม.' ? `พิมพ์เป็นตัวเลขตั้งแต่ 0.01 ถึง 100 นะ เช่น 5.2 ${mood.laugh}` : `ถ้าลู่บอกเป็นกิโล แตะ กม. ก่อนนะ ${mood.laugh}`) : ''}
        </Text>
      </View>
      <View style={[styles.rest, short && styles.half]}>
        <View style={styles.buttons}>
          <View style={styles.save}>
            <Button label="บันทึก" emoji="🏁" onPress={save} disabled={answer === null} />
          </View>
          <Button label="ยังไม่จบ กลับไปก่อน" emoji={mood.rest} kind="soft" onPress={onBack} />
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
  title: { fontFamily: font.textBold, fontSize: 28, lineHeight: 44, color: color.soot },
  body: { fontFamily: font.text, fontSize: 16, lineHeight: 26, color: color.soot },
  field: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  input: {
    flex: 1,
    minWidth: 0,
    height: 88,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: color.soot,
    borderRadius: 20,
    fontFamily: font.num,
    fontSize: 48,
    color: color.soot,
  },
  units: { borderRadius: 20, backgroundColor: color.padSoft },
  unit: { minWidth: 64, height: 44, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  unitText: { fontFamily: font.textBold, fontSize: 17, lineHeight: 27, color: color.soot },
  hint: { minHeight: 26, marginTop: 4, fontFamily: font.textMed, fontSize: 15, lineHeight: 26, color: color.soot },
  rest: { flexGrow: 1, alignSelf: 'stretch' },
  buttons: { gap: 12 },
  spot: { flexGrow: 1 },
  save: { height: 76, flexDirection: 'row' },
});
