import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type CSSProperties } from 'react';
import {
  AccessibilityInfo,
  AppState,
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
  type NativeTouchEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { useBack } from './back';
import { askTemp, cardDetails, cleanTemp, inline, localInput, SHOW, type Show } from './cardDetails';
import {
  changeLibrary,
  dropPhoto,
  loadCutouts,
  loadDesign,
  loadLibrary,
  loadPhoto,
  makeCutout,
  readDesign,
  removeCard,
  removeCutout,
  saveCutout,
  saveDesign,
  savePhoto,
  type Cutout,
  type Design,
  type Framing,
  type Photo,
} from './cardStore';
import { Chip, Chips } from './Chips';
import { device, forDevice } from './device';
import { download } from './download';
import { arrivedBy, isFirstTrip, totalOf, type Trip } from './journey';
import { COLUMN, useLayout } from './layout';
import { addMine, countUse, dropMine, editMine, EMPTY, newId, ratingText, sameLayout, type Change, type Layout, type Library } from './library';
import { Loading } from './Loading';
import { log } from './log';
import { loadFontsIn, scaleGlow } from './offlineFiles';
import { MoodFace } from './MoodFace';
import { mood, pet, READY, sound } from './pets';
import { petSticker } from './petStickers';
import { Picture } from './Picture';
import { nearbyPlaces, type Place } from './places';
import { brokenBy, RECORD_NAMES, recordValue, type RecordKind } from './records';
import { NO_BROWSER_GESTURES, pose, STICKERS, type Hands } from './StickerLayer';
import {
  clamp,
  covers,
  FACES,
  FACTS,
  follow,
  followPet,
  MOST,
  nextLine,
  nextTurn,
  reshape,
  resized,
  type Box,
  type Extra,
  type Face,
  type Fact,
  type Fingers,
  type Spot,
  type Sticker,
} from './stickers';
import { StickerTray } from './StickerTray';
import { TemplatePicker, type Item } from './TemplatePicker';
import { SEE_THROUGH, TEMPLATES, templatesFor } from './templates';
import { color, font } from './theme';
import { formatKm, hasRoute, type Run } from './track';

type Note = { text: string; settings?: true; keep?(): void };
type Kind = 'รูป' | 'วิดีโอ' | 'สติกเกอร์';

const WEB = Platform.OS === 'web';
const ANDROID = WEB && device.system === 'android';
const OWN = TEMPLATES.find((t) => t.stickers)!; // แบบของฉันทุกอันวาดด้วยแบบนี้
const PET_IDS = READY.map((p) => p.id);
const CENTERED: Framing = { x: 0.5, y: 0.5, zoom: 1 };
const CAN_PASTE = WEB && navigator.clipboard?.read !== undefined; // iOS ต้องเปิดผ่าน https
// กดค้างบนรูปใน Chrome ของ Android คือเมนูบันทึกรูป ขึ้นมาแล้วชิ้นที่จับอยู่หลุดมือ
const NO_HOLD_MENU = WEB && ({ onContextMenu: (event: Event) => event.preventDefault() } as object);
const FILM_LIMIT = 60_000; // ms ปกติเสร็จใน 10-15 วินาที
const FORMATS = [
  { name: 'สตอรี่', height: 1920, ratio: [9, 16] },
  { name: 'โพสต์', height: 1350, ratio: [4, 5] },
];

const ASK_LIMIT = 8000; // ms
const SLOP = 4; // px บนจอ นิ้วสั่นตอนแตะไม่นับเป็นการลาก
const STRAY = 16; // px บนจอ นิ้วแรกขยับไม่เกินนี้แล้วนิ้วที่สองลง คือตั้งใจกาง ไม่ได้ลากอยู่
const SPREAD = 24; // px บนจอ กางคร่อมชิ้นที่เลือกไว้แล้วเยื้องได้เท่านี้
const SAVE_AFTER = 400; // ms หลังแก้ครั้งสุดท้าย ลากนิ้วอยู่จึงไม่เขียนทุกเฟรม
// piece คือสติกเกอร์ที่ชิปนี้คุมเนื้อหาอยู่
const DETAILS = [
  { name: 'day', label: 'วันที่', piece: 'date' },
  { name: 'month', label: 'เดือน', piece: 'date' },
  { name: 'year', label: 'ปี', piece: 'date' },
  { name: 'clock', label: 'เวลาเริ่ม', piece: 'clock' },
  { name: 'temp', label: 'อุณหภูมิ', piece: 'temp' },
] as const;
const NO_RECORDS: RecordKind[] = [];
const FACT_LABELS: Record<Fact, string> = {
  route: 'เส้นทาง 🗺️',
  distance: 'ระยะทาง 🏁',
  title: 'ชื่อ ✏️',
  place: 'สถานที่ 📍',
  time: 'เวลา ⏱️',
  pace: 'เพซ 💨',
  stack: 'ระยะ เพซ เวลา 🤍',
  date: 'วันที่ 📅',
  clock: 'เวลาเริ่ม 🕕',
  temp: 'อุณหภูมิ 🌡️',
  medal: 'ตราสถิติ 🏅',
};

/** ขนาดรูปบนกรอบ และจุดกึ่งกลางที่ดันกลับเข้ามาแล้วไม่ให้เห็นขอบว่าง */
function fit(photo: Photo, box: Box, { x, y, zoom }: Framing) {
  // เผื่อ 0.5% กันเส้นขอบบาง ๆ จากการปัดพิกเซล
  const scale = Math.max(box.width / photo.width, box.height / photo.height) * 1.005 * zoom;
  const width = photo.width * scale;
  const height = photo.height * scale;
  const halfX = box.width / 2 / width;
  const halfY = box.height / 2 / height;
  return { width, height, x: clamp(x, halfX, 1 - halfX), y: clamp(y, halfY, 1 - halfY) };
}

const blankCard = (run: Run): Design => ({
  template: templatesFor(run)[0].name,
  format: FORMATS[0].name,
  title: '',
  place: '',
  stickers: STICKERS,
  show: SHOW,
  when: localInput(run.startedAt),
  temp: '',
  framing: CENTERED,
  mine: '',
  kept: {},
});

let warned = false; // บอกเรื่องเก็บที่แต่งไว้ไม่ได้ครั้งเดียวพอ

/** ไฟล์ของตัวทำรูปหายได้ถ้าเว็บเพิ่งอัปเดตหรือเน็ตหลุด ลองซ้ำไม่ช่วย ต้องโหลดหน้าใหม่ */
const late = <T,>(part: Promise<T>) =>
  part.catch((error) => {
    throw Object.assign(new Error(String(error)), { name: 'PartMissing' });
  });

const REASONS: { [name: string]: string | undefined } = {
  PartMissing: 'โหลดตัวทำรูปไม่ได้ เช็กเน็ต ปิดแอปแล้วเปิดใหม่นะ รอบวิ่งเก็บไว้แล้ว',
  NothingLeft: 'บนการ์ดยังไม่มีอะไรให้คัดลอก แปะสักชิ้นก่อนนะ',
  PageHidden: 'สลับไปแอปอื่นตอนทำวิดีโอไม่ได้นะ เปิดหน้านี้ค้างไว้แล้วลองใหม่',
};

// สติกเกอร์ยังใช้ไม่ได้จนกว่าจะเอาไปวาง จึงบอกขั้นต่อไปเสมอ
const PASTE_FILE = 'ในสตอรี่แตะสติกเกอร์รูปภาพ แล้วเลือกรูปนี้มาวางได้เลย';

/** ตัดขอบใสรอบภาพทิ้ง ไม่เหลืออะไรเลยได้ null */
function trimmed(drawn: HTMLCanvasElement) {
  const { width, height } = drawn;
  const { data } = drawn.getContext('2d')!.getImageData(0, 0, width, height);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let i = 3, at = 0; i < data.length; i += 4, at++) {
    if (data[i] < 8) continue; // เงาจาง ๆ มองไม่เห็นไม่นับ
    const x = at % width;
    if (x < left) left = x;
    if (x > right) right = x;
    if (top === height) top = (at - x) / width;
    bottom = (at - x) / width;
  }
  if (right < 0) return null;
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: right - left + 1, height: bottom - top + 1 });
  canvas.getContext('2d')!.drawImage(drawn, -left, -top);
  return canvas;
}

