import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './back';
import { COLUMN, useLayout } from './layout';
import { choosePet, chosen, EVERYONE, mood, NOT_READY_FACE, PETS, READY, type Pet } from './pets';
import { color, font } from './theme';

const GAP = 12;

/** เลือกน้องที่จะวิ่งด้วย สีและหน้าทั้งแอปเปลี่ยนตาม */
export function PetScreen({ onBack }: { onBack(): void }) {
  const insets = useSafeAreaInsets();
  useBack(onBack);
  const [offline, setOffline] = useState(false);
  const pick = async (id: string) => setOffline(!(await choosePet(id)));
  const { width, wide } = useLayout();
  const page = Math.min(width - insets.left - insets.right, wide ? 900 : COLUMN) - 40;
  const columns = Math.max(2, Math.floor((page + GAP) / (170 + GAP)));
  const size = Math.floor((page - GAP * (columns - 1)) / columns);

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, alignItems: 'center' }}>
      <View style={{ width: page }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="กลับ" style={styles.back}>
          <Text style={styles.backText}>🏠 กลับ</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          วันนี้วิ่งกับใครดี 🐾
        </Text>
        <Text style={[styles.small, { textAlign: 'left' }]} accessibilityLiveRegion="polite">
          {offline ? `${mood.shock} ตอนนี้ไม่มีเน็ต เปลี่ยนน้องไม่ได้ ต่อเน็ตแล้วแตะใหม่นะ` : 'เลือกแล้วสีและหน้าทั้งแอปจะเปลี่ยนตาม การ์ดที่ทำไว้ก็เปลี่ยนสีด้วย รอบวิ่งเดิมยังอยู่ครบ'}
        </Text>
        <View style={styles.grid}>
          <Choice id={EVERYONE} name="ทุกตัว" trait="สลับน้องให้วันละตัว" size={size} onPick={pick}>
            <View style={styles.crowd}>
              {READY.slice(0, 4).map((pet) => (
                <Image key={pet.id} source={pet.face!} style={{ width: size * 0.36, height: size * 0.36 }} accessible={false} />
              ))}
            </View>
          </Choice>
          {PETS.map((pet) => (
            <Choice key={pet.id} id={pet.id} name={pet.name} trait={pet.trait} pet={pet} size={size} onPick={pick}>
              <Image source={pet.face ?? NOT_READY_FACE} style={{ width: size * 0.74, height: size * 0.74 }} accessible={false} />
            </Choice>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function Choice({ id, name, trait, pet, size, onPick, children }: {
  id: string;
  name: string;
  trait: string;
  pet?: Pet;
  size: number;
  onPick(id: string): void;
  children: ReactNode;
}) {
  const ready = !pet || pet.face !== undefined;
  const on = id === chosen;
  return (
    <Pressable
      onPress={() => (on ? undefined : onPick(id))}
      disabled={!ready}
      accessibilityRole="button"
      accessibilityLabel={ready ? name : `${name} ยังไม่พร้อม`}
      aria-pressed={on}
      style={({ pressed }) => [
        styles.card,
        { width: size, backgroundColor: (ready && pet?.palette.padSoft) || color.padSoft },
        on && styles.on,
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={[styles.face, { height: size * 0.76 }]}>
        {children}
        {!ready && <Text style={[styles.band, { width: size * 1.3 }]}>ยังไม่พร้อม</Text>}
      </View>
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.small}>{on ? 'กำลังวิ่งด้วยกัน' : ready ? trait : 'รอวาดหน้าน้องก่อน'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  back: { alignSelf: 'flex-start', minWidth: 44, minHeight: 44, justifyContent: 'center' },
  backText: { fontFamily: font.textBold, fontSize: 17, lineHeight: 27, color: color.soot },
  title: { fontFamily: font.textBold, fontSize: 26, lineHeight: 42, color: color.soot },
  small: { fontFamily: font.text, fontSize: 14, lineHeight: 22, color: color.ash, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginTop: 16 },
  card: { paddingTop: 6, paddingBottom: 14, borderRadius: 26, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', overflow: 'hidden' },
  on: { borderColor: color.soot },
  face: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  crowd: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  band: {
    position: 'absolute',
    paddingVertical: 4,
    backgroundColor: color.soot,
    transform: [{ rotate: '-10deg' }],
    fontFamily: font.textBold,
    fontSize: 16,
    lineHeight: 26,
    textAlign: 'center',
    color: color.fur,
  },
  name: { fontFamily: font.textBold, fontSize: 19, lineHeight: 31, color: color.soot },
});
