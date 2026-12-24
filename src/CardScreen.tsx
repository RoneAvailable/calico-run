import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type CSSProperties, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  AppState,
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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { askTemp, cardDetails, cleanTemp, inline, localInput, SHOW, type Show } from './cardDetails';
import { dropPhoto, loadDesign, loadPhoto, readDesign, removeCard, saveDesign, savePhoto, type Design, type Framing, type Photo } from './cardStore';
import { download } from './download';
import { arrivedBy, isFirstTrip, kmLeft, STATIONS, totalOf, type Trip } from './journey';
import { COLUMN, useLayout } from './layout';
import { Loading } from './Loading';
import { log } from './log';
import { loadFontsIn } from './offlineFiles';
import { mood, pet, sound } from './pets';
import { Picture } from './Picture';
import { nearbyPlaces, type Place } from './places';
import { NO_BROWSER_GESTURES, STICKERS, clamp, type Hands } from './StickerLayer';
import { TEMPLATES, hasRoute, type Template } from './templates';
import { color, font } from './theme';
import { formatKm, type Run } from './track';

type Size = { width: number; height: number };
type Note = { text: string; settings?: true };
type Kind = 'รูป' | 'วิดีโอ';

const WEB = Platform.OS === 'web';
const CENTERED: Framing = { x: 0.5, y: 0.5, zoom: 1 };
const FILM_LIMIT = 60_000; // ms ปกติเสร็จใน 10-15 วินาที
const FORMATS = [
  { name: 'สตอรี่', height: 1920, ratio: [9, 16] },
  { name: 'โพสต์', height: 1350, ratio: [4, 5] },
];

const ASK_LIMIT = 8000; // ms
const SAVE_AFTER = 400; // ms หลังแก้ครั้งสุดท้าย ลากนิ้วอยู่จึงไม่เขียนทุกเฟรม
// piece คือสติกเกอร์ที่ชิปนี้คุมเนื้อหาอยู่
const DETAILS = [
  { name: 'day', label: 'วันที่', piece: 'date' },
  { name: 'month', label: 'เดือน', piece: 'date' },
  { name: 'year', label: 'ปี', piece: 'date' },
  { name: 'clock', label: 'เวลาเริ่ม', piece: 'clock' },
  { name: 'temp', label: 'อุณหภูมิ', piece: 'temp' },
] as const;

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

const blankCard = (run: Run): Design => ({
  template: TEMPLATES[0].name,
  format: FORMATS[0].name,
  title: '',
  place: '',
  stickers: STICKERS,
  show: SHOW,
  when: localInput(run.startedAt),
  temp: '',
  framing: CENTERED,
});

let warned = false; // บอกเรื่องเก็บที่แต่งไว้ไม่ได้ครั้งเดียวพอ

/** ไฟล์ของตัวทำรูปหายได้ถ้าเว็บเพิ่งอัปเดตหรือเน็ตหลุด ลองซ้ำไม่ช่วย ต้องโหลดหน้าใหม่ */
const late = <T,>(part: Promise<T>) =>
  part.catch((error) => {
    throw Object.assign(new Error(String(error)), { name: 'PartMissing' });
  });

const REASONS: { [name: string]: string | undefined } = {
  PartMissing: 'โหลดตัวทำรูปไม่ได้ เช็กเน็ต ปิดแอปแล้วเปิดใหม่นะ รอบวิ่งเก็บไว้แล้ว',
  PageHidden: 'สลับไปแอปอื่นตอนทำวิดีโอไม่ได้นะ เปิดหน้านี้ค้างไว้แล้วลองใหม่',
};

