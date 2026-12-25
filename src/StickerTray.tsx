import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useBack } from './back';
import type { Cutout } from './cardStore';
import { Chip, Chips } from './Chips';
import { forDevice } from './device';
import { pet, READY, sound } from './pets';
import { Picture } from './Picture';
import { PetFace } from './StickerLayer';
import { FACES, type Extra, type Face } from './stickers';
import { color, font } from './theme';

export const FACE_NAMES: Record<Face, string> = { normal: 'ปกติ', happy: 'ดีใจ', love: 'หลงรัก', funny: 'ขำ', shocked: 'ตกใจ', sleepy: 'ง่วง', sad: 'เศร้า' };

const FRIENDS = [pet, ...READY.filter((p) => p !== pet)]; // ตัวที่เลือกอยู่มาก่อน ไม่ต้องเลื่อนหา

/** ถาดสติกเกอร์: น้องทุกตัวทุกสีหน้า และรูปที่เอามาเอง แตะแล้วแปะลงการ์ด */
export function StickerTray({ cutouts, onStick, onAdd, onPaste, onRemove, onClose }: {
  cutouts: Cutout[];
  onStick(extra: Extra): void;
  onAdd(): void;
  onPaste?(): void; // ไม่มี = เบราว์เซอร์นี้อ่านรูปที่คัดลอกไว้ไม่ได้
  onRemove(cutout: Cutout): void;
  onClose(): void;
}) {
  const [friend, setFriend] = useState(pet); // โหลดภาพทีละตัวที่เลือกดู
  const [sorting, setSorting] = useState(false);
  const removing = sorting && cutouts.length > 0;
  const top = useRef<ComponentRef<typeof View>>(null);
  useBack(onClose);
  useEffect(() => {
    // จอเตี้ย ถาดที่เพิ่งเปิดอาจอยู่ใต้ขอบจอ
    if (Platform.OS === 'web') (top.current as unknown as HTMLElement).scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <>
      <View ref={top} style={styles.group}>
        <Chips>
          <Chip label="ปิดถาด ✖️" selected={false} onPress={onClose} />
          {FRIENDS.map((p) => (
            <Chip key={p.id} label={p.name} selected={p === friend} onPress={() => setFriend(p)} />
          ))}
        </Chips>
        <Chips>
          {FACES.map((face) => (
            <Pressable
              key={face}
              accessibilityRole="button"
              accessibilityLabel={`แปะ${friend.name} ${FACE_NAMES[face]}`}
              onPress={() => onStick({ kind: 'pet', pet: friend.id, face })}
              style={({ pressed }) => [styles.item, pressed && { opacity: 0.5 }]}
            >
              <View style={styles.tile}>
                <PetFace key={friend.id} id={friend.id} face={face} style={styles.face} />
              </View>
              <Text style={styles.name}>{FACE_NAMES[face]}</Text>
            </Pressable>
          ))}
        </Chips>
      </View>

      <View style={styles.group}>
        <Text style={styles.label}>รูปของเราเองก็แปะได้ ✂️</Text>
        <Text style={[styles.hint, removing && { color: color.soot }]}>
          {removing
            ? `แตะรูปที่จะเอาออกจากถาด การ์ดกับแบบของฉันที่แปะรูปนี้ไว้ รูปจะหายไปด้วย${sound}`
            : onPaste
              ? forDevice({
                  ios: 'รูปพื้นใสยังใสอยู่ · ใน iPhone เปิดแอปรูปภาพ กดค้างที่ตัวน้อง แตะคัดลอก แล้วกลับมาวางตรงนี้',
                  android: 'รูปพื้นใสยังใสอยู่ · คัดลอกรูปมาจากแอปอื่น แล้วกลับมาวางตรงนี้ก็ได้ ถ้าเครื่องถาม กดอนุญาตนะ',
                })
              : 'รูปพื้นใสยังใสอยู่ เก็บไว้ใช้กับการ์ดใบอื่นได้ด้วย'}
        </Text>
        <Chips>
          <Chip label="เพิ่มรูป ➕" selected={false} onPress={onAdd} />
          {onPaste && <Chip label="วางรูปที่คัดลอก 📋" selected={false} onPress={onPaste} />}
          {cutouts.length > 0 && <Chip label="เอารูปออก 🧽" selected={sorting} onPress={() => setSorting(!sorting)} />}
        </Chips>
        {cutouts.length > 0 && (
          <Chips>
            {cutouts.map((cutout, i) => (
              <Pressable
                key={cutout.id}
                accessibilityRole="button"
                accessibilityLabel={removing ? `เอารูปที่ ${i + 1} ออก` : `แปะรูปที่ ${i + 1}`}
                onPress={() => (removing ? onRemove(cutout) : onStick({ kind: 'cutout', cutout: cutout.id }))}
                style={({ pressed }) => [styles.tile, removing && { borderColor: color.soot }, pressed && { opacity: 0.5 }]}
              >
                <Picture
                  source={cutout}
                  style={cutout.width > cutout.height ? { width: 68, height: (68 * cutout.height) / cutout.width } : { height: 68, width: (68 * cutout.width) / cutout.height }}
                />
              </Pressable>
            ))}
          </Chips>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { marginHorizontal: 20, fontFamily: font.textBold, fontSize: 16, lineHeight: 26, color: color.soot },
  hint: { marginHorizontal: 20, fontFamily: font.textMed, fontSize: 14, lineHeight: 22, color: color.ash },
  item: { alignItems: 'center' },
  tile: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent', borderRadius: 16, backgroundColor: color.pad },
  face: { width: 72, height: 72 },
  name: { fontFamily: font.textMed, fontSize: 13, lineHeight: 22, color: color.ash },
});
