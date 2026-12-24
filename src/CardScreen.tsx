import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { memo, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Image,
  Linking,
  PanResponder,
  PixelRatio,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { Picture } from './Picture';
import { TEMPLATES, type Template } from './templates';
import { color, font } from './theme';
import type { Run } from './track';

type Photo = { uri: string; width: number; height: number };
type Size = { width: number; height: number };
// x, y คือจุดบนรูป (0-1) ที่อยู่กลางกรอบ ตำแหน่งจึงคงเดิมเมื่อเปลี่ยนแบบการ์ด
type Framing = { x: number; y: number; zoom: number };
type Note = { text: string; settings?: true };

const WEB = Platform.OS === 'web';
// บอก Safari ก่อนนิ้วแตะ ไม่งั้นมันเลื่อนหรือซูมทั้งหน้า และเปิดเมนูรูปเมื่อกดค้าง
const NO_BROWSER_GESTURES = { touchAction: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } as object;
const CENTERED: Framing = { x: 0.5, y: 0.5, zoom: 1 };
const FORMATS = [
  { name: 'สตอรี่', height: 1920, ratio: [9, 16] },
  { name: 'โพสต์', height: 1350, ratio: [4, 5] },
];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** ขนาดรูปบนกรอบ และจุดกึ่งกลางที่ดันกลับเข้ามาแล้วไม่ให้เห็นขอบว่าง */
function place(photo: Photo, box: Size, { x, y, zoom }: Framing) {
  // เผื่อ 0.5% กันเส้นขอบบาง ๆ จากการปัดพิกเซล
  const scale = Math.max(box.width / photo.width, box.height / photo.height) * 1.005 * zoom;
  const width = photo.width * scale;
  const height = photo.height * scale;
  const halfX = box.width / 2 / width;
  const halfY = box.height / 2 / height;
  return { width, height, x: clamp(x, halfX, 1 - halfX), y: clamp(y, halfY, 1 - halfY) };
}

const Thumb = memo(function Thumb({ item, run, uri, selected, onSelect }: {
  item: Template;
  run: Run;
  uri?: string;
  selected: boolean;
  onSelect(item: Template): void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`แบบ${item.name}`}
      accessibilityState={{ selected }}
      aria-pressed={selected}
      onPress={() => onSelect(item)}
      style={styles.thumb}
    >
      <View style={[styles.thumbRing, selected && { borderColor: color.soot }]}>
        <View style={styles.thumbCard}>
          <item.Card
            run={run}
            title=""
            photo={uri ? <Image source={{ uri }} style={styles.fill} /> : <View style={[styles.fill, { backgroundColor: color.pad }]} />}
            width={84}
            height={105}
          />
        </View>
      </View>
      <Text style={[styles.small, selected && { fontFamily: font.textBold, color: color.soot }]}>{item.name}</Text>
    </Pressable>
  );
});