const Thumb = memo(function Thumb({ item, run, date, clock, temp, uri, selected, left, fresh, onSelect }: {
  item: Template;
  run: Run;
  date: string;
  clock: string;
  temp: string;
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
            date={date}
            clock={clock}
            temp={temp}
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
  const { wide, short } = useLayout();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.chips, wide && !short && styles.wrap]}>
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

type Props = { run: Run; runs: Run[]; trip: Trip; onBack(): void };

/** เปิดที่แต่งค้างไว้ของรอบนี้ขึ้นมาก่อน แล้วค่อยให้แต่งต่อ */
export function CardScreen(props: Props) {
  const { run, runs } = props;
  const [old, setOld] = useState<{ design: Design; photo: Photo | null } | null>(null);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const lost = (error: unknown) => {
      log('เปิดที่แต่งไว้ไม่ได้', error);
      return null;
    };
    Promise.all([loadDesign(run.id).catch(lost), loadPhoto(run.id).catch(lost)]).then(([text, photo]) => {
      const usable = TEMPLATES.filter((t) => (t.unlockAt ?? 0) * 1000 <= totalOf(runs));
      setOld({ design: readDesign(text, blankCard(run), usable.map((t) => t.name), FORMATS.map((f) => f.name)), photo });
    });
  }, []);

  function restart() {
    removeCard(run.id).catch((error) => log('ล้างที่แต่งไว้ไม่ได้', error));
    setOld({ design: blankCard(run), photo: null });
    setTurn(turn + 1);
  }

  return old ? <Editor key={turn} {...props} old={old.design} oldPhoto={old.photo} onRestart={restart} /> : <View style={styles.screen} />;
}

