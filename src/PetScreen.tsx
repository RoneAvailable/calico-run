import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './back';
import { Header } from './Header';
import { COLUMN, useLayout } from './layout';
import { choosePet, chosen, EVERYONE, NOT_READY_FACE, ownPet, PETS, READY, type Pet } from './pets';
import { color, font, radius, space, thai } from './theme';

const GAP = space.control;

/** เลือกน้องที่จะวิ่งด้วย สีและหน้าทั้งแอปเปลี่ยนตาม */
export function PetScreen({ onBack }: { onBack(): void }) {
  const insets = useSafeAreaInsets();
  useBack(onBack);
  const [offline, setOffline] = useState(false);
  const pick = async (id: string) => setOffline(!(await choosePet(id)));
  const { width, wide } = useLayout();
  const page = Math.min(width - insets.left - insets.right, wide ? 900 : COLUMN) - space.edge * 2;
  const columns = Math.max(2, Math.floor((page + GAP) / (170 + GAP)));
  const size = Math.floor((page - GAP * (columns - 1)) / columns);

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, alignItems: 'center' }}>
      <View style={{ width: page }}>
        <Header title="วันนี้วิ่งกับใครดี" onBack={onBack} />
        <Text style={thai.fine} accessibilityLiveRegion="polite">
          {offline ? 'ตอนนี้ไม่มีเน็ต เปลี่ยนน้องไม่ได้ ต่อเน็ตแล้วแตะใหม่นะ' : ownPet() === null && 'เลือกแล้วสีและหน้าทั้งแอปจะเปลี่ยนตาม การ์ดที่ทำไว้ก็เปลี่ยนสีด้วย รอบวิ่งเดิมยังอยู่ครบ'}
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
      style={({ pressed }) => [{ width: size }, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.face, { height: size * 0.84, backgroundColor: (ready && pet?.palette.padSoft) || color.padSoft }, on && styles.on]}>
        {children}
        {!ready && <Text style={[styles.band, { width: size * 1.3 }]}>ยังไม่พร้อม</Text>}
      </View>
      <Text style={styles.name}>{name}</Text>
      <Text style={thai.fine}>{on ? 'กำลังวิ่งด้วยกัน' : ready ? trait : 'รอวาดหน้าน้องก่อน'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: space.edge, marginTop: space.control },
  face: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: 'transparent', borderRadius: radius.box },
  on: { borderColor: color.soot },
  crowd: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  band: { ...thai.label, position: 'absolute', paddingVertical: 4, backgroundColor: color.soot, transform: [{ rotate: '-10deg' }], textAlign: 'center', color: color.fur },
  name: { ...thai.label, fontFamily: font.textBold, marginTop: space.inside },
});
