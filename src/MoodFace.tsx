import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { pet } from './pets';
import { PetFace } from './StickerLayer';
import type { Face } from './stickers';

/** หน้าน้องที่เลือกไว้ เป็นของประดับ ภาพไม่มาก็ว่างไว้ เรื่องที่ต้องรู้จึงต้องมีข้อความบอกเสมอ */
export function MoodFace({ face, style }: { face?: Face; style: StyleProp<ViewStyle> }) {
  // key กันหน้าเก่าค้างอยู่ตอนภาพใหม่ไม่มา
  return face && <PetFace key={face} id={pet.id} face={face} style={[style, { pointerEvents: 'none' }]} />;
}

/** หน้าน้องกลางที่ว่างของกล่องแม่ ลอยอยู่จึงไม่ดันอะไร ที่เหลือน้อยก็ไม่ขึ้น */
export function MoodSpot({ face }: { face?: Face }) {
  const [room, setRoom] = useState(0);
  const size = Math.min(room, 120);
  return (
    <View style={[StyleSheet.absoluteFill, styles.spot]} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      {size >= 48 && <MoodFace face={face} style={{ width: size, height: size }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  spot: { alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
});