function Editor({ run, runs, trip, onBack, old, oldPhoto, onRestart }: Props & { old: Design; oldPhoto: Photo | null; onRestart(): void }) {
  const [template, setTemplate] = useState(TEMPLATES.find((t) => t.name === old.template)!);
  const [format, setFormat] = useState(FORMATS.find((f) => f.name === old.format)!);
  const [title, setTitle] = useState(old.title);
  const [place, setPlace] = useState(old.place);
  const [nearby, setNearby] = useState<Place[]>([]);
  const [stickers, setStickers] = useState(old.stickers);
  const [show, setShow] = useState(old.show);
  // เปลี่ยนเฉพาะบนการ์ด รอบที่บันทึกไว้คงเดิม
  const start = localInput(run.startedAt);
  const [when, setWhen] = useState(old.when);
  const [temp, setTemp] = useState(old.temp);
  const [asking, setAsking] = useState(false);
  const fileName = `${pet.id}-run-${start.slice(0, 10)}-${formatKm(run.distance)}km`;
  const [photo, setPhoto] = useState(oldPhoto);
  const [framing, setFraming] = useState(old.framing);
  const [box, setBox] = useState<Size | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  // 'รอ' คือหน้าต่างของเครื่องเปิดอยู่ (เลือกรูป แชร์) แอปไม่ได้ทำอะไร จึงไม่มีแมวเดิน
  const [busy, setBusy] = useState<'รอ' | Kind | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  // ไฟล์ที่ทำเสร็จแล้วบนเว็บ รอให้แตะอีกครั้งเพื่อเปิดหน้าต่างแชร์
  const [made, setMade] = useState<{ kind: Kind; file: File } | null>(null);
  const [canFilm, setCanFilm] = useState(false); // เบราว์เซอร์นี้ทำวิดีโอได้
  const [clearing, setClearing] = useState(false); // กำลังถามก่อนล้างที่แต่งไว้
  const card = useRef<ComponentRef<typeof View>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const stage = useRef<HTMLCanvasElement>(null);
  const tempField = useRef<ComponentRef<typeof TextInput>>(null);
  const ask = useRef<AbortController | null>(null); // null คือไม่ได้ถามอยู่ หรือไม่เอาคำตอบแล้ว
  const touch = useRef<{ fingers: number; x: number; y: number; gap: number } | null>(null);

  const making = busy === 'รูป' || busy === 'วิดีโอ';
  const live = { ...useLayout(), insets: useSafeAreaInsets() };
  const held = useRef(live);
  // สลับโครงแล้วการ์ดถูกสร้างใหม่ทั้งใบ หมุนจอตอนนิ้วยังแตะหรือกำลังทำไฟล์จึงรอให้เสร็จก่อน
  if (!dragging && !making) held.current = live;
  const { width, height, wide, short, insets } = held.current;
  const beside = width > height && width >= COLUMN; // การ์ดอยู่ซ้าย เครื่องมืออยู่ขวา
  const tall = height - insets.top - insets.bottom - 24;
  const room = width - insets.left - insets.right - 24;
  // เผื่อที่ให้ขนาดโพสต์ซึ่งกว้างกว่าเสมอ แถบขวาจะได้ไม่ขยับตอนสลับขนาด
  const side = Math.floor(clamp(room - tall * 0.8, 375, COLUMN));
  const most = beside ? Math.min(tall, ((room - side) * format.ratio[1]) / format.ratio[0]) : Math.min(height * 0.52, (width - 40) * 1.25);
  // กว้างและสูงเป็นจำนวนเต็มเสมอ ไม่งั้นรูปที่ส่งออกมีเส้นขาวบาง ๆ ที่ขอบ
  const step = Math.floor(most / format.ratio[1]);
  const previewWidth = step * format.ratio[0];
  const previewHeight = step * format.ratio[1];
  // วาดการ์ดเท่าขนาดส่งออกแล้วย่อให้พอดีจอ ตัวหนังสือในไฟล์จึงคม
  // บนเว็บวาดเท่าที่เห็น เพราะ html2canvas วัดขนาดเพี้ยนเมื่อกรอบนอกถูกย่อ
  const cardWidth = WEB ? previewWidth : 1080 / PixelRatio.get();
  const cardHeight = (cardWidth * format.height) / 1080;
  const shrink = previewWidth / cardWidth;

  const edits = useRef(0);
  const unsaved = useRef<Design | null>(null);
  useEffect(() => {
    setMade(null);
    if (!edits.current++) return; // เพิ่งเปิด ยังไม่ได้แต่งอะไร
    unsaved.current = { template: template.name, format: format.name, title, place, stickers, show, when, temp, framing };
    const timer = setTimeout(keep, SAVE_AFTER);
    return () => clearTimeout(timer);
  }, [template, format, title, place, stickers, show, when, temp, photo, framing]);

  useEffect(() => {
    // Safari อาจปิดหน้าทิ้งหลังสลับแอปโดยไม่บอกอีก จึงเขียนตั้งแต่ตอนหน้าถูกซ่อน pagehide เผื่อตอนโหลดหน้าใหม่
    const sub = AppState.addEventListener('change', keep);
    if (WEB) window.addEventListener('pagehide', keep);
    return () => {
      sub.remove();
      if (WEB) window.removeEventListener('pagehide', keep);
      keep();
      dropAsk();
    };
  }, []);

  useEffect(() => () => void (photo && dropPhoto(run.id, photo)), [photo]);

  useEffect(() => {
    nearbyPlaces(run.points).then(setNearby, (error) => log('เปิดรายชื่อสถานที่ไม่ได้', error));
    if (WEB) import('./cardVideo').then(({ canRecord }) => setCanFilm(canRecord()), (error) => log('เปิดตัวทำวิดีโอไม่ได้', error));
  }, [run]);

  // ดูจากรอบที่วิ่งก่อนหน้า ป้าย "ใหม่" จึงอยู่กับรอบที่ปลดล็อกเสมอ ไม่ต้องจำเพิ่ม
  const total = totalOf(runs);
  const before = totalOf(runs.filter((r) => r.startedAt < run.startedAt));
  const arrived = arrivedBy(run, runs, trip);
  const choose = useCallback(
    (item: Template) => {
      const left = (item.unlockAt ?? 0) * 1000 - total;
      if (left <= 0) {
        setNote(null);
        setTemplate(item);
        return;
      }
      // ของที่ปลดล็อกรออยู่ตามสถานีเฉพาะเส้นแรก เส้นอื่นบอกแค่ระยะรวม
      const station = isFirstTrip(trip) && STATIONS.find((s) => s.km === item.unlockAt);
      tell({
        text: station
          ? `🔒 แบบ${item.name}รออยู่ที่สถานี${station.name} วิ่งอีก ${kmLeft(left)} กม. ก็ถึงแล้ว${sound}`
          : `🔒 แบบ${item.name}ยังล็อกอยู่ วิ่งอีก ${kmLeft(left)} กม. ก็ได้แล้ว${sound}`,
      });
    },
    [total, trip],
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

  function keep() {
    const design = unsaved.current;
    unsaved.current = null;
    if (design) saveDesign(run.id, design).catch(cannotKeep);
  }

  function cannotKeep(error: unknown) {
    log('เก็บที่แต่งไว้ไม่ได้', error);
    if (warned || !card.current) return;
    warned = true;
    tell({ text: `${mood.shock} เก็บที่แต่งไว้ลงเครื่องไม่ได้ ที่ว่างอาจเต็ม แต่งต่อและบันทึกรูปได้ตามปกติ แต่ถ้าปิดแอป ที่แต่งไว้จะหาย (รอบวิ่งยังอยู่)` });
  }

  function restart() {
    unsaved.current = null; // ไม่งั้นตอนปิดหน้าเดิมจะเขียนของเก่ากลับลงไป
    onRestart();
  }

  async function attempt(what: NonNullable<typeof busy>, work: () => Promise<Note | void>, failure: string) {
    setBusy(what);
    setNote(null);
    try {
      const done = await work();
      if (done) tell(done);
    } catch (error) {
      log(failure, error);
      tell({ text: `${mood.cry} ${REASONS[(error as Error)?.name] ?? failure}` });
    } finally {
      setBusy(null);
    }
  }

  function addPhoto(result: ImagePicker.ImagePickerResult): Note | void {
    if (result.canceled) return;
    const { uri, width, height } = result.assets[0];
    if (!width || !height) {
      log('เปิดรูปนี้ไม่ได้', `ขนาด ${width} x ${height}`);
      return { text: `${mood.cry} เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น` };
    }
    const next = { uri, width, height };
    setPhoto(next);
    setFraming(CENTERED);
    savePhoto(run.id, next, color.pad).catch(cannotKeep);
  }

  const pickPhoto = () =>
    attempt('รอ', async () => addPhoto(await ImagePicker.launchImageLibraryAsync()), 'เปิดรูปไม่ได้ ลองเลือกใหม่อีกครั้ง');

  const takePhoto = () =>
    attempt('รอ', async () => {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) return { text: `${mood.shock} แอปยังใช้กล้องไม่ได้ เปิดตั้งค่าแล้วอนุญาตกล้องก่อน`, settings: true };
      return addPhoto(await ImagePicker.launchCameraAsync());
    }, 'เปิดกล้องไม่ได้ ลองเลือกรูปจากเครื่องแทน');

  function put(name: keyof Show, on: boolean) {
    setShow((old) => ({ ...old, [name]: on }));
    if (!on) return;
    // สติกเกอร์อันนี้อาจถูกปิดไว้ในแถว "แปะอะไรบ้าง" เปิดจากแถวนี้แล้วต้องเห็นบนการ์ดเลย
    const { piece } = DETAILS.find((d) => d.name === name)!;
    setStickers((old) => ({ ...old, [piece]: { ...old[piece], on: true } }));
  }

  function retime(next: string) {
    // ตั้งเวลาเองแล้วต้องเห็นบนการ์ดเลย แก้แค่วันที่ไม่เกี่ยว
    if (next && next.slice(11) !== (when || start).slice(11)) put('clock', true);
    setWhen(next);
  }

  function putTemp(text: string) {
    const kept = cleanTemp(text);
    setTemp(kept);
    if (kept) put('temp', true);
  }

  function dropAsk() {
    ask.current?.abort();
    ask.current = null;
  }

  function typeTemp(text: string) {
    dropAsk(); // พิมพ์เองแล้ว คำตอบที่มาช้าห้ามทับ
    setAsking(false);
    putTemp(text);
  }

  // ไม่ใช้ attempt เพราะระหว่างรอยังพิมพ์หรือกดกลับได้
  async function askWeather() {
    const mine = (ask.current = new AbortController());
    const timer = setTimeout(() => mine.abort(), ASK_LIMIT);
    setAsking(true);
    setNote(null);
    try {
      const answer = await askTemp(run.points[0], new Date(when || start).getTime(), mine.signal);
      if (ask.current !== mine) return;
      log('ถามอากาศแล้ว');
      putTemp(answer);
    } catch (error) {
      if (ask.current !== mine) return;
      log('ถามอากาศไม่ได้', mine.signal.aborted ? `รอเกิน ${ASK_LIMIT} ms` : error);
      tell({ text: `${mood.cry} ถามอากาศไม่ได้ ลองอีกครั้ง หรือพิมพ์อุณหภูมิเองได้เลย` });
    } finally {
      clearTimeout(timer);
      if (ask.current === mine) {
        ask.current = null;
        setAsking(false);
      }
    }
  }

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
    const { default: html2canvas } = await late(import('html2canvas-pro'));
    const drawn = await html2canvas(card.current as unknown as HTMLElement, { scale: 1080 / cardWidth, logging: false, onclone: loadFontsIn });
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = format.height;
    canvas.getContext('2d')!.drawImage(drawn, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.95));
    return new File([blob!], `${fileName}.jpg`, { type: 'image/jpeg' });
  }

  async function film() {
    Keyboard.dismiss();
    if (!beside) scroll.current?.scrollTo({ y: 0, animated: false });
    const { recordCard } = await late(import('./cardVideo'));
    await new Promise(requestAnimationFrame); // รอ canvas ขึ้นจอก่อน
    const made = await Promise.race([
      recordCard(card.current as unknown as HTMLElement, stage.current!, format.height),
      new Promise<never>((_, stop) => setTimeout(() => stop(new Error(`ทำวิดีโอเกิน ${FILM_LIMIT} ms`)), FILM_LIMIT)),
    ]);
    return new File([made], `${fileName}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: made.type });
  }

  const save = () =>
    attempt('รูป', async () => {
      const { granted } = await MediaLibrary.requestPermissionsAsync(true);
      if (!granted) return { text: `${mood.shock} แอปยังบันทึกรูปไม่ได้ เปิดตั้งค่าแล้วอนุญาตให้เพิ่มรูปก่อน`, settings: true };
      await MediaLibrary.Asset.create(await timed('รูป', capture));
      return { text: `บันทึกลงแอปรูปภาพแล้ว ${mood.love}` };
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
        download(file);
        return { text: `ดาวน์โหลด${kind}แล้ว ${mood.love}` };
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
        return { text: kind === 'รูป' ? `รูปพร้อมแล้ว ${mood.love} แตะปุ่มอีกครั้งเพื่อบันทึกหรือแชร์` : `วิดีโอพร้อมแล้ว ${mood.love} แตะ "แชร์วิดีโอ" เพื่อบันทึกหรือแชร์` };
      }
    }, `ทำ${kind}ไม่ได้ ลองอีกครั้ง`);

  const at = photo && box && fit(photo, box, framing);
  const locked = busy !== null || loading || asking;
  const recording = busy === 'วิดีโอ';
  const decorating = template.stickers;
  const hands: Hands = {
    spots: stickers,
    shrink,
    onMove: (name, x, y) => setStickers((old) => ({ ...old, [name]: { ...old[name], x, y } })),
    onHold: setDragging,
  };
  const details = cardDetails(when || start, show, temp);
  const empty: { [name: string]: boolean } = {
    route: !hasRoute(run),
    title: !title.trim(),
    place: !place.trim(),
    date: !details.date,
    clock: !details.clock,
    temp: !details.temp,
  };

  const saved = <Text style={[styles.small, styles.tip]}>✅ เซฟรอบนี้แล้ว กลับมาทำรูปอีกกี่ใบก็ได้</Text>;
  const arrival = arrived && (
    <Text style={styles.arrived}>
      🎉 ขบวนรถด่วนถึงสถานี{arrived.name}แล้ว{sound}
      {arrived.name === trip.to && ' สุดเส้นทางแล้ว ไปเลือกเส้นใหม่กัน 🎫'}
    </Text>
  );
  const hint = (photo || decorating) && (
    <Text style={[styles.small, styles.tip]}>
      {!decorating ? 'ลากเพื่อขยับรูป กางสองนิ้วเพื่อซูม 🐾' : photo ? 'ลากได้ทั้งสติกเกอร์และรูป กางสองนิ้วเพื่อซูมรูป 🐾' : `ลากสติกเกอร์ไปแปะตรงไหนก็ได้${sound} 🐾`}
    </Text>
  );
  const preview = (
    <View
      style={[
        styles.stage,
        beside
          ? { flexGrow: 1, justifyContent: 'center', paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left }
          : { marginHorizontal: Math.min(0, (COLUMN - width) / 2) }, // จอกว้างกว่าคอลัมน์ สีพื้นยังเต็มจอ
        recording && { pointerEvents: 'none' },
      ]}
    >
      {!beside && saved}
      {!beside && arrival}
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
              {...details}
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
          <Pressable accessibilityRole="button" accessibilityLabel="ใส่รูปของวันนี้" disabled={busy !== null} onPress={pickPhoto} style={decorating ? styles.hintSmall : styles.hint}>
            <Text style={[styles.hintText, (short || width < 375) && styles.hintTight]}>{decorating ? 'ใส่รูป 📸' : 'แตะใส่รูปวันนี้ 📸'}</Text>
          </Pressable>
        )}
        {recording && <canvas ref={stage} width={1080} height={format.height} style={{ position: 'absolute', width: '100%', height: '100%' }} />}
      </View>
      {!beside && hint}
    </View>
  );

  const tools = (
    <SafeAreaView edges={beside ? ['top', 'right', 'bottom'] : undefined} style={beside ? { width: side + insets.right } : styles.fill}>
      <View style={[styles.header, styles.column]}>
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
        contentContainerStyle={[styles.content, styles.column, recording && { pointerEvents: 'none' }]}
        scrollEnabled={!dragging}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        // บนเว็บคีย์บอร์ดทำให้หน้าเลื่อนเอง ถ้าตั้ง on-drag คีย์บอร์ดจะปิดทันทีที่เปิด
        keyboardDismissMode={WEB ? 'none' : 'on-drag'}
      >
        {beside ? <View style={styles.group}>{saved}{arrival}{hint}</View> : preview}

        <View style={styles.row}>
          <Button look="soft" label="เลือกรูป" emoji="🖼️" onPress={pickPhoto} disabled={busy !== null} />
          <Button look="soft" label="ถ่ายรูป" emoji="📸" onPress={takePhoto} disabled={busy !== null} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.thumbs, wide && !short && styles.wrap]}>
          {TEMPLATES.map((item) => (
            <Thumb
              key={item.name}
              item={item}
              run={run}
              {...details}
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

        <View style={styles.group}>
          <Text style={[styles.label, styles.inset]}>วันเวลาและอากาศ 📅</Text>
          <Chips>
            {DETAILS.map(({ name, label, piece }) => {
              // ขึ้นตามที่เห็นบนการ์ดจริง ปิดสติกเกอร์ไปแล้วชิปนี้ก็ดับด้วย
              const on = show[name] && !empty[piece] && (!decorating || stickers[piece].on);
              return (
                <Chip
                  key={name}
                  label={label}
                  selected={on}
                  onPress={() => (name === 'temp' && !/\d/.test(temp) ? tempField.current?.focus() : put(name, !on))}
                />
              );
            })}
          </Chips>
          <View style={styles.field}>
            <Text style={styles.label}>วันและเวลาบนการ์ด 🕕</Text>
            {WEB ? (
              <input
                type="datetime-local"
                aria-label="วันและเวลาบนการ์ด"
                value={when}
                max="9999-12-31T23:59"
                onChange={(e) => retime(e.target.value)}
                // ระหว่างพิมพ์วันที่ยังไม่ครบค่าจะว่างชั่วคราว จึงเติมเวลาจริงกลับตอนออกจากช่อง
                onBlur={() => when || setWhen(start)}
                style={DATE_INPUT}
              />
            ) : (
              // shortcut: บนเครื่องจริงดูได้อย่างเดียว ต้องลง datetimepicker เมื่อออกแอป iOS
              <Text style={styles.small}>{inline(...Object.values(cardDetails(start, { ...SHOW, clock: true }, '')))}</Text>
            )}
            {when !== start && (
              <Pressable accessibilityRole="button" accessibilityLabel="กลับเป็นเวลาจริง" onPress={() => setWhen(start)} style={styles.settings}>
                <Text style={[styles.buttonText, { textDecorationLine: 'underline' }]}>กลับเป็นเวลาจริง ↩️</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>อุณหภูมิ °C 🌡️</Text>
            <View style={styles.weather}>
              <TextInput
                ref={tempField}
                accessibilityLabel="อุณหภูมิ °C"
                value={temp}
                onChangeText={typeTemp}
                // แป้นตัวเลขล้วนของ iPhone ไม่มีเครื่องหมายลบ
                keyboardType="numbers-and-punctuation"
                placeholder="29"
                placeholderTextColor={color.ash}
                returnKeyType="done"
                style={[styles.input, { width: 92 }]}
              />
              {run.points.length > 0 && <Button look="soft" label="ถามอากาศให้" emoji="🌡️" onPress={askWeather} disabled={locked} />}
            </View>
            {run.points.length > 0 && (
              <>
                <Text style={styles.small}>ส่งแค่ตำแหน่งคร่าว ๆ (ราว 10 กม.) กับวันที่บนการ์ดไปถาม Open-Meteo ตอนแตะเท่านั้น{sound}</Text>
                <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://open-meteo.com/')} style={styles.credit}>
                  <Text style={[styles.small, { textDecorationLine: 'underline' }]}>ข้อมูลอากาศจาก Open-Meteo.com (CC BY 4.0)</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={[styles.label, styles.inset]}>ล้างการ์ดใบนี้ 🧽</Text>
          <Text style={[styles.small, styles.inset, clearing && { color: color.soot }]}>
            {clearing ? `รูปและที่แต่งไว้จะหายหมด (รอบวิ่งไม่หาย) ล้างเลยไหม${sound}` : `อยากได้อีกแบบ เลือกแบบข้างบนได้เลย ไม่ต้องล้าง${sound} · ปุ่มนี้ล้างรูปและที่แต่งไว้ รอบวิ่งยังอยู่ครบ`}
          </Text>
          <View style={styles.row}>
            {/* ปุ่มล้างจริงอยู่คนละฝั่งกับปุ่มแรก แตะเบิ้ลจึงไม่ล้าง */}
            {clearing ? (
              <>
                <Button look="line" label="เก็บไว้" emoji="🐾" onPress={() => setClearing(false)} disabled={false} />
                <Button look="soft" label="ล้างเลย" emoji="🧽" onPress={restart} disabled={locked} />
              </>
            ) : (
              <>
                <Button look="soft" label="เริ่มแต่งใหม่" emoji="🧽" onPress={() => setClearing(true)} disabled={locked} />
                <View style={styles.fill} />
              </>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {asking && <Loading label={`${pet.name}กำลังถามอากาศ`} />}
        {making && <Loading label={recording ? `${pet.name}กำลังทำวิดีโอ เปิดหน้านี้ค้างไว้นะ` : `${pet.name}กำลังทำรูป`} />}
        {note && (
          <View role="alert" style={[styles.note, styles.column]}>
            <Text style={styles.noteText}>{note.text}</Text>
            {note.settings && (
              <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()} style={styles.settings}>
                <Text style={[styles.buttonText, { textDecorationLine: 'underline' }]}>เปิดตั้งค่า</Text>
              </Pressable>
            )}
          </View>
        )}
        <View style={[styles.row, styles.column]}>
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

  return (
    <View style={[styles.screen, beside && { flexDirection: 'row' }]}>
      {beside && preview}
      {tools}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  screen: { flex: 1, overflow: 'hidden', backgroundColor: color.fur },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8 },
  back: { minWidth: 44, minHeight: 44, justifyContent: 'center' },
  formats: { flexDirection: 'row', borderRadius: 22, backgroundColor: color.padSoft },
  format: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 22 },
  content: { gap: 20, paddingBottom: 24 },
  stage: { alignItems: 'center', gap: 8, paddingVertical: 16, backgroundColor: color.padSoft },
  preview: { borderRadius: 14, overflow: 'hidden' },
  hint: { ...StyleSheet.absoluteFill, alignItems: 'center', paddingTop: '50%' },
  hintSmall: { position: 'absolute', top: '46%', left: '8%', minHeight: 44 }, // ช่องเดียวที่ไม่มีสติกเกอร์อยู่เลยตอนเปิดครบ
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
  hintTight: { paddingHorizontal: 8, fontSize: 13, lineHeight: 22, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  button: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 25, borderWidth: 2, borderColor: 'transparent' },
  main: { minWidth: 160, backgroundColor: color.ginger }, // จอกว้าง 320 ข้อความยังอยู่บรรทัดเดียว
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
  tip: { paddingHorizontal: 20, textAlign: 'center' },
  group: { gap: 8 },
  inset: { marginHorizontal: 20 },
  chips: { gap: 8, paddingHorizontal: 20 },
  wrap: { width: '100%', flexWrap: 'wrap' }, // จอใหญ่ขึ้นบรรทัดใหม่ เมาส์เลื่อนข้างไม่ถนัด
  chip: { minWidth: 44, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1.5, borderColor: color.ash, borderRadius: 22 },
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
  weather: { flexDirection: 'row', gap: 12 },
  footer: { gap: 8, paddingVertical: 10, borderTopWidth: 1, borderColor: color.line, backgroundColor: color.fur },
  note: { paddingHorizontal: 20 },
  noteText: { fontFamily: font.textMed, fontSize: 15, lineHeight: 24, color: color.soot },
  settings: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});

// ปิดหน้าตาเดิมของ Safari ไม่งั้นช่องกว้างตามใจตัวเองจนล้นขอบจอ
const DATE_INPUT = {
  ...styles.input,
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  margin: 0,
  padding: '0 16px',
  borderStyle: 'solid',
  backgroundColor: 'transparent',
  appearance: 'none',
  textAlign: 'left',
} as CSSProperties;