function Button({ label, emoji, onPress, disabled, look, small }: {
  label: string;
  emoji: string;
  onPress(): void;
  disabled: boolean;
  look: 'main' | 'soft' | 'line';
  small?: boolean; // อยู่แถวละสามปุ่ม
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
      <Text style={[styles.buttonText, small && styles.buttonSmall]}>
        {label} {emoji}
      </Text>
    </Pressable>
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

/** ปุ่มบนแถบของสติกเกอร์ที่เลือกอยู่ */
function Tool({ label, emoji, onPress }: { label: string; emoji: string; onPress(): void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.5 }]}>
      <Text style={styles.toolIcon}>{emoji}</Text>
      <Text style={styles.toolName}>{label}</Text>
    </Pressable>
  );
}

type Props = { run: Run; runs: Run[]; best: number; trip: Trip; from: string; onBack(): void; onFeedback(text: string): void };

/** เปิดที่แต่งค้างไว้ของรอบนี้ขึ้นมาก่อน แล้วค่อยให้แต่งต่อ */
export function CardScreen(props: Props) {
  const { run, runs } = props;
  useBack(props.onBack, props.from === 'home' ? 1 : 2); // กลับไปรายงาน ยังถอยต่อไปหน้าแรกได้
  const [old, setOld] = useState<{ design: Design; photo: Photo | null; blank: boolean } | null>(null);
  const [cutouts, setCutouts] = useState<Cutout[]>([]);
  const [unread, setUnread] = useState(false); // เปิดกล่องรูปสติกเกอร์ไม่ได้ ในถาดจึงไม่ครบ
  const [library, setLibrary] = useState<Library>(EMPTY);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const lost = (error: unknown) => {
      log('เปิดที่แต่งไว้ไม่ได้', error);
      return null;
    };
    Promise.all([loadDesign(run.id).catch(lost), loadPhoto(run.id).catch(lost), loadCutouts(), loadLibrary(PET_IDS).catch(lost)]).then(([text, photo, { cutouts, trouble }, library]) => {
      // แบบที่ล็อกก็รับ ก่อน 0.8.0 ลบรอบแล้วแบบที่ได้แล้วกลับไปล็อก การ์ดที่ทำไว้ต้องหน้าตาเดิม
      const design = readDesign(text, blankCard(run), templatesFor(run).map((t) => t.name), FORMATS.map((f) => f.name), PET_IDS);
      // รูปที่เอาออกจากถาดไปแล้วไม่ต้องค้างในการ์ด แต่ถ้ารอบนี้เปิดถาดไม่ได้ อย่าเพิ่งทิ้ง
      if (trouble) lost(trouble);
      else design.stickers = design.stickers.filter((s) => s.kind !== 'cutout' || cutouts.some((c) => c.id === s.cutout));
      // น้องที่ยังไม่ถูกแตะเปลี่ยนตามน้องที่เลือกทุกที่พร้อมกัน ไม่งั้นการ์ดจะดูเหมือนถูกแก้จากแบบ
      const fresh = <T extends Layout>(old: T): T => ({ ...old, stickers: followPet(old.stickers, STICKERS) });
      design.stickers = followPet(design.stickers, STICKERS);
      design.kept = Object.fromEntries(Object.entries(design.kept).map(([id, layout]) => [id, fresh(layout)]));
      // แบบที่ใส่อยู่ถูกลบไปแล้ว ของบนการ์ดยังอยู่ครบ กลายเป็น "จัดเอง"
      if (!library?.mine.some(({ id }) => id === design.mine)) design.mine = '';
      setCutouts(cutouts);
      setUnread(!!trouble);
      setLibrary(library ? { ...library, mine: library.mine.map(fresh) } : EMPTY);
      setOld({ design, photo, blank: !text });
    });
  }, []);

  /** จอเปลี่ยนทันที ล้มเหลวคือลงเครื่องไม่ได้ แต่ยังใช้ต่อได้จนปิดแอป */
  const change = (next: Change) => {
    setLibrary(next);
    return changeLibrary(next, PET_IDS).catch((error) => {
      log('เก็บแบบของฉันกับดาวไม่ได้', error);
      throw error;
    });
  };

  function restart() {
    removeCard(run.id).catch((error) => log('ล้างที่แต่งไว้ไม่ได้', error));
    setOld({ design: blankCard(run), photo: null, blank: true });
    setTurn(turn + 1);
  }

  return old ? <Editor key={turn} {...props} old={old.design} oldPhoto={old.photo} blank={old.blank} cutouts={cutouts} setCutouts={setCutouts} unread={unread} library={library} change={change} onRestart={restart} /> : <View style={styles.screen} />;
}

type EditorProps = Props & {
  old: Design;
  oldPhoto: Photo | null;
  blank: boolean; // ยังไม่เคยแต่ง
  cutouts: Cutout[];
  setCutouts(change: (all: Cutout[]) => Cutout[]): void;
  unread: boolean;
  library: Library;
  change(next: Change): Promise<void>;
  onRestart(): void;
};

