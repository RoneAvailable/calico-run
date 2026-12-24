import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Image,
  Keyboard,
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
import { kmLeft, reached, STATIONS, totalOf } from './journey';
import { Loading } from './Loading';
import { log } from './log';
import { Picture } from './Picture';
import { nearbyPlaces, type Place } from './places';
import { NO_BROWSER_GESTURES, STICKERS, clamp, type Hands } from './StickerCard';
import { TEMPLATES, hasRoute, type Template } from './templates';
import { color, font } from './theme';
import type { Run } from './track';

type Photo = { uri: string; width: number; height: number };
type Size = { width: number; height: number };
// x, y คือจุดบนรูป (0-1) ที่อยู่กลางกรอบ ตำแหน่งจึงคงเดิมเมื่อเปลี่ยนแบบการ์ด
type Framing = { x: number; y: number; zoom: number };
type Note = { text: string; settings?: true };
type Kind = 'รูป' | 'วิดีโอ';

const WEB = Platform.OS === 'web';
const CENTERED: Framing = { x: 0.5, y: 0.5, zoom: 1 };
const FORMATS = [
  { name: 'สตอรี่', height: 1920, ratio: [9, 16] },
  { name: 'โพสต์', height: 1350, ratio: [4, 5] },
];

/** ขนาดรูปบนกรอบ และจุดกึ่งกลางที่ดันกลับเข้ามาแล้วไม่ให้เห็นขอบว่าง */
function fit(photo: Photo, box: Size, { x, y, zoom }: Framing) {
  // เผื่อ 0.5% กันเส้นขอบบาง ๆ จากการปัดพิกเซล
  const scale = Math.max(box.width / photo.width, box.height / photo.height) * 1.005 * zoom;
  const width = photo.width * scale;
  const height = photo.height * scale;
  const halfX = box.width / 2 / width;
  const halfY = box.height / 2 / height;
  return { width, height, x: clamp(x, halfX, 1 - halfX), y: clamp(y, halfY, 1 - halfY) };
}

const Thumb = memo(function Thumb({ item, run, uri, selected, left, fresh, onSelect }: {
  item: Template;
  run: Run;
  uri?: string;
  selected: boolean;
  left: number; // เมตรที่ยังขาด 0 คือใช้ได้แล้ว
  fresh: boolean; // ปลดล็อกจากรอบนี้
  onSelect(item: Template): void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`แบบ${item.name}${left ? ` ยังล็อกอยู่ อีก ${kmLeft(left)} กม.` : ''}`}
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
            place=""
            photo={uri ? <Image source={{ uri }} style={styles.fill} /> : <View style={[styles.fill, { backgroundColor: color.pad }]} />}
            width={84}
            height={105}
          />
          {left > 0 && (
            <View style={styles.lock}>
              <Text style={styles.lockIcon}>🔒</Text>
            </View>
          )}
        </View>
        {fresh && <Text style={styles.fresh}>ใหม่ 🎁</Text>}
      </View>
      <Text style={[styles.small, selected && { fontFamily: font.textBold, color: color.soot }]}>{item.name}</Text>
      {left > 0 && <Text style={styles.small}>อีก {kmLeft(left)} กม.</Text>}
    </Pressable>
  );
});

function Button({ label, emoji, onPress, disabled, look }: {
  label: string;
  emoji: string;
  onPress(): void;
  disabled: boolean;
  look: 'main' | 'soft' | 'line';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[look], (pressed || disabled) && { opacity: 0.5 }]}
    >
      <Text style={styles.buttonText}>
        {label} {emoji}
      </Text>
    </Pressable>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      aria-pressed={selected}
      onPress={onPress}
      style={[styles.chip, selected && { borderColor: color.soot, backgroundColor: color.soot }]}
    >
      <Text style={[styles.chipText, selected && { color: color.fur }]}>{label}</Text>
    </Pressable>
  );
}

function Chips({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.chips}>
      {children}
    </ScrollView>
  );
}

function Field({ label, emoji, value, onChange, placeholder }: { label: string; emoji: string; value: string; onChange(text: string): void; placeholder: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label} {emoji}
      </Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        maxLength={40}
        placeholder={placeholder}
        placeholderTextColor={color.ash}
        returnKeyType="done"
        style={styles.input}
      />
    </View>
  );
}

