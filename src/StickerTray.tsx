import { memo, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useBack } from './back';
import { Button } from './Button';
import type { Cutout } from './cardStore';
import { Chip, Chips } from './Chips';
import { Decor } from './Decor';
import { DECORS, SAYINGS, decorGroups, decorOf, type DecorPick } from './decorList';
import { forDevice } from './device';
import { useLayout } from './layout';
import { pet, READY, sound } from './pets';
import { Picture } from './Picture';
import { PetFace } from './StickerLayer';
import { FACES, type Extra, type Face } from './stickers';
import { color, radius, space, thai } from './theme';

export const FACE_NAMES: Record<Face, string> = { normal: 'ปกติ', happy: 'ดีใจ', love: 'หลงรัก', funny: 'ขำ', shocked: 'ตกใจ', sleepy: 'ง่วง', sad: 'เศร้า' };

const FRIENDS = [pet, ...READY.filter((p) => p !== pet)]; // ตัวที่เลือกอยู่มาก่อน ไม่ต้องเลื่อนหา

const TABS = ['ของแต่ง', 'น้อง ๆ', 'รูปของฉัน', 'ข้อมูล'];
const ALL = 'ทั้งหมด';
const CELL = 82;
const PICKS = DECORS.map(({ id }): DecorPick => {
  const { words } = decorOf(id);
  return words ? { decor: id, words } : { decor: id };
});

const Cell = memo(function Cell({ pick, onStick }: { pick: DecorPick; onStick(extra: Extra): void }) {
  const { decor, words } = pick;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'แปะ' + (words ?? decorOf(decor).name)}
      onPress={() => onStick({ kind: 'decor', ...pick })}
      style={({ pressed }) => [styles.cell, pressed && { opacity: 0.5 }]}
    >
      <Decor id={decor} words={words} size={72} />
    </Pressable>
  );
});

const Decorations = memo(function Decorations({ recent, onStick }: { recent: DecorPick[]; onStick(extra: Extra): void }) {
  const [group, setGroup] = useState(ALL);
  const picks = group === 'คำพูด' ? SAYINGS : PICKS.filter(({ decor }) => group === ALL || decorOf(decor).group === group);
  const [across, setAcross] = useState(4);
  const cell = (pick: DecorPick, i: number) => <Cell key={i} pick={pick} onStick={onStick} />;
  // ทั้งก้อนอยู่กลางจอแต่ทุกแถวชิดซ้ายแนวเดียวกัน แถวสุดท้ายที่ไม่เต็มจะได้ไม่ลอยอยู่กลาง
  const block = { width: across * CELL, alignSelf: 'center' } as const;
  return (
    <View style={styles.group} onLayout={(e) => setAcross(Math.max(3, Math.floor(e.nativeEvent.layout.width / CELL)))}>
      <Chips name="decor" shown={group}>
        {[ALL, ...decorGroups(Date.now())].map((name) => (
          <Chip key={name} label={name} selected={name === group} onPress={() => setGroup(name)} />
        ))}
      </Chips>
      {recent.length > 0 && (
        <View style={block}>
          <Text style={thai.label}>ใช้ล่าสุด</Text>
          <View style={styles.grid}>{recent.slice(0, across).map(cell)}</View>
        </View>
      )}
      <View style={[styles.grid, block]}>{picks.map(cell)}</View>
    </View>
  );
});

export function StickerTray({ recent, facts, height, cutouts, onStick, onAdd, onPaste, onRemove, onClose }: {
  recent: DecorPick[];
  facts: ReactNode;
  height: number;
  cutouts: Cutout[];
  onStick(extra: Extra): void;
  onAdd(): void;
  onPaste?(): void; // ไม่มี = เบราว์เซอร์นี้อ่านรูปที่คัดลอกไว้ไม่ได้
  onRemove(cutout: Cutout): void;
  onClose(): void;
}) {
  const { width } = useLayout();
  const [tab, setTab] = useState(TABS[0]);
  const [friend, setFriend] = useState(pet); // โหลดภาพทีละตัวที่เลือกดู
  const [sorting, setSorting] = useState(false);
  const removing = sorting && cutouts.length > 0;
  const top = useRef<ComponentRef<typeof View>>(null);
  useBack(onClose);
  useEffect(() => {
    // ปุ่มเปิดอยู่ล่างกว่านี้มาก เลื่อนกลับขึ้นมาให้เห็นทั้งการ์ดกับถาด จอนอนการ์ดอยู่คนละฝั่งแล้ว
    if (Platform.OS === 'web') (top.current as unknown as HTMLElement).scrollIntoView({ block: innerHeight > innerWidth ? 'end' : 'start' });
  }, [width]);
  return (
    <View ref={top} style={{ height }} {...({ dataSet: { html2canvasIgnore: true } } as object)}>
      <View style={styles.head}>
        {TABS.map((name) => (
          <Chip key={name} compact label={name} selected={tab === name} onPress={() => setTab(name)} />
        ))}
        <Button rank="link" label="ปิดถาด" onPress={onClose} />
      </View>
      <ScrollView key={tab} nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={styles.group}>
        {tab === 'ของแต่ง' && <Decorations recent={recent} onStick={onStick} />}
        {tab === 'ข้อมูล' && <View style={styles.own}>{facts}</View>}
        {tab === 'น้อง ๆ' && (
          <>
            <Chips>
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
                  <Text style={thai.fine}>{FACE_NAMES[face]}</Text>
                </Pressable>
              ))}
            </Chips>
          </>
        )}
        {tab === 'รูปของฉัน' && (
          <>
            <View style={styles.own}>
              <Text style={thai.label}>รูปของเราเองก็แปะได้</Text>
              <Text style={[thai.fine, removing && { color: color.soot }]}>
                {removing
                  ? `แตะรูปที่จะเอาออกจากถาด การ์ดกับแบบของฉันที่แปะรูปนี้ไว้ รูปจะหายไปด้วย${sound}`
                  : onPaste
                    ? forDevice({
                        ios: 'รูปพื้นใสยังใสอยู่ · ใน iPhone เปิดแอปรูปภาพ กดค้างที่ตัวน้อง แตะคัดลอก แล้วกลับมาวางตรงนี้',
                        android: 'รูปพื้นใสยังใสอยู่ · คัดลอกรูปมาจากแอปอื่น แล้วกลับมาวางตรงนี้ก็ได้ ถ้าเครื่องถาม กดอนุญาตนะ',
                      })
                    : 'รูปพื้นใสยังใสอยู่ เก็บไว้ใช้กับการ์ดใบอื่นได้ด้วย'}
              </Text>
              <View style={styles.links}>
                <Button rank="link" label="เพิ่มรูป" onPress={onAdd} />
                {onPaste && <Button rank="link" label="วางรูปที่คัดลอก" onPress={onPaste} />}
                {cutouts.length > 0 && <Button rank="link" label={sorting ? 'เลิกเอาออก' : 'เอารูปออก'} onPress={() => setSorting(!sorting)} />}
              </View>
            </View>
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
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.inside },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: CELL, height: CELL, alignItems: 'center', justifyContent: 'center', backgroundColor: color.padSoft, borderWidth: 3, borderColor: color.fur, borderRadius: radius.box },
  own: { marginHorizontal: space.edge },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  item: { alignItems: 'center' },
  tile: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent', borderRadius: radius.box, backgroundColor: color.padSoft },
  face: { width: 72, height: 72 },
});
