import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './back';
import { Button } from './Button';
import { Header } from './Header';
import { readBody, type Body } from './kcal';
import { saveBody } from './store';
import { color, input, space, thai } from './theme';

export function BodyScreen({ body, width, onBack, onSaved }: { body: Body | null; width: number; onBack(): void; onSaved(value: Body | null): void }) {
  useBack(onBack);
  const insets = useSafeAreaInsets();
  const [weight, setWeight] = useState(String(body?.kg ?? ''));
  const [height, setHeight] = useState(String(body?.cm ?? ''));
  const [age, setAge] = useState(String(body?.age ?? ''));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(next: Body | string | null) {
    if (typeof next === 'string') return setError(next);
    setSaving(true);
    try {
      await saveBody(next);
      onSaved(next);
    } catch {
      setError('เก็บการเปลี่ยนแปลงไม่ได้ ลองอีกครั้งนะ');
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.page} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: insets.bottom + space.edge, alignItems: 'center' }}>
      <View style={{ width }}>
        <Header title="เอาไว้คิดแคล" onBack={onBack} />
        <Text style={thai.fine}>อยู่ในเครื่องนี้เท่านั้น ไม่ได้ส่งให้ใคร</Text>
        {([
          ['น้ำหนัก', 'กก.', weight, setWeight],
          ['ส่วนสูง', 'ซม.', height, setHeight],
          ['อายุ', 'ปี', age, setAge],
        ] as const).map(([name, unit, value, change], i) => (
          <View key={name} style={styles.field}>
            <Text style={thai.label}>{name}{i > 0 && <Text style={thai.fine}>  ไม่ใส่ก็ได้</Text>}</Text>
            <View style={styles.row}>
              <TextInput style={styles.input} accessibilityLabel={name} inputMode={i ? 'numeric' : 'decimal'} value={value}
                onChangeText={(text) => { change(text); setError(''); }} />
              <Text style={styles.unit}>{unit}</Text>
            </View>
          </View>
        ))}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Button label="เก็บไว้" disabled={saving} style={styles.field} onPress={() => save(readBody(weight, height, age))} />
        {body && <Button rank="link" label="ลบข้อมูลนี้" disabled={saving} onPress={() => save(null)} />}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  field: { marginTop: space.control },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.inside, marginTop: 4 },
  input: { ...input, flex: 1 },
  unit: { ...thai.body, width: 34 },
  error: { ...thai.body, marginTop: space.control },
});