export function CardScreen({ run, runs, onBack }: { run: Run; runs: Run[]; onBack(): void }) {
  const [template, setTemplate] = useState(TEMPLATES[0]);
  const [format, setFormat] = useState(FORMATS[0]);
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [nearby, setNearby] = useState<Place[]>([]);
  const [stickers, setStickers] = useState(STICKERS);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [framing, setFraming] = useState(CENTERED);
  const [box, setBox] = useState<Size | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  // 'รอ' คือหน้าต่างของเครื่องเปิดอยู่ (เลือกรูป แชร์) แอปไม่ได้ทำอะไร จึงไม่มีแมวเดิน
  const [busy, setBusy] = useState<'รอ' | Kind | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  // ไฟล์ที่ทำเสร็จแล้วบนเว็บ รอให้แตะอีกครั้งเพื่อเปิดหน้าต่างแชร์
  const [made, setMade] = useState<{ kind: Kind; file: File } | null>(null);
  const [canFilm, setCanFilm] = useState(false); // เบราว์เซอร์นี้ทำวิดีโอได้
  const card = useRef<ComponentRef<typeof View>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const stage = useRef<HTMLCanvasElement>(null);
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
  }, [template, format, title, place, stickers, photo, framing]);

  useEffect(() => {
    nearbyPlaces(run.points).then(setNearby, (error) => log('เปิดรายชื่อสถานที่ไม่ได้', error));
    if (WEB) import('./animate').then(({ canRecord }) => setCanFilm(canRecord()), (error) => log('เปิดตัวทำวิดีโอไม่ได้', error));
  }, [run]);

  // ดูจากรอบที่วิ่งก่อนหน้า ป้าย "ใหม่" จึงอยู่กับรอบที่ปลดล็อกเสมอ ไม่ต้องจำเพิ่ม
  const total = totalOf(runs);
  const before = totalOf(runs.filter((r) => r.startedAt < run.startedAt));
  const arrived = reached(before, before + run.distance).at(-1);
  const choose = useCallback(
    (item: Template) => {
      const left = (item.unlockAt ?? 0) * 1000 - total;
      if (left <= 0) {
        setNote(null);
        setTemplate(item);
        return;
      }
      const station = STATIONS.find((s) => s.km === item.unlockAt);
      tell({ text: `🔒 แบบ${item.name}รออยู่ที่สถานี${station?.name} วิ่งอีก ${kmLeft(left)} กม. ก็ถึงแล้วเมี้ยว` });
    },
    [total],
  );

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
          const at = fit(photo, box, old);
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

  async function attempt(what: NonNullable<typeof busy>, work: () => Promise<Note | void>, failure: string) {
    setBusy(what);
    setNote(null);
    try {
      const done = await work();
      if (done) tell(done);
    } catch (error) {
      log(failure, error);
      tell({ text: `😿 ${failure}` });
    } finally {
      setBusy(null);
    }
  }

  function addPhoto(result: ImagePicker.ImagePickerResult): Note | void {
    if (result.canceled) return;
    const { uri, width, height } = result.assets[0];
    if (!width || !height) {
      log('เปิดรูปนี้ไม่ได้', `ขนาด ${width} x ${height}`);
      return { text: '😿 เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น' };
    }
    setPhoto({ uri, width, height });
    setFraming(CENTERED);
  }

  const pickPhoto = () =>
    attempt('รอ', async () => addPhoto(await ImagePicker.launchImageLibraryAsync()), 'เปิดรูปไม่ได้ ลองเลือกใหม่อีกครั้ง');

  const takePhoto = () =>
    attempt('รอ', async () => {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) return { text: '🙀 แอปยังใช้กล้องไม่ได้ เปิดตั้งค่าแล้วอนุญาตกล้องก่อน', settings: true };
      return addPhoto(await ImagePicker.launchCameraAsync());
    }, 'เปิดกล้องไม่ได้ ลองเลือกรูปจากเครื่องแทน');

  async function timed<T>(kind: Kind, work: () => Promise<T>) {
    const start = Date.now();
    log(`เริ่มทำ${kind}`, `แบบ${template.name}`);
    const result = await work();
    log(`ทำ${kind}เสร็จ`, `แบบ${template.name} · ${Date.now() - start} ms`);
    return result;
  }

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

  async function film() {
    Keyboard.dismiss();
    scroll.current?.scrollTo({ y: 0, animated: false });
    const { recordCard } = await import('./animate');
    await new Promise(requestAnimationFrame); // รอ canvas ขึ้นจอก่อน
    return recordCard(card.current as unknown as HTMLElement, stage.current!, format.height);
  }

  const save = () =>
    attempt('รูป', async () => {
      const { granted } = await MediaLibrary.requestPermissionsAsync(true);
      if (!granted) return { text: '🙀 แอปยังบันทึกรูปไม่ได้ เปิดตั้งค่าแล้วอนุญาตให้เพิ่มรูปก่อน', settings: true };
      await MediaLibrary.Asset.create(await timed('รูป', capture));
      return { text: 'บันทึกลงแอปรูปภาพแล้ว 😻' };
    }, 'บันทึกไม่ได้ เช็กว่าเครื่องยังมีที่ว่าง แล้วลองอีกครั้ง');

  const share = () =>
    attempt('รูป', async () => Sharing.shareAsync(await timed('รูป', capture)), 'แชร์ไม่ได้ ลองกดบันทึกรูป แล้วแชร์จากแอปรูปภาพแทน');

  const saveWeb = (kind: Kind, work: () => Promise<File>) =>
    attempt(kind, async () => {
      const version = edits.current;
      const ready = made?.kind === kind;
      const file = ready ? made.file : await timed(kind, work);
      if (!card.current) return; // กดกลับไประหว่างรอ
      setBusy('รอ');
      if (!navigator.canShare?.({ files: [file] })) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        return { text: `ดาวน์โหลด${kind}แล้ว 😻` };
      }
      try {
        await navigator.share({ files: [file] });
      } catch (error) {
        const { name } = error as Error;
        if (name === 'AbortError') return; // ผู้ใช้ปิดหน้าต่างแชร์เอง
        // Safari เปิดหน้าต่างแชร์ให้เฉพาะตอนเพิ่งแตะ ถ้าทำไฟล์นานเกินต้องให้แตะใหม่
        if (name !== 'NotAllowedError' || ready) throw error;
        log('แชร์ต้องแตะอีกครั้ง', error);
        if (version === edits.current) setMade({ kind, file }); // แก้การ์ดระหว่างทำรูป ให้ทำใหม่รอบหน้า
        return { text: kind === 'รูป' ? 'รูปพร้อมแล้ว 😻 แตะปุ่มอีกครั้งเพื่อบันทึกหรือแชร์' : 'วิดีโอพร้อมแล้ว 😻 แตะ "แชร์วิดีโอ" เพื่อบันทึกหรือแชร์' };
      }
    }, `ทำ${kind}ไม่ได้ ลองอีกครั้ง`);

  const at = photo && box && fit(photo, box, framing);
  const locked = busy !== null || loading;
  const recording = busy === 'วิดีโอ';
  const decorating = template.stickers;
  const hands: Hands = {
    spots: stickers,
    shrink,
    onMove: (name, x, y) => setStickers((old) => ({ ...old, [name]: { ...old[name], x, y } })),
    onHold: setDragging,
  };
  const empty: { [name: string]: boolean } = { route: !hasRoute(run), title: !title.trim(), place: !place.trim() };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="กลับ" onPress={onBack} style={styles.back}>
          <Text style={styles.buttonText}>🏠 กลับ</Text>
        </Pressable>
        <View style={styles.formats}>
          {FORMATS.map((f) => (
            <Pressable
              key={f.name}
              accessibilityRole="button"
              accessibilityLabel={`ขนาด${f.name}`}
              accessibilityState={{ selected: f === format }}
              aria-pressed={f === format}
              disabled={recording}
              onPress={() => setFormat(f)}
              style={[styles.format, f === format && { backgroundColor: color.soot }]}
            >
              <Text style={[styles.buttonText, f === format && { color: color.fur }]}>{f.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        ref={scroll}
        style={styles.fill}
        contentContainerStyle={[styles.content, recording && { pointerEvents: 'none' }]}
        scrollEnabled={!dragging}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        // บนเว็บคีย์บอร์ดทำให้หน้าเลื่อนเอง ถ้าตั้ง on-drag คีย์บอร์ดจะปิดทันทีที่เปิด
        keyboardDismissMode={WEB ? 'none' : 'on-drag'}
      >
        <View style={styles.stage}>
          {arrived && <Text style={styles.arrived}>🎉 รอบนี้พารถด่วนมาถึงสถานี{arrived.name}แล้วเมี้ยว</Text>}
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
                  place={place.trim()}
                  hands={hands}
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
              // แบบสติกเกอร์ต้องเหลือที่ให้ลากสติกเกอร์ ปุ่มจึงเท่าตัวหนังสือ
              <Pressable accessibilityRole="button" disabled={busy !== null} onPress={pickPhoto} style={decorating ? styles.hintSmall : styles.hint}>
                <Text style={styles.hintText}>แตะตรงนี้ ใส่รูปของวันนี้ 📸</Text>
              </Pressable>
            )}
            {recording && <canvas ref={stage} width={1080} height={format.height} style={{ position: 'absolute', width: '100%', height: '100%' }} />}
          </View>
          {(photo || decorating) && (
            <Text style={styles.small}>
              {!decorating ? 'ลากเพื่อขยับรูป กางสองนิ้วเพื่อซูม 🐾' : photo ? 'ลากได้ทั้งสติกเกอร์และรูป กางสองนิ้วเพื่อซูมรูป 🐾' : 'ลากสติกเกอร์ไปแปะตรงไหนก็ได้เมี้ยว 🐾'}
            </Text>
          )}
        </View>

        <View style={styles.row}>
          <Button look="soft" label="เลือกรูป" emoji="🖼️" onPress={pickPhoto} disabled={busy !== null} />
          <Button look="soft" label="ถ่ายรูป" emoji="📸" onPress={takePhoto} disabled={busy !== null} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
          {TEMPLATES.map((item) => (
            <Thumb
              key={item.name}
              item={item}
              run={run}
              uri={photo?.uri}
              selected={item === template}
              left={Math.max(0, (item.unlockAt ?? 0) * 1000 - total)}
              fresh={item.unlockAt !== undefined && item.unlockAt * 1000 > before && item.unlockAt * 1000 <= before + run.distance}
              onSelect={choose}
            />
          ))}
        </ScrollView>

        {decorating && (
          <View style={styles.group}>
            <Text style={[styles.label, styles.inset]}>แปะอะไรบ้าง 🐾</Text>
            <Chips>
              {(Object.keys(stickers) as (keyof typeof stickers)[])
                .filter((name) => !empty[name])
                .map((name) => (
                  <Chip
                    key={name}
                    label={stickers[name].label}
                    selected={stickers[name].on}
                    onPress={() => setStickers((old) => ({ ...old, [name]: { ...old[name], on: !old[name].on } }))}
                  />
                ))}
            </Chips>
          </View>
        )}

        <Field label="ชื่อบนการ์ด" emoji="✏️" value={title} onChange={setTitle} placeholder="เช่น วิ่งเช้าวันอาทิตย์" />

        <View style={styles.group}>
          <Field label="สถานที่" emoji="📍" value={place} onChange={setPlace} placeholder="เช่น สวนลุมพินี" />
          {nearby.length > 0 && (
            <>
              <Chips>
                {nearby.map(({ name }) => (
                  <Chip key={name} label={name} selected={name === place.trim()} onPress={() => setPlace(name === place.trim() ? '' : name)} />
                ))}
              </Chips>
              <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')} style={[styles.credit, styles.inset]}>
                <Text style={[styles.small, { textDecorationLine: 'underline' }]}>ข้อมูลสถานที่ © OpenStreetMap contributors</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {busy && busy !== 'รอ' && <Loading label={`รถด่วนกำลังทำ${busy}`} />}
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
            <>
              {canFilm && (
                <Button look="line" label={made?.kind === 'วิดีโอ' ? 'แชร์วิดีโอ' : 'ทำวิดีโอ'} emoji={made?.kind === 'วิดีโอ' ? '💌' : '🎬'} onPress={() => saveWeb('วิดีโอ', film)} disabled={locked} />
              )}
              <Button look="main" label="บันทึกหรือแชร์รูป" emoji="💌" onPress={() => saveWeb('รูป', captureWeb)} disabled={locked} />
            </>
          ) : (
            <>
              <Button look="line" label="แชร์" emoji="💌" onPress={share} disabled={locked} />
              <Button look="main" label="บันทึกรูป" emoji="💾" onPress={save} disabled={locked} />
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
  hintSmall: { position: 'absolute', top: '40%', alignSelf: 'center', minHeight: 44 },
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
  thumbs: { gap: 12, paddingTop: 6, paddingHorizontal: 20 },
  thumb: { alignItems: 'center', gap: 4 },
  thumbRing: { padding: 3, borderWidth: 2, borderRadius: 14, borderColor: color.line },
  thumbCard: { width: 84, height: 105, borderRadius: 9, overflow: 'hidden', backgroundColor: color.fur },
  lock: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color.fur}B3` },
  lockIcon: { fontSize: 28, lineHeight: 40 },
  fresh: {
    position: 'absolute',
    top: -6,
    right: -6,
    overflow: 'hidden',
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: color.ginger,
    fontFamily: font.textBold,
    fontSize: 13,
    lineHeight: 22,
    color: color.soot,
  },
  arrived: { paddingHorizontal: 20, fontFamily: font.textBold, fontSize: 16, lineHeight: 26, textAlign: 'center', color: color.soot },
  small: { fontFamily: font.textMed, fontSize: 14, lineHeight: 22, color: color.ash },
  group: { gap: 8 },
  inset: { marginHorizontal: 20 },
  chips: { gap: 8, paddingHorizontal: 20 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1.5, borderColor: color.ash, borderRadius: 22 },
  chipText: { fontFamily: font.textMed, fontSize: 15, lineHeight: 24, color: color.soot },
  credit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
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