function Button({ label, onPress, disabled, look }: {
  label: string;
  onPress(): void;
  disabled: boolean;
  look: 'main' | 'soft' | 'line';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[look], (pressed || disabled) && { opacity: 0.5 }]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export function CardScreen({ run, onBack }: { run: Run; onBack(): void }) {
  const [template, setTemplate] = useState(TEMPLATES[0]);
  const [format, setFormat] = useState(FORMATS[0]);
  const [title, setTitle] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [framing, setFraming] = useState(CENTERED);
  const [box, setBox] = useState<Size | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  // รูปที่ทำเสร็จแล้วบนเว็บ รอให้แตะอีกครั้งเพื่อเปิดหน้าต่างแชร์
  const [made, setMade] = useState<File | null>(null);
  const card = useRef<ComponentRef<typeof View>>(null);
  const touch = useRef<{ fingers: number; x: number; y: number; gap: number } | null>(null);

  const screen = useWindowDimensions();
  // กว้างและสูงเป็นจำนวนเต็มเสมอ ไม่งั้นรูปที่ส่งออกมีเส้นขาวบาง ๆ ที่ขอบ
  const step = Math.floor(Math.min(screen.height * 0.52, (screen.width - 40) * 1.25) / format.ratio[1]);
  const previewWidth = step * format.ratio[0];
  const previewHeight = step * format.ratio[1];
  // วาดการ์ดเท่าขนาดส่งออกแล้วย่อให้พอดีจอ ตัวหนังสือในไฟล์จึงคม
  // บนเว็บวาดเท่าที่เห็น เพราะ html2canvas วัดขนาดเพี้ยนเมื่อกรอบนอกถูกย่อ
  const cardWidth = WEB ? previewWidth : 1080 / PixelRatio.get();
  const cardHeight = (cardWidth * format.height) / 1080;
  const shrink = previewWidth / cardWidth;

  const edits = useRef(0);
  useEffect(() => {
    edits.current++;
    setMade(null);
  }, [template, format, title, photo, framing]);

  const pan = useMemo(() => {
    const stop = () => setDragging(false);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => photo !== null,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        touch.current = null;
        setDragging(true);
      },
      onPanResponderMove: ({ nativeEvent: { touches } }) => {
        const [a, b = a] = touches;
        if (!a || !photo || !box) return;
        const now = {
          fingers: touches.length,
          x: (a.pageX + b.pageX) / 2,
          y: (a.pageY + b.pageY) / 2,
          gap: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
        };
        const was = touch.current;
        touch.current = now;
        // จำนวนนิ้วเปลี่ยน จุดกลางจะกระโดด ให้เริ่มวัดใหม่
        if (!was || was.fingers !== now.fingers) return;
        setFraming((old) => {
          const at = place(photo, box, old);
          return {
            x: at.x - (now.x - was.x) / shrink / at.width,
            y: at.y - (now.y - was.y) / shrink / at.height,
            zoom: clamp(was.gap && now.gap ? (old.zoom * now.gap) / was.gap : old.zoom, 1, 4),
          };
        });
      },
      onPanResponderRelease: stop,
      onPanResponderTerminate: stop,
    });
  }, [photo, box, shrink]);

  function tell(next: Note) {
    setNote(next);
    AccessibilityInfo.announceForAccessibility(next.text);
  }

  async function attempt(work: () => Promise<Note | void>, failure: string) {
    setBusy(true);
    setNote(null);
    try {
      const done = await work();
      if (done) tell(done);
    } catch {
      tell({ text: failure });
    } finally {
      setBusy(false);
    }
  }

  function addPhoto(result: ImagePicker.ImagePickerResult): Note | void {
    if (result.canceled) return;
    const { uri, width, height } = result.assets[0];
    if (!width || !height) return { text: 'เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น' };
    setPhoto({ uri, width, height });
    setFraming(CENTERED);
  }

  const pickPhoto = () =>
    attempt(async () => addPhoto(await ImagePicker.launchImageLibraryAsync()), 'เปิดรูปไม่ได้ ลองเลือกใหม่อีกครั้ง');

  const takePhoto = () =>
    attempt(async () => {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) return { text: 'แอปยังใช้กล้องไม่ได้ เปิดตั้งค่าแล้วอนุญาตกล้องก่อน', settings: true };
      return addPhoto(await ImagePicker.launchCameraAsync());
    }, 'เปิดกล้องไม่ได้ ลองเลือกรูปจากเครื่องแทน');

  async function capture() {
    // iOS คูณความละเอียดจอให้เอง
    const density = PixelRatio.get();
    const uri = await captureRef(card, {
      format: 'jpg',
      quality: 0.95,
      width: 1080 / density,
      height: format.height / density,
    });
    return uri.startsWith('/') ? `file://${uri}` : uri;
  }

  // captureRef บนเว็บวาดเท่าขนาดบนจอแล้วขยาย รูปจะเบลอ จึงสั่งวาดที่ 1080 เอง
  async function captureWeb() {
    const { default: html2canvas } = await import('html2canvas-pro');
    const drawn = await html2canvas(card.current as unknown as HTMLElement, { scale: 1080 / cardWidth, logging: false });
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = format.height;
    canvas.getContext('2d')!.drawImage(drawn, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.95));
    return new File([blob!], 'rotduan.jpg', { type: 'image/jpeg' });
  }

  const save = () =>
    attempt(async () => {
      const { granted } = await MediaLibrary.requestPermissionsAsync(true);
      if (!granted) return { text: 'แอปยังบันทึกรูปไม่ได้ เปิดตั้งค่าแล้วอนุญาตให้เพิ่มรูปก่อน', settings: true };
      await MediaLibrary.Asset.create(await capture());
      return { text: 'บันทึกลงแอปรูปภาพแล้ว' };
    }, 'บันทึกไม่ได้ เช็กว่าเครื่องยังมีที่ว่าง แล้วลองอีกครั้ง');

  const share = () =>
    attempt(async () => Sharing.shareAsync(await capture()), 'แชร์ไม่ได้ ลองกดบันทึกรูป แล้วแชร์จากแอปรูปภาพแทน');

  const saveWeb = () =>
    attempt(async () => {
      const version = edits.current;
      const file = made ?? (await captureWeb());
      if (!navigator.canShare?.({ files: [file] })) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        return { text: 'ดาวน์โหลดรูปแล้ว' };
      }
      try {
        await navigator.share({ files: [file] });
      } catch (error) {
        const { name } = error as Error;
        if (name === 'AbortError') return; // ผู้ใช้ปิดหน้าต่างแชร์เอง
        // Safari เปิดหน้าต่างแชร์ให้เฉพาะตอนเพิ่งแตะ ถ้าทำรูปนานเกินต้องให้แตะใหม่
        if (name !== 'NotAllowedError' || made) throw error;
        if (version === edits.current) setMade(file); // แก้การ์ดระหว่างทำรูป ให้ทำใหม่รอบหน้า
        return { text: 'รูปพร้อมแล้ว แตะปุ่มอีกครั้งเพื่อบันทึกหรือแชร์' };
      }
    }, 'ทำรูปไม่ได้ ลองอีกครั้ง');

  const at = photo && box && place(photo, box, framing);
  const locked = busy || loading;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
          <Text style={styles.buttonText}>กลับ</Text>
        </Pressable>
        <View style={styles.formats}>
          {FORMATS.map((f) => (
            <Pressable
              key={f.name}
              accessibilityRole="button"
              accessibilityLabel={`ขนาด${f.name}`}
              accessibilityState={{ selected: f === format }}
              aria-pressed={f === format}
              onPress={() => setFormat(f)}
              style={[styles.format, f === format && { backgroundColor: color.soot }]}
            >
              <Text style={[styles.buttonText, f === format && { color: color.fur }]}>{f.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        scrollEnabled={!dragging}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        // บนเว็บคีย์บอร์ดทำให้หน้าเลื่อนเอง ถ้าตั้ง on-drag คีย์บอร์ดจะปิดทันทีที่เปิด
        keyboardDismissMode={WEB ? 'none' : 'on-drag'}
      >
        <View style={styles.stage}>
          <View {...pan.panHandlers} style={[styles.preview, { width: previewWidth, height: previewHeight }, WEB && photo && NO_BROWSER_GESTURES]}>
            <View style={{ width: cardWidth, height: cardHeight, transformOrigin: 'top left', transform: [{ scale: shrink }] }}>
              <View
                ref={card}
                collapsable={false}
                style={{ width: cardWidth, height: cardHeight, overflow: 'hidden', backgroundColor: color.fur }}
              >
                <template.Card
                  run={run}
                  title={title.trim()}
                  width={cardWidth}
                  height={cardHeight}
                  photo={
                    <View
                      style={[styles.fill, { overflow: 'hidden', backgroundColor: color.pad }]}
                      onLayout={(e) => setBox(e.nativeEvent.layout)}
                    >
                      {at && (
                        // ขยับด้วย transform เท่านั้น ถ้าเปลี่ยน width/height iOS จะถอดรหัสรูปใหม่ทุกเฟรม
                        // วางไว้ที่ซูม 2 เท่า รูปจึงยังคมตอนกางนิ้ว
                        <Picture
                          source={{ uri: photo.uri }}
                          onLoadStart={() => setLoading(true)}
                          onLoadEnd={() => setLoading(false)}
                          style={{
                            position: 'absolute',
                            width: (at.width / framing.zoom) * 2,
                            height: (at.height / framing.zoom) * 2,
                            left: box.width / 2 - at.width / framing.zoom,
                            top: box.height / 2 - at.height / framing.zoom,
                            transform: [
                              { translateX: (0.5 - at.x) * at.width },
                              { translateY: (0.5 - at.y) * at.height },
                              { scale: framing.zoom / 2 },
                            ],
                          }}
                        />
                      )}
                    </View>
                  }
                />
              </View>
            </View>
            {!photo && (
              <Pressable accessibilityRole="button" disabled={busy} onPress={pickPhoto} style={styles.hint}>
                <Text style={styles.hintText}>แตะเพื่อใส่รูปของวันนี้</Text>
              </Pressable>
            )}
          </View>
          {photo && <Text style={styles.small}>ลากเพื่อขยับรูป กางสองนิ้วเพื่อซูม</Text>}
        </View>

        <View style={styles.row}>
          <Button look="soft" label="เลือกรูป" onPress={pickPhoto} disabled={busy} />
          <Button look="soft" label="ถ่ายรูป" onPress={takePhoto} disabled={busy} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
          {TEMPLATES.map((item) => (
            <Thumb key={item.name} item={item} run={run} uri={photo?.uri} selected={item === template} onSelect={setTemplate} />
          ))}
        </ScrollView>

        <View style={styles.field}>
          <Text style={styles.label}>ชื่อบนการ์ด</Text>
          <TextInput
            accessibilityLabel="ชื่อบนการ์ด"
            value={title}
            onChangeText={setTitle}
            maxLength={40}
            placeholder="เช่น วิ่งเช้าวันอาทิตย์"
            placeholderTextColor={color.ash}
            returnKeyType="done"
            style={styles.input}
          />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {note && (
          <View role="alert" style={styles.note}>
            <Text style={styles.noteText}>{note.text}</Text>
            {note.settings && (
              <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()} style={styles.settings}>
                <Text style={[styles.buttonText, { textDecorationLine: 'underline' }]}>เปิดตั้งค่า</Text>
              </Pressable>
            )}
          </View>
        )}
        <View style={styles.row}>
          {WEB ? (
            <Button look="main" label={busy ? 'รอแป๊บนะ' : 'บันทึกหรือแชร์รูป'} onPress={saveWeb} disabled={locked} />
          ) : (
            <>
              <Button look="line" label="แชร์" onPress={share} disabled={locked} />
              <Button look="main" label={busy ? 'รอแป๊บนะ' : 'บันทึกรูป'} onPress={save} disabled={locked} />
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  screen: { flex: 1, backgroundColor: color.fur },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8 },
  back: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  formats: { flexDirection: 'row', borderRadius: 22, backgroundColor: color.padSoft },
  format: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 22 },
  content: { gap: 20, paddingBottom: 24 },
  stage: { alignItems: 'center', gap: 8, paddingVertical: 16, backgroundColor: color.padSoft },
  preview: { borderRadius: 14, overflow: 'hidden' },
  hint: { ...StyleSheet.absoluteFill, alignItems: 'center', paddingTop: '50%' },
  hintText: {
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 22,
    backgroundColor: color.fur,
    fontFamily: font.textBold,
    fontSize: 16,
    lineHeight: 26,
    color: color.soot,
  },
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  button: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 25, borderWidth: 2, borderColor: 'transparent' },
  main: { backgroundColor: color.ginger },
  soft: { backgroundColor: color.pad },
  line: { borderColor: color.soot },
  buttonText: { fontFamily: font.textBold, fontSize: 17, lineHeight: 27, color: color.soot },
  thumbs: { gap: 12, paddingHorizontal: 20 },
  thumb: { alignItems: 'center', gap: 4 },
  thumbRing: { padding: 3, borderWidth: 2, borderRadius: 14, borderColor: color.line },
  thumbCard: { width: 84, height: 105, borderRadius: 9, overflow: 'hidden', backgroundColor: color.fur },
  small: { fontFamily: font.textMed, fontSize: 14, lineHeight: 22, color: color.ash },
  field: { gap: 6, paddingHorizontal: 20 },
  label: { fontFamily: font.textBold, fontSize: 16, lineHeight: 26, color: color.soot },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: color.ash,
    borderRadius: 14,
    fontFamily: font.text,
    fontSize: 17,
    color: color.soot,
  },
  footer: { gap: 8, paddingVertical: 10, borderTopWidth: 1, borderColor: color.line, backgroundColor: color.fur },
  note: { paddingHorizontal: 20 },
  noteText: { fontFamily: font.textMed, fontSize: 15, lineHeight: 24, color: color.soot },
  settings: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