function Editor({ run, runs, best, trip, onBack, onFeedback, old, oldPhoto, blank, cutouts, setCutouts, unread, library, change: changeSaved, onRestart }: EditorProps) {
  const [template, setTemplate] = useState(TEMPLATES.find((t) => t.name === old.template)!);
  const [format, setFormat] = useState(FORMATS.find((f) => f.name === old.format)!);
  const [title, setTitle] = useState(old.title);
  const [place, setPlace] = useState(old.place);
  const [nearby, setNearby] = useState<Place[]>([]);
  const [stickers, setStickers] = useState(old.stickers);
  const [selected, setSelected] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false); // ถาดสติกเกอร์เปิดอยู่
  const [mine, setMine] = useState(old.mine);
  const kept = useRef(old.kept);
  const [aside, setAside] = useState<{ [mine: string]: Sticker[] | undefined }>({}); // ที่จัดไว้ก่อนแตะกลับเป็นแบบเดิม
  const [show, setShow] = useState(old.show);
  // เปลี่ยนเฉพาะบนการ์ด รอบที่บันทึกไว้คงเดิม
  const start = localInput(run.startedAt);
  const [when, setWhen] = useState(old.when);
  const [temp, setTemp] = useState(old.temp);
  const [asking, setAsking] = useState(false);
  const { period } = run; // มีเมื่อเป็นการ์ดสรุปเดือนหรือปี ไม่มีวันเดียว สภาพอากาศ หรือสถานีให้พูดถึง
  const fileName = `${pet.id}-${period ? `${period.span}-${period.key}` : `run-${start.slice(0, 10)}`}-${formatKm(run.distance)}km`;
  const [photo, setPhoto] = useState(oldPhoto);
  const [framing, setFraming] = useState(old.framing);
  const [box, setBox] = useState<Box | null>(null);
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
  // from คือชิ้นที่กำลังจับ ไม่มีคือจับรูป · sure คือตกลงแล้วว่าจับอะไร นิ้วที่ลงเพิ่มไม่เปลี่ยนใจ
  const touch = useRef<{ start: Fingers; last: Fingers; from?: Sticker; now?: Sticker; sure: boolean } | null>(null);
  const corner = useRef({ x: 0, y: 0 }); // มุมการ์ดบนหน้า ตอนนิ้วแรกลง
  const grabbed = useRef<string | null>(null); // สติกเกอร์ที่นิ้วใดนิ้วหนึ่งลงโดน
  const boxes = useRef<{ [id: string]: Box }>({}); // ขนาดจริงก่อนย่อขยาย
  const [, remeasured] = useState(0);
  const latest = useRef(stickers);
  latest.current = stickers;
  const selectedNow = useRef(selected);
  selectedNow.current = selected;
  const earlier = useRef<string | null>(null); // ชิ้นที่เลือกอยู่ก่อนนิ้วแรกลง
  const seen = useRef<Sticker[]>([]); // ชิ้นที่เห็นบนการ์ดตอนนี้

  const making = busy !== null && busy !== 'รอ';
  const live = { ...useLayout(), insets: useSafeAreaInsets() };
  const held = useRef(live);
  // สลับโครงแล้วการ์ดถูกสร้างใหม่ทั้งใบ หมุนจอตอนนิ้วยังแตะหรือกำลังทำไฟล์จึงรอให้เสร็จก่อน
  if (!dragging && !making) held.current = live;
  const { width, height, short, insets } = held.current;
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
    setNote((old) => (old?.keep ? null : old)); // ไฟล์ที่รอเก็บเป็นของก่อนแก้
    if (!edits.current++) return; // เพิ่งเปิด ยังไม่ได้แต่งอะไร
    unsaved.current = { template: template.name, format: format.name, title, place, stickers, show, when, temp, framing, mine, kept: kept.current };
    const timer = setTimeout(keep, SAVE_AFTER);
    return () => clearTimeout(timer);
  }, [template, format, title, place, stickers, show, when, temp, photo, framing, mine]);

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

  // ดูจากรอบที่วิ่งก่อนหน้า ป้าย "ใหม่" จึงอยู่กับรอบที่ปลดล็อกเสมอ ไม่ต้องจำเพิ่ม · รอบที่ลบไปแล้วถือว่าวิ่งก่อนรอบนี้
  const gone = best - totalOf(runs);
  const before = gone + totalOf(runs.filter((r) => r.startedAt < run.startedAt));
  const arrived = period ? undefined : arrivedBy(run, runs, trip);

  const broken = useMemo(() => brokenBy(run, runs), [run, runs]);

  const every = useMemo(
    (): Item[] => [
      ...TEMPLATES.map((t) => ({ key: t.name, name: t.name, template: t })),
      ...library.mine.map((m) => ({ key: m.id, name: m.name, template: OWN, mine: m })),
    ],
    [library.mine],
  );
  const items = useMemo(() => every.filter((item) => !item.template.period || period), [every]);
  const chosen = items.find(({ key }) => key === mine) ?? items.find(({ key }) => key === template.name)!;
  const changed = chosen.mine !== undefined && !sameLayout(chosen.mine, { stickers, show });
  // แบบของฉันยังจำรูปที่เอาออกจากถาดไปแล้ว บนการ์ดมองไม่เห็นและเอาออกเองไม่ได้ จึงไม่นับ
  const has = (cutout: string) => cutouts.some(({ id }) => id === cutout);
  const real = (s: Sticker) => s.kind !== 'cutout' || unread || has(s.cutout);
  // เทียบและคืนเฉพาะชิ้นบนการ์ด ชิปวันที่กับอุณหภูมิเป็นของที่ผู้ใช้กรอก ไม่ใช่การจัดวาง
  const original = chosen.mine?.stickers ?? STICKERS;
  const moved = template.stickers === true && !sameLayout({ stickers: original.filter(real), show }, { stickers: stickers.filter(real), show });
  const layout = (): Layout => ({ stickers: latest.current, show });
  /**
   * จำที่จัดไว้กับแบบที่กำลังจะเปลี่ยนออก แตะกลับมาแล้วยังอยู่
   * ของแบบที่ใส่อยู่ไม่ค้างใน kept ถ้าค้างคือแบบที่ใส่ถูกลบไปแล้ว และในนั้นคือที่จัดเองไว้ ห้ามเอาหน้าตาของแบบที่ลบไปทับ
   */
  const putAway = () => {
    const { [mine]: own, ...rest } = kept.current;
    kept.current = mine && !changed ? rest : { ...rest, [mine]: own ?? layout() };
  };
  const choose = useCallback(
    (item: Item) => {
      const to = item.mine?.id ?? '';
      if (to !== mine) {
        putAway();
        const { [to]: again, ...rest } = kept.current;
        kept.current = rest;
        const next = again ?? item.mine ?? layout();
        setStickers(next.stickers);
        setShow(next.show);
        setMine(to);
        setSelected(null);
        needPets(next.stickers);
      }
      setNote(null);
      setTemplate(item.template);
    },
    [mine, changed, show],
  );

  /** วางชิ้นใหม่ทั้งชุด ที่จัดอยู่พักไว้ให้แตะคืนได้จนกว่าจะออกจากการ์ดใบนี้ */
  function rearrange(next: Sticker[]) {
    setAside({ ...aside, [mine]: moved ? latest.current : undefined });
    setStickers(next);
    setSelected(null);
    needPets(next);
  }

  function addTemplate(name: string) {
    const id = newId();
    // ที่ขยับไว้กลายเป็นแบบใหม่แล้ว แบบเดิมกลับเป็นอย่างที่เก็บไว้
    const { [mine]: _, ...rest } = kept.current;
    kept.current = mine ? rest : { '': layout(), ...kept.current };
    setMine(id);
    changeSaved(addMine({ id, name, ...layout() })).then(
      () => {
        log('เก็บแบบของฉัน');
        tell({ text: `เก็บแบบ "${name}" แล้ว ${mood.love} ใช้กับรอบไหนก็ได้` });
      },
      cannotKeepLibrary,
    );
  }

  function updateTemplate() {
    changeSaved(editMine(mine, layout())).then(() => tell({ text: `อัปเดตแบบ "${chosen.name}" แล้ว ${mood.love} การ์ดใบก่อน ๆ ยังเหมือนเดิม` }), cannotKeepLibrary);
  }

  function removeTemplate() {
    setMine(''); // ของบนการ์ดใบนี้อยู่ต่อเป็น "จัดเอง"
    changeSaved(dropMine(mine)).then(() => tell({ text: `ลบแบบ "${chosen.name}" แล้ว การ์ดที่ทำไว้ยังอยู่${sound}` }), cannotKeepLibrary);
  }

  const cannotKeepLibrary = () => tell({ text: `${mood.shock} เก็บแบบลงเครื่องไม่ได้ ที่ว่างอาจเต็ม ยังใช้ต่อได้จนกว่าจะปิดแอป` });
  // นับเมื่อบันทึกหรือแชร์สำเร็จเท่านั้น นับไม่ได้ก็ไม่ต้องกวน รูปได้ไปแล้ว
  const used = () => changeSaved(countUse(chosen.key, Date.now())).catch(() => {});

  const decorating = template.stickers;
  const cardBox = { width: cardWidth, height: cardHeight };
  const boxOf = (id: string) => boxes.current[id] ?? { width: 0, height: 0 };
  // นิ้วบนการ์ดจัดการที่นี่ที่เดียว: นิ้วเดียวจับสิ่งที่อยู่ใต้นิ้ว สองนิ้วจับสิ่งที่อยู่ตรงกลางระหว่างนิ้ว
  const pan = useMemo(() => {
    const read = (touches: readonly NativeTouchEvent[]): Fingers => {
      const [a, b = a] = touches;
      return {
        count: touches.length,
        x: ((a.pageX + b.pageX) / 2 - corner.current.x) / shrink,
        y: ((a.pageY + b.pageY) / 2 - corner.current.y) / shrink,
        gap: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
        angle: (Math.atan2(b.pageY - a.pageY, b.pageX - a.pageX) * 180) / Math.PI,
      };
    };
    const under = (at: Fingers) => {
      const hit = seen.current.filter((s) => covers(s, at, boxOf(s.id), cardBox, s.id === earlier.current ? SPREAD / shrink : 0));
      return hit.find((s) => s.id === earlier.current) ?? hit.at(-1);
    };
    const begin = (start: Fingers) => {
      const was = touch.current;
      const landed = () => seen.current.find((s) => s.id === grabbed.current);
      let from = was ? (was.now ?? was.from) : landed();
      if (start.count > 1 && !was?.sure) {
        // ชิ้นเล็กกว่าระยะนิ้ว นิ้วจึงคร่อมชิ้น ไม่ได้ลงบนชิ้น ดูว่านิ้วไหนโดนอะไรไม่ได้
        const owner = under(start) ?? (photo ? undefined : landed());
        if (owner?.id !== from?.id) {
          const first = was?.now && was.from; // นิ้วแรกเผลอขยับไปแล้ว คืนที่เดิม
          if (first) change(first.id, () => first);
          from = owner;
        }
      }
      touch.current = { start, last: start, from, sure: was?.sure || start.count > 1 };
      setSelected(from?.id ?? null);
      if (from || photo) setDragging(true); // แตะที่ว่างตอนไม่มีรูป ยังเลื่อนหน้าได้
    };
    const stop = () => {
      grabbed.current = null;
      touch.current = null;
      setDragging(false);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => photo !== null || decorating === true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: ({ nativeEvent: { pageX, pageY, locationX, locationY } }) => {
        corner.current = { x: pageX - locationX, y: pageY - locationY };
        earlier.current = selectedNow.current;
      },
      onPanResponderStart: ({ nativeEvent: { touches } }) => begin(read(touches)), // ทุกนิ้วที่ลงเพิ่ม
      onPanResponderMove: ({ nativeEvent: { touches } }) => {
        const was = touch.current;
        if (!was || !touches.length) return;
        const now = read(touches);
        // ยกนิ้วออกหนึ่งนิ้ว จุดกลางจะกระโดด ให้เริ่มวัดใหม่
        if (was.start.count !== now.count) return begin(now);
        const { last, from } = was;
        was.last = now;
        was.sure ||= Math.hypot(now.x - was.start.x, now.y - was.start.y) * shrink > STRAY;
        if (from) {
          const moved = (was.now = follow(from, was.start, now, boxOf(from.id), cardBox, SLOP / shrink));
          change(from.id, () => moved);
          return;
        }
        if (!photo || !box) return;
        setFraming((old) => {
          const at = fit(photo, box, old);
          return {
            x: at.x - (now.x - last.x) / at.width,
            y: at.y - (now.y - last.y) / at.height,
            zoom: clamp(last.gap && now.gap ? (old.zoom * now.gap) / last.gap : old.zoom, 1, 4),
          };
        });
      },
      onPanResponderRelease: stop,
      onPanResponderTerminate: stop,
    });
  }, [photo, box, shrink, cardWidth, cardHeight, decorating]);

  useEffect(() => {
    if (decorating) needPets(old.stickers);
  }, []);

  useEffect(() => {
    if (unread && decorating && latest.current.some((s) => s.kind === 'cutout' && !has(s.cutout))) tell({ text: `${mood.cry} เปิดรูปสติกเกอร์ไม่ได้ กดกลับแล้วเปิดการ์ดใบนี้ใหม่นะ` });
  }, [decorating, mine]);

  const needPets = (list: Sticker[]) =>
    Promise.all(list.map((s) => s.kind === 'pet' && petSticker(s.pet, s.face))).catch(() =>
      tell({ text: `${mood.cry} โหลดสติกเกอร์น้องได้ไม่ครบ เช็กเน็ตแล้วเปิดการ์ดใบนี้ใหม่` }),
    );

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

  const change = (id: string, next: (old: Sticker) => Sticker) => setStickers((old) => old.map((s) => (s.id === id ? next(s) : s)));
  const showFact = (kind: Fact, on: boolean) => change(kind, (old) => ({ ...old, on }) as Sticker);

  const ready = (id: string, face: Face) =>
    petSticker(id, face).then(
      () => true,
      () => tell({ text: `${mood.cry} โหลดสติกเกอร์นี้ไม่ได้ เช็กเน็ตแล้วแตะใหม่อีกครั้ง` }),
    );

  async function stick(extra: Extra) {
    setNote(null);
    const [who, unit] = extra.kind === 'pet' ? ['น้อง', 'ตัว'] : ['รูป', 'รูป'];
    if (latest.current.filter((s) => s.kind === extra.kind && real(s)).length >= MOST) return tell({ text: `การ์ดใบนี้มี${who}ครบ ${MOST} ${unit}แล้ว เอาออกสัก${unit}ก่อนนะ${sound}` });
    if (extra.kind === 'pet' && !(await ready(extra.pet, extra.face))) return;
    const id = Math.random().toString(36).slice(2);
    const n = latest.current.length; // แปะติดกันหลายอันกระจายกันเอง
    setStickers((old) => [...old.filter(real), { ...extra, id, x: 0.1 + 0.27 * (n % 4), y: 0.3 + 0.15 * (n % 3), size: 1, turn: 0 }]);
    setSelected(id);
    if (!beside) reveal();
  }

  /** เลื่อนขึ้นแค่พอให้เห็นชิ้นที่เพิ่งแปะ ถาดใต้การ์ดจะได้ยังอยู่ใต้นิ้ว แตะอันต่อไปได้เลย */
  function reveal() {
    if (!WEB) return scroll.current?.scrollTo({ y: 0 });
    const page = scroll.current!.getScrollableNode() as unknown as HTMLElement;
    const shown = (card.current as unknown as HTMLElement).getBoundingClientRect();
    page.scrollTop -= Math.max(0, page.getBoundingClientRect().top - shown.top - shown.height * 0.2); // ชิ้นใหม่อยู่ต่ำกว่านี้เสมอ
  }

  async function addCutout(uri: string) {
    const cutout = await makeCutout(uri);
    setCutouts((all) => [...all, cutout]);
    saveCutout(cutout).catch(cannotKeep);
    await stick({ kind: 'cutout', cutout: cutout.id });
  }

  const pickCutout = () =>
    attempt('รอ', async () => {
      const { canceled, assets } = await ImagePicker.launchImageLibraryAsync();
      if (!canceled) await addCutout(assets[0].uri);
    }, 'เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น');

  const pasteCutout = () =>
    attempt('รอ', async () => {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find((t) => t.startsWith('image/'));
        if (type) return addCutout(URL.createObjectURL(await item.getType(type)));
      }
      return { text: `ยังไม่มีรูปที่คัดลอกไว้ ไปคัดลอกรูปมาก่อนนะ${sound}` };
    }, forDevice({ ios: 'วางรูปไม่ได้ ถ้ามีปุ่ม "วาง" ขึ้นมาให้แตะด้วย หรือใช้ปุ่มเพิ่มรูปแทน', android: 'วางรูปไม่ได้ ถ้าเครื่องถามให้กดอนุญาต หรือใช้ปุ่มเพิ่มรูปแทน' }));

  function dropCutout({ id }: Cutout) {
    setCutouts((all) => all.filter((c) => c.id !== id));
    setStickers((old) => old.filter((s) => s.kind !== 'cutout' || s.cutout !== id));
    removeCutout(id).catch((error) => log('เอารูปออกจากถาดไม่ได้', error));
  }

  function put(name: keyof Show, on: boolean) {
    setShow((old) => ({ ...old, [name]: on }));
    // สติกเกอร์อันนี้อาจถูกปิดไว้ในแถว "แปะอะไรบ้าง" เปิดจากแถวนี้แล้วต้องเห็นบนการ์ดเลย
    if (on) showFact(DETAILS.find((d) => d.name === name)!.piece, true);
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
  async function drawWeb(clear?: true) {
    const { default: html2canvas } = await late(import('html2canvas-pro'));
    const scale = 1080 / cardWidth;
    return html2canvas(card.current as unknown as HTMLElement, {
      scale,
      logging: false,
      ...(clear && { backgroundColor: null }),
      onclone: async (page, copy) => {
        if (clear) {
          copy.style.backgroundColor = 'transparent';
          for (const back of copy.querySelectorAll<HTMLElement>('[data-motion=photo], [data-motion=still]')) back.style.visibility = 'hidden';
        }
        await loadFontsIn(page);
        scaleGlow(copy, scale);
      },
    });
  }

  async function captureWeb() {
    const drawn = await drawWeb();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = format.height;
    canvas.getContext('2d')!.drawImage(drawn, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.95));
    return new File([blob!], `${fileName}.jpg`, { type: 'image/jpeg' });
  }

  /** เส้นทาง ตัวเลข และสติกเกอร์บนพื้นใส ไม่มีรูปถ่ายกับฉากหลัง */
  async function captureClear() {
    const canvas = trimmed(await drawWeb(true));
    if (!canvas) throw Object.assign(new Error('การ์ดว่าง'), { name: 'NothingLeft' });
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    return new File([blob!], `${fileName}.png`, { type: 'image/png' });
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
      used();
      return { text: `บันทึกลงแอปรูปภาพแล้ว ${mood.love}` };
    }, 'บันทึกไม่ได้ เช็กว่าเครื่องยังมีที่ว่าง แล้วลองอีกครั้ง');

  const share = () =>
    attempt('รูป', async () => {
      await Sharing.shareAsync(await timed('รูป', capture));
      used(); // shortcut: iOS ไม่บอกว่ากดปิดแผ่นแชร์ จึงนับทุกครั้ง แก้เมื่อออกแอป iOS
    }, 'แชร์ไม่ได้ ลองกดบันทึกรูป แล้วแชร์จากแอปรูปภาพแทน');

  function putDown(kind: Kind, file: File): Note {
    download(file);
    const next = kind === 'สติกเกอร์' ? ` ${PASTE_FILE}` : ANDROID ? ' เปิดดูในแกลเลอรีหรือ Google Photos ได้เลย' : '';
    return { text: `${ANDROID ? `เก็บ${kind}ลงเครื่องแล้ว ${mood.love} อยู่ในโฟลเดอร์ดาวน์โหลด` : `ดาวน์โหลด${kind}แล้ว ${mood.love}`}${next}` };
  }

  /** แผ่นแชร์ของ Android ไม่มีปุ่มบันทึกรูปเหมือน iPhone ปิดแผ่นแล้วจึงถามให้ */
  const offerKeep = (kind: Kind, file: File, shared: boolean): Note | void =>
    ANDROID
      ? {
          text: `เก็บ${kind}ไว้ในเครื่องด้วยไหม${sound}`,
          keep: () => {
            tell(putDown(kind, file));
            if (!shared) used();
          },
        }
      : undefined;

  const saveWeb = (kind: Kind, work: () => Promise<File>) =>
    attempt(kind, async () => {
      const version = edits.current;
      const ready = made?.kind === kind;
      const file = ready ? made.file : await timed(kind, work);
      if (!card.current) return; // กดกลับไประหว่างรอ
      return handOver(kind, file, version, ready);
    }, `ทำ${kind}ไม่ได้ ลองอีกครั้ง`);

  /** ส่งไฟล์ให้หน้าต่างแชร์ของเครื่อง เครื่องไหนแชร์ไฟล์ไม่ได้ก็ดาวน์โหลดแทน */
  async function handOver(kind: Kind, file: File, version: number, again: boolean): Promise<Note | void> {
    setBusy('รอ');
    if (!navigator.canShare?.({ files: [file] })) {
      used();
      return putDown(kind, file);
    }
    try {
      await navigator.share({ files: [file] });
      used();
      return offerKeep(kind, file, true) ?? (kind === 'สติกเกอร์' ? { text: `ถ้าบันทึกภาพไว้ ${PASTE_FILE}` } : undefined);
    } catch (error) {
      const { name } = error as Error;
      if (name === 'AbortError') return offerKeep(kind, file, false); // ผู้ใช้ปิดหน้าต่างแชร์เอง
      // Safari เปิดหน้าต่างแชร์ให้เฉพาะตอนเพิ่งแตะ ถ้าทำไฟล์นานเกินต้องให้แตะใหม่
      if (name !== 'NotAllowedError' || again) throw error;
      log('แชร์ต้องแตะอีกครั้ง', error);
      if (version === edits.current) setMade({ kind, file }); // แก้การ์ดระหว่างทำรูป ให้ทำใหม่รอบหน้า
      return { text: kind === 'รูป' ? `รูปพร้อมแล้ว ${mood.love} แตะปุ่มอีกครั้งเพื่อบันทึกหรือแชร์` : `${kind}พร้อมแล้ว ${mood.love} แตะ "แชร์${kind}" เพื่อบันทึกหรือแชร์` };
    }
  }

  const copySticker = () =>
    attempt('สติกเกอร์', async () => {
      const version = edits.current;
      if (made?.kind === 'สติกเกอร์') return handOver('สติกเกอร์', made.file, version, true); // คัดลอกไม่ได้ไปแล้วรอบหนึ่ง
      const file = timed('สติกเกอร์', captureClear);
      try {
        // Safari ให้เขียนคลิปบอร์ดเฉพาะตอนเพิ่งแตะ จึงเขียนทันทีแล้วให้รูปตามไปทีหลัง ห้ามมี await ก่อนบรรทัดนี้
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
        used();
        return { text: `คัดลอกแล้ว ${mood.love} เปิดสตอรี่ใน Instagram ใส่รูปหรือคลิป แตะ Aa แล้วกดค้างเลือกวาง` };
      } catch (error) {
        const ready = await file; // ทำรูปไม่สำเร็จเองก็จบตรงนี้
        log('คัดลอกสติกเกอร์ไม่ได้ ส่งเป็นไฟล์แทน', error);
        if (card.current) return handOver('สติกเกอร์', ready, version, false);
      }
    }, 'ทำสติกเกอร์ไม่ได้ ลองอีกครั้ง');

  const at = photo && box && fit(photo, box, framing);
  const locked = busy !== null || loading || asking;
  const recording = busy === 'วิดีโอ';
  const hands: Hands = {
    shrink,
    onGrab: (id) => {
      grabbed.current ??= id;
    },
    // นิ้วอื่นค้างอยู่บนปุ่ม การ์ดจึงไม่ได้เริ่มจับ ไม่ล้างแล้วครั้งหน้าลากที่ว่างจะไปขยับชิ้นนี้
    onDrop: () => {
      if (!touch.current) grabbed.current = null;
    },
    onSize: (id, size) => {
      boxes.current[id] = size;
      if (id === selected) remeasured((n) => n + 1);
    },
  };
  const details = cardDetails(when || start, show, temp, period?.name);
  const empty: { [name: string]: boolean } = {
    route: !hasRoute(run),
    title: !title.trim(),
    place: !place.trim(),
    date: !details.date,
    clock: !details.clock,
    temp: !details.temp,
    medal: !broken.length,
  };
  const pasted = (kind: Fact) => !empty[kind] && stickers.some((s) => s.kind === kind && 'on' in s && s.on);
  const facts = FACTS.filter((kind) => !empty[kind] && (decorating || kind === 'medal')); // แบบอื่นวางของไว้ให้แล้ว เลือกได้แค่ตรา
  const records = pasted('medal') ? broken : NO_RECORDS;
  seen.current = decorating ? stickers.filter((s) => ('on' in s ? pasted(s.kind) : s.kind === 'pet' || has(s.cutout))) : [];
  const picked = seen.current.find((s) => s.id === selected);
  const untouched = stickers.length === STICKERS.length && stickers.every((s, i) => s === STICKERS[i]);

  // ลากหนึ่งเฟรมไม่ต้องวาดถาดกับแถวแบบใหม่ ทำได้เพราะคำสั่งข้างในอ่านค่าล่าสุดจาก ref และ setState เท่านั้น
  const tray = useMemo(
    () => <StickerTray cutouts={cutouts} onStick={stick} onAdd={pickCutout} onPaste={CAN_PASTE ? pasteCutout : undefined} onRemove={dropCutout} onClose={() => setPasting(false)} />,
    [cutouts, beside],
  );
  const uri = photo?.uri;
  const picker = useMemo(
    () => (
      <TemplatePicker
        items={items}
        chosen={chosen}
        library={library}
        change={changeSaved}
        onChoose={choose}
        onAdd={addTemplate}
        onUpdate={updateTemplate}
        onRemove={removeTemplate}
        onSend={() => onFeedback(ratingText(every, library))}
        tell={tell}
        changed={changed}
        moved={moved}
        undoable={decorating === true && aside[mine] !== undefined}
        onReset={() => rearrange(original)}
        onUndo={() => rearrange(aside[mine]!)}
        blank={blank && chosen.key === OWN.name}
        total={best}
        before={before}
        onRoute={isFirstTrip(trip) && gone < 1} // ทศนิยมบวกคนละลำดับอาจต่างกันนิดเดียว
        run={run}
        records={records}
        when={when || start}
        show={(mine && kept.current['']?.show) || show} // แบบของแอปกลับไปใช้ค่านี้เมื่อถอดแบบของฉัน
        temp={temp}
        uri={uri}
        cutouts={cutouts}
      />
    ),
    [items, library, choose, chosen.key, moved, aside, best, before, trip, when, temp, uri, cutouts, records],
  );
  const saved = <Text style={[styles.small, styles.tip]}>{period ? '🗓️ วิ่งเพิ่มแล้วเปิดใบนี้อีก ตัวเลขนับใหม่ให้เอง' : '✅ เซฟรอบนี้แล้ว กลับมาทำรูปอีกกี่ใบก็ได้'}</Text>;
  const cheer = broken.length > 0 && (
    <View style={styles.cheer}>
      <MoodFace face="happy" style={styles.cheerFace} />
      <Text style={[styles.arrived, styles.cheerText, arrived && styles.tight]}>
        🏅 ทำลายสถิติแล้ว{sound}
        {'\n' + broken.map((kind) => `${RECORD_NAMES[kind]} ${Object.values(recordValue(kind, run)).join(' ')}`).join(arrived ? ' · ' : '\n')}
      </Text>
    </View>
  );
  const arrival = arrived && (
    <Text style={[styles.arrived, cheer && styles.tight]}>
      🎉 ขบวนรถด่วนถึงสถานี{arrived.name}แล้ว{sound}
      {arrived.name === trip.to && ' สุดเส้นทางแล้ว ไปเลือกเส้นใหม่กัน 🎫'}
    </Text>
  );
  const hint = (photo || decorating) && (
    <Text style={[styles.small, styles.tip]}>{decorating ? 'ลากได้ กางสองนิ้วย่อ ขยาย หมุน 🐾' : 'ลากเพื่อขยับรูป กางสองนิ้วเพื่อซูม 🐾'}</Text>
  );

  function toolbar(sticker: Sticker) {
    const { id } = sticker;
    const own = (next: (old: Sticker) => Partial<Spot>) =>
      change(id, (old) => reshape(old, next(old), boxOf(id), cardBox));
    const nextFace = async () => {
      const now = latest.current.find((s) => s.id === id);
      if (now?.kind !== 'pet') return;
      const face = FACES[(FACES.indexOf(now.face) + 1) % FACES.length];
      if (await ready(now.pet, face)) change(id, (old) => ({ ...old, face }) as Sticker);
    };
    return (
      <View accessibilityRole="toolbar" style={[styles.tools, recording && { pointerEvents: 'none' }]}>
        <Tool label="เล็กลง" emoji="➖" onPress={() => own((s) => ({ size: resized(s.size, 1 / 1.2) }))} />
        <Tool label="ใหญ่ขึ้น" emoji="➕" onPress={() => own((s) => ({ size: resized(s.size, 1.2) }))} />
        <Tool label="หมุน" emoji="🔄" onPress={() => own((s) => ({ turn: nextTurn(s.turn) }))} />
        {sticker.kind === 'route' && <Tool label="แบบเส้น" emoji="🎨" onPress={() => change(id, nextLine)} />}
        <Tool label="บนสุด" emoji="🔝" onPress={() => setStickers((old) => [...old.filter((s) => s.id !== id), ...old.filter((s) => s.id === id)])} />
        {sticker.kind === 'pet' && <Tool label="สีหน้า" emoji={mood.laugh} onPress={nextFace} />}
        <Tool label="เอาออก" emoji="🗑️" onPress={() => ('on' in sticker ? showFact(sticker.kind, false) : setStickers((old) => old.filter((s) => s.id !== id)))} />
      </View>
    );
  }
  // ที่เดียวกันเสมอไม่ว่าจะเลือกชิ้นอยู่หรือเปล่า ของข้างล่างจึงไม่ขยับหนีนิ้ว
  const slot = <View style={[styles.slot, beside && { marginBottom: 8 }]}>{picked ? toolbar(picked) : <>{saved}{hint}</>}</View>;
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
      {!beside && cheer}
      {!beside && arrival}
      <View {...pan.panHandlers} {...NO_HOLD_MENU} style={[styles.preview, { width: previewWidth, height: previewHeight }, (photo || picked) && NO_BROWSER_GESTURES]}>
        <View style={{ width: cardWidth, height: cardHeight, transformOrigin: 'top left', transform: [{ scale: shrink }] }}>
          <View
            ref={card}
            collapsable={false}
            style={{ width: cardWidth, height: cardHeight, overflow: 'hidden', backgroundColor: color.fur }}
          >
            <template.Card
              run={run}
              records={records}
              title={title.trim()}
              place={place.trim()}
              {...details}
              layout={{ stickers, cutouts }}
              hands={hands}
              width={cardWidth}
              height={cardHeight}
              pictured={photo !== null}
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
          {/* อยู่นอกการ์ด จึงไม่มีทางติดไปในรูปหรือวิดีโอ */}
          {picked && <View style={[pose(picked, cardBox), boxes.current[picked.id], styles.frame, { borderWidth: 2 / shrink / picked.size, outlineWidth: 2 / shrink / picked.size }]} />}
        </View>
        {/* ปฏิทินที่ตั้งชื่อยาวไม่เหลือที่ให้ปุ่มนี้ ยังใส่รูปได้จากปุ่มใต้การ์ด */}
        {!photo && !template.whole && !(decorating && (picked || !untouched)) && !(template.period && title) && (
          // แบบจัดเองต้องเหลือที่ให้ลากสติกเกอร์ ปุ่มจึงเท่าตัวหนังสือ เริ่มจัดแล้วต้องหายไป ชิ้นที่ลากมาตรงนี้จะได้หยิบคืนได้
          <Pressable accessibilityRole="button" accessibilityLabel={period ? 'ใส่รูป' : 'ใส่รูปของวันนี้'} disabled={busy !== null} onPress={pickPhoto} style={decorating ? [styles.hintSmall, records.length > 0 && { top: '30%' }] : template.period ? styles.hintTop : styles.hint}>
            <Text style={[styles.hintText, (short || width < 375) && styles.hintTight]}>{decorating ? 'ใส่รูป 📸' : period ? 'แตะใส่รูป 📸' : 'แตะใส่รูปวันนี้ 📸'}</Text>
          </Pressable>
        )}
        {recording && <canvas ref={stage} width={1080} height={format.height} style={{ position: 'absolute', width: '100%', height: '100%' }} />}
      </View>
      {!beside && slot}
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
      {beside && slot}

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
        <View style={styles.top}>
          {beside ? <>{cheer}{arrival}</> : preview}
          {decorating && pasting && tray}
          <View style={[styles.row, decorating && { gap: 8 }]}>
            <Button look="soft" label="เลือกรูป" emoji="🖼️" onPress={pickPhoto} disabled={busy !== null} small={decorating} />
            <Button look="soft" label="ถ่ายรูป" emoji="📸" onPress={takePhoto} disabled={busy !== null} small={decorating} />
            {decorating && !pasting && <Button look="soft" label="แปะน้อง" emoji={mood.face} onPress={() => setPasting(true)} disabled={busy !== null} small />}
          </View>
          {picker}
          {WEB && SEE_THROUGH.includes(template.name) && (
            <View style={styles.group}>
              <View style={styles.row}>
                <Button look="soft" label={made?.kind === 'สติกเกอร์' ? 'แชร์สติกเกอร์' : 'คัดลอกเป็นสติกเกอร์'} emoji={made?.kind === 'สติกเกอร์' ? '💌' : '📋'} onPress={copySticker} disabled={locked} />
              </View>
              <Text style={[styles.small, styles.tip]}>{`ได้${hasRoute(run) ? 'เส้นทาง' : pet.name}กับตัวเลขพื้นใส ไว้วางในสตอรี่`}</Text>
            </View>
          )}
        </View>

        {facts.length > 0 && (
          <View style={styles.group}>
            <Text style={[styles.label, styles.inset]}>แปะอะไรบ้าง 🐾</Text>
            <Chips>
              {facts.map((kind) => (
                <Chip key={kind} label={FACT_LABELS[kind]} selected={pasted(kind)} onPress={() => showFact(kind, !pasted(kind))} />
              ))}
            </Chips>
          </View>
        )}

        <Field label="ชื่อบนการ์ด" emoji="✏️" value={title} onChange={setTitle} placeholder={period ? 'เช่น วิ่งครบตามที่ตั้งใจไว้' : 'เช่น วิ่งเช้าวันอาทิตย์'} />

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

        {!period && (
          <View style={styles.group}>
            <Text style={[styles.label, styles.inset]}>วันเวลาและอากาศ 📅</Text>
            <Chips>
              {DETAILS.map(({ name, label, piece }) => {
                // ขึ้นตามที่เห็นบนการ์ดจริง ปิดสติกเกอร์ไปแล้วชิปนี้ก็ดับด้วย
                const on = show[name] && !empty[piece] && (!decorating || pasted(piece));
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
        )}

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
        {making && <Loading label={recording ? `${pet.name}กำลังทำวิดีโอ เปิดหน้านี้ค้างไว้นะ` : `${pet.name}กำลังทำ${busy}`} />}
        {note && (
          <View role="alert" style={[styles.note, styles.column, note.keep && styles.noteRow]}>
            <Text style={styles.noteText}>{note.text}</Text>
            {note.settings && (
              <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()} style={styles.settings}>
                <Text style={[styles.buttonText, { textDecorationLine: 'underline' }]}>เปิดตั้งค่า</Text>
              </Pressable>
            )}
            {note.keep && (
              <Pressable accessibilityRole="button" accessibilityLabel="เก็บลงเครื่อง" onPress={note.keep} style={styles.settings}>
                <Text style={[styles.buttonText, { textDecorationLine: 'underline' }]}>เก็บลงเครื่อง 💾</Text>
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
  top: { gap: 12 }, // ชิดกันพอให้เปิดการ์ดมาแล้วเห็นแถวแบบ
  stage: { alignItems: 'center', gap: 8, paddingVertical: 12, backgroundColor: color.padSoft },
  preview: { borderRadius: 14, overflow: 'hidden' },
  frame: { borderColor: color.soot, borderRadius: 4, outlineColor: color.fur, outlineStyle: 'solid', pointerEvents: 'none' }, // สองสีคู่กัน เห็นบนรูปทั้งมืดและสว่าง
  slot: { minHeight: 48, justifyContent: 'center' },
  tools: { flexDirection: 'row', justifyContent: 'center', gap: 4 },
  tool: { minWidth: 46, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: color.pad },
  toolIcon: { fontSize: 18, lineHeight: 26 },
  toolName: { fontFamily: font.textBold, fontSize: 12, lineHeight: 20, color: color.soot },
  hint: { ...StyleSheet.absoluteFill, alignItems: 'center', paddingTop: '50%' },
  hintTop: { ...StyleSheet.absoluteFill, alignItems: 'flex-start', padding: '2%' }, // กลางปฏิทินมีหน้าน้องกับคำพูด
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
  buttonSmall: { fontSize: 15 },
  arrived: { paddingHorizontal: 20, fontFamily: font.textBold, fontSize: 16, lineHeight: 26, textAlign: 'center', color: color.soot },
  tight: { fontSize: 14, lineHeight: 22 }, // สองข่าวดีพร้อมกัน ยังต้องเหลือที่ให้การ์ดกับแถวแบบ
  cheer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  cheerFace: { width: 72, height: 72, marginTop: -4, marginBottom: -12 }, // ใต้คางว่างกว่าเหนือหู
  cheerText: { flexShrink: 1, paddingHorizontal: 4 },
  small: { fontFamily: font.textMed, fontSize: 14, lineHeight: 22, color: color.ash },
  tip: { paddingHorizontal: 20, textAlign: 'center' },
  group: { gap: 8 },
  inset: { marginHorizontal: 20 },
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
  noteRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12 }, // จอนอนเตี้ย ปุ่มขึ้นบรรทัดใหม่แล้วบังเครื่องมือหมด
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
