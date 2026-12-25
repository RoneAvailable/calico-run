import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ComponentRef, type CSSProperties } from 'react';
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
import { formatKcal, totalKcal } from './kcal';
import { report } from './report';
import { loadBody } from './store';
import { useBack } from './back';
import { Button } from './Button';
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
import { Chip } from './Chips';
import { cleanWords, isBubble, nextBubble } from './decorList';
import { device, forDevice } from './device';
import { download } from './download';
import { Header } from './Header';
import { Icon } from './Icon';
import { arrivedBy, isFirstTrip, isUnchosen, movedText, totalOf, type Trip } from './journey';
import { COLUMN, useLayout } from './layout';
import { addMine, countUse, dropMine, editMine, EMPTY, firstPick, newId, ratingText, rememberDecor, sameLayout, type Change, type Layout, type Library } from './library';
import { Loading } from './Loading';
import { log } from './log';
import { loadFontsIn, scaleGlow } from './offlineFiles';
import { MoodFace } from './MoodFace';
import { mood, pet, READY, sound } from './pets';
import { petSticker } from './petStickers';
import { Picture } from './Picture';
import { nearbyPlaces, type Place } from './places';
import { brokenBy, RECORD_NAMES, recordValue, type RecordKind } from './records';
import { Row } from './Row';
import { NO_BROWSER_GESTURES, pose, STICKERS, type Hands } from './StickerLayer';
import {
  clamp,
  covers,
  FACES,
  follow,
  followPet,
  MOST,
  nextLine,
  nextTurn,
  reshape,
  resized,
  withKcal,
  type Box,
  type Extra,
  type Face,
  type Fact,
  type Fingers,
  type Spot,
  type Sticker,
} from './stickers';
import { StickerTray } from './StickerTray';
import { Arrange, Rate, TemplatePicker, type Item } from './TemplatePicker';
import { SEE_THROUGH, TEMPLATES, templatesFor } from './templates';
import { color, input, radius, space, thai } from './theme';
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
const TOAST = 3000; // ms
// ค่าที่เปิดปิดได้ในทุกแบบ ไม่ใช่แค่จัดเอง
const DETAILS: { [kind in Fact]?: (keyof Show)[] } = { date: ['day', 'month', 'year'], clock: ['clock'], temp: ['temp'] };
const NO_RECORDS: RecordKind[] = [];
const FACT_LABELS: Record<Fact, string> = {
  route: 'เส้นทาง',
  distance: 'ระยะทาง',
  time: 'เวลา',
  pace: 'เพซ',
  date: 'วันที่',
  clock: 'เวลาเริ่ม',
  temp: 'อุณหภูมิ',
  kcal: 'แคล',
  title: 'ชื่อ',
  place: 'สถานที่',
  stack: 'ตัวเลขเรียงซ้อน',
  medal: 'ตราสถิติ',
};
const KINDS = Object.keys(FACT_LABELS) as Fact[];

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

const blankCard = (run: Run, template: string): Design => ({
  template,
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

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange(text: string): void; placeholder: string }) {
  return (
    <View style={styles.group}>
      <Text style={thai.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        maxLength={40}
        placeholder={placeholder}
        placeholderTextColor={color.ash}
        returnKeyType="done"
        style={input}
      />
    </View>
  );
}

function BubbleField({ words, onChange, done }: { words: string; onChange(text: string): void; done(): void }) {
  const [draft, setDraft] = useState(words);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    if (!WEB) return;
    const reveal = () => (field.current as unknown as HTMLElement | null)?.scrollIntoView({ block: window.visualViewport && window.visualViewport.height < innerHeight ? 'center' : 'nearest' });
    reveal();
    window.visualViewport?.addEventListener('resize', reveal);
    return () => window.visualViewport?.removeEventListener('resize', reveal);
  }, []);
  return (
    <View style={styles.pair}>
      <TextInput
        ref={field}
        autoFocus
        accessibilityLabel="คำพูดบนการ์ด"
        style={[input, styles.fill]}
        value={draft}
        onChangeText={(text) => {
          const clean = cleanWords(text);
          // เก็บช่องว่างท้ายคำไว้ในช่องพิมพ์จนเริ่มคำถัดไป
          setDraft(clean && /\s$/.test(text) ? clean + ' ' : clean);
          onChange(clean);
        }}
        returnKeyType="done"
        onSubmitEditing={done}
      />
      <Button rank="link" label="เสร็จ" onPress={done} />
    </View>
  );
}

function Credit({ label, url }: { label: string; url: string }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(url)} style={styles.credit}>
      <Text style={[thai.fine, styles.creditText]}>{label}</Text>
    </Pressable>
  );
}

/** ปุ่มบนแถบของสติกเกอร์ที่เลือกอยู่ */
function Tool({ label, icon, onPress }: { label: string; icon: ComponentProps<typeof Icon>['name']; onPress(): void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.5 }]}>
      <Icon name={icon} size={20} />
      <Text style={[thai.fine, { color: color.soot }]}>{label}</Text>
    </Pressable>
  );
}

type Props = { run: Run; runs: Run[]; best: number; trip: Trip; from: string; onBack(): void; onFeedback(text: string): void };

/** เปิดที่แต่งค้างไว้ของรอบนี้ขึ้นมาก่อน แล้วค่อยให้แต่งต่อ */
export function CardScreen(props: Props) {
  const { run, best } = props;
  useBack(props.onBack, props.from === 'home' ? 1 : 2); // กลับไปรายงาน ยังถอยต่อไปหน้าแรกได้
  const [old, setOld] = useState<{ design: Design; photo: Photo | null } | null>(null);
  const [cutouts, setCutouts] = useState<Cutout[]>([]);
  const [unread, setUnread] = useState(false); // เปิดกล่องรูปสติกเกอร์ไม่ได้ ในถาดจึงไม่ครบ
  const [library, setLibrary] = useState<Library>(EMPTY);
  const [turn, setTurn] = useState(0);
  const [calories, setCalories] = useState('');

  const blankFor = (library: Library) => {
    const open = templatesFor(run).filter(({ unlockAt = 0 }) => unlockAt * 1000 <= best);
    return blankCard(run, run.period ? open[0].name : firstPick(open.map(({ name }) => ({ key: name, name })), library, hasRoute(run)));
  };

  useEffect(() => {
    const lost = (error: unknown) => {
      log('เปิดที่แต่งไว้ไม่ได้', error);
      return null;
    };
    Promise.all([loadDesign(run.id).catch(lost), loadPhoto(run.id).catch(lost), loadCutouts(), loadLibrary(PET_IDS).catch(lost), loadBody().catch(() => null)]).then(([text, photo, { cutouts, trouble }, library, body]) => {
      if (body) {
        const rounds = run.period
          ? report(props.runs, run.period.span === 'month' ? 'day' : 'month', run.startedAt).bars.flatMap((b) => b.runs)
          : [run];
        setCalories(`${formatKcal(totalKcal(rounds, body))} แคล`);
      }
      // แบบที่ล็อกก็รับ ก่อน 0.8.0 ลบรอบแล้วแบบที่ได้แล้วกลับไปล็อก การ์ดที่ทำไว้ต้องหน้าตาเดิม
      const design = readDesign(text, blankFor(library ?? EMPTY), templatesFor(run).map((t) => t.name), FORMATS.map((f) => f.name), PET_IDS);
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
      setOld({ design, photo });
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
    setOld({ design: blankFor(library), photo: null });
    setTurn(turn + 1);
  }

  return old ? <Editor calories={calories} key={turn} {...props} old={old.design} oldPhoto={old.photo} cutouts={cutouts} setCutouts={setCutouts} unread={unread} library={library} change={change} onRestart={restart} /> : <View style={styles.screen} />;
}

type EditorProps = Props & {
  calories: string;
  old: Design;
  oldPhoto: Photo | null;
  cutouts: Cutout[];
  setCutouts(change: (all: Cutout[]) => Cutout[]): void;
  unread: boolean;
  library: Library;
  change(next: Change): Promise<void>;
  onRestart(): void;
};

function Editor({ calories, run, runs, best, trip, onBack, onFeedback, old, oldPhoto, cutouts, setCutouts, unread, library, change: changeSaved, onRestart }: EditorProps) {
  const [template, setTemplate] = useState(TEMPLATES.find((t) => t.name === old.template)!);
  const [format, setFormat] = useState(FORMATS.find((f) => f.name === old.format)!);
  const [title, setTitle] = useState(old.title);
  const [place, setPlace] = useState(old.place);
  const [nearby, setNearby] = useState<Place[]>([]);
  const [stickers, setStickers] = useState(old.stickers);
  const [selected, setSelected] = useState<string | null>(null);
  const [writing, setWriting] = useState<string | null>(null);
  const [available, setAvailable] = useState(0);
  const [pasting, setPasting] = useState(false); // ถาดสติกเกอร์เปิดอยู่
  const [adding, setAdding] = useState(false); // กำลังเลือกว่าจะหยิบรูปหรือถ่ายใหม่
  const [mine, setMine] = useState(old.mine);
  const kept = useRef(old.kept);
  const [aside, setAside] = useState<{ [mine: string]: Sticker[] | undefined }>({}); // ที่จัดไว้ก่อนแตะกลับเป็นแบบเดิม
  const [show, setShow] = useState(old.show);
  // เปลี่ยนเฉพาะบนการ์ด รอบที่บันทึกไว้คงเดิม
  const start = localInput(run.startedAt);
  const [when, setWhen] = useState(old.when);
  const [temp, setTemp] = useState(old.temp);
  const [asking, setAsking] = useState(false);
  const [telling, setTelling] = useState(false); // บอกแล้วว่าส่งอะไรไปถามอากาศ แตะอีกทีจึงส่ง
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
  // เพิ่งวิ่งจบและเปิดการ์ดครั้งแรก เรื่องที่ควรบอกครั้งเดียวดูจากตัวนี้
  const [fresh] = useState(!period && library.told !== run.id && !runs.some((r) => r.startedAt > run.startedAt));
  const [toast, setToast] = useState(() => (fresh ? `เซฟรอบนี้แล้ว${sound}\n${movedText(run, runs, trip) || 'กลับมาทำรูปอีกเมื่อไรก็ได้'}` : ''));
  const [newsRoom, setNewsRoom] = useState(0); // ที่ของข่าวดีเหนือการ์ด รวมช่องว่างใต้มัน
  const newsBox = useRef<ComponentRef<typeof View>>(null);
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
  const skilled = useRef(library.dragged);
  skilled.current = library.dragged;

  const making = busy !== null && busy !== 'รอ';
  const live = { ...useLayout(), insets: useSafeAreaInsets() };
  const held = useRef(live);
  // สลับโครงแล้วการ์ดถูกสร้างใหม่ทั้งใบ หมุนจอตอนนิ้วยังแตะหรือกำลังทำไฟล์จึงรอให้เสร็จก่อน
  if (!dragging && !making) held.current = live;
  const { width, height, insets } = held.current;
  const beside = width > height && width >= COLUMN; // การ์ดอยู่ซ้าย เครื่องมืออยู่ขวา
  const tall = height - insets.top - insets.bottom - 24;
  const room = width - insets.left - insets.right - 24;
  // เผื่อที่ให้ขนาดโพสต์ซึ่งกว้างกว่าเสมอ แถบขวาจะได้ไม่ขยับตอนสลับขนาด
  const side = Math.floor(clamp(room - tall * 0.8, 375, COLUMN));
  const broken = useMemo(() => brokenBy(run, runs), [run, runs]);
  const arrived = period ? undefined : arrivedBy(run, runs, trip);
  // วัดก่อนขึ้นจอ ข่าวดีขึ้นกี่บรรทัดแล้วแต่ความกว้างจอ เดาแล้วแถวแบบเคยหลุดจอ
  useLayoutEffect(() => {
    const box = newsBox.current as unknown as HTMLElement | null;
    setNewsRoom(box ? box.offsetHeight + space.inside : 0);
  }, [width, beside]);
  const onMill = fresh && run.indoor === true;
  // จอตั้ง: หักแถวบน ปุ่มใส่รูป ปุ่มแชร์ ข่าวดี และแถวแบบที่ต้องโผล่ให้รู้ว่ามี จอเตี้ยให้โผล่น้อยลง การ์ดจะได้ไม่เล็กเกินไป
  const spare = beside ? tall : Math.max(tall - 277 - newsRoom, Math.min(height * 0.46, tall - 230 - newsRoom - (onMill ? 26 : 0)));
  const most = Math.min(spare, ((beside ? room - side : width - 40) * format.ratio[1]) / format.ratio[0]);
  // กว้างและสูงเป็นจำนวนเต็มเสมอ ไม่งั้นรูปที่ส่งออกมีเส้นขาวบาง ๆ ที่ขอบ
  const step = Math.floor(most / format.ratio[1]);
  const previewWidth = step * format.ratio[0];
  const previewHeight = step * format.ratio[1];
  // วาดการ์ดเท่าขนาดส่งออกแล้วย่อให้พอดีจอ ตัวหนังสือในไฟล์จึงคม
  // บนเว็บวาดเท่าที่เห็น เพราะ html2canvas วัดขนาดเพี้ยนเมื่อกรอบนอกถูกย่อ
  const cardWidth = WEB ? previewWidth : 1080 / PixelRatio.get();
  const cardHeight = (cardWidth * format.height) / 1080;
  const shrink = previewWidth / cardWidth;

  const design = (): Design => ({ template: template.name, format: format.name, title, place, stickers, show, when, temp, framing, mine, kept: kept.current });
  const edits = useRef(0);
  const unsaved = useRef<Design | null>(null);
  useEffect(() => {
    setMade(null);
    setNote((old) => (old?.keep ? null : old)); // ไฟล์ที่รอเก็บเป็นของก่อนแก้
    if (!edits.current++) return; // เพิ่งเปิด ยังไม่ได้แต่งอะไร
    unsaved.current = design();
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
    if (!toast) return;
    changeSaved((old) => ({ ...old, told: run.id })).catch(() => {});
    AccessibilityInfo.announceForAccessibility(toast);
    const timer = setTimeout(() => setToast(''), TOAST);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    nearbyPlaces(run.points).then(setNearby, (error) => log('เปิดรายชื่อสถานที่ไม่ได้', error));
    if (WEB) import('./cardVideo').then(({ canRecord }) => setCanFilm(canRecord()), (error) => log('เปิดตัวทำวิดีโอไม่ได้', error));
  }, [run]);

  // ดูจากรอบที่วิ่งก่อนหน้า ป้าย "ใหม่" จึงอยู่กับรอบที่ปลดล็อกเสมอ ไม่ต้องจำเพิ่ม · รอบที่ลบไปแล้วถือว่าวิ่งก่อนรอบนี้
  const gone = best - totalOf(runs);
  const before = gone + totalOf(runs.filter((r) => r.startedAt < run.startedAt));

  const every = useMemo(
    (): Item[] => [
      ...TEMPLATES.map((t) => ({ key: t.name, name: t.name, template: t })),
      ...library.mine.map((m) => ({ key: m.id, name: m.name, template: OWN, mine: m })),
    ],
    [library.mine],
  );
  const items = useMemo(() => every.filter((item) => !item.template.period || period), [every]);
  const chosen = items.find(({ key }) => key === mine) ?? items.find(({ key }) => key === template.name)!;
  const showKcal = stickers.some((s) => s.kind === 'kcal' && s.on);
  const original = withKcal(chosen.mine?.stickers ?? STICKERS, showKcal);
  const changed = chosen.mine !== undefined && !sameLayout({ stickers: original, show: chosen.mine.show }, { stickers, show });
  // แบบของฉันยังจำรูปที่เอาออกจากถาดไปแล้ว บนการ์ดมองไม่เห็นและเอาออกเองไม่ได้ จึงไม่นับ
  const has = (cutout: string) => cutouts.some(({ id }) => id === cutout);
  const real = (s: Sticker) => s.kind !== 'cutout' || unread || has(s.cutout);
  // เทียบและคืนเฉพาะชิ้นบนการ์ด ชิปวันที่กับอุณหภูมิเป็นของที่ผู้ใช้กรอก ไม่ใช่การจัดวาง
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
        setStickers(withKcal(next.stickers, showKcal));
        setShow(next.show);
        setMine(to);
        setSelected(null);
        needPets(next.stickers);
      }
      setNote(null);
      setAdding(false);
      setTemplate(item.template);
    },
    [mine, changed, show, showKcal],
  );

  /** วางชิ้นใหม่ทั้งชุด ที่จัดอยู่พักไว้ให้แตะคืนได้จนกว่าจะออกจากการ์ดใบนี้ */
  function rearrange(next: Sticker[]) {
    setAside({ ...aside, [mine]: moved ? latest.current : undefined });
    setStickers(withKcal(next, showKcal));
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
  // เรียกเมื่อบันทึกหรือแชร์สำเร็จเท่านั้น นับไม่ได้ก็ไม่ต้องกวน รูปได้ไปแล้ว
  const used = () => {
    // แชร์โดยไม่ได้แต่ง ก็ต้องเปิดมาเจอหน้าตาเดิม แบบตั้งต้นเปลี่ยนตามที่ใช้บ่อย
    if (edits.current === 1) saveDesign(run.id, design()).catch(cannotKeep);
    changeSaved(countUse(chosen.key, Date.now())).catch(() => {});
  };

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
      // ลากของเป็นแล้ว คำแนะนำหายไปและไม่กลับมาอีก ปัดเลื่อนหน้าผ่านที่ว่างของการ์ดไม่นับ
      const was = touch.current;
      if (was?.sure && (was.from || photo) && !skilled.current) changeSaved((old) => ({ ...old, dragged: true })).catch(() => {});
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
    setAdding(false);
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
    const [who, unit] = { pet: ['น้อง', 'ตัว'], cutout: ['รูป', 'รูป'], decor: ['ของตกแต่ง', 'ชิ้น'] }[extra.kind];
    if (latest.current.filter((s) => s.kind === extra.kind && real(s)).length >= MOST) return tell({ text: `การ์ดใบนี้มี${who}ครบ ${MOST} ${unit}แล้ว เอาออกสัก${unit}ก่อนนะ${sound}` });
    if (extra.kind === 'pet' && !(await ready(extra.pet, extra.face))) return;
    const id = Math.random().toString(36).slice(2);
    const n = latest.current.length; // แปะติดกันหลายอันกระจายกันเอง
    const y = Math.max(0.3, 1.4 * reveal()); // ชิ้นใหม่ลงในส่วนของการ์ดที่ยังเห็นอยู่
    // กระจายของแต่งทางข้างก่อน จะได้ไม่ทับระยะทางด้านล่าง
    const spot = extra.kind === 'decor'
      ? { x: 0.12 + 0.38 * (n % 3), y: Math.min(1, Math.max(0.38, y)) }
      : { x: 0.1 + 0.27 * (n % 4), y: Math.min(1, y + 0.15 * (n % 3)) };
    setStickers((old) => [...old.filter(real), { ...extra, id, ...spot, size: 1, turn: 0 }]);
    setSelected(id);
    if (extra.kind === 'decor') changeSaved(rememberDecor(extra)).catch(() => {});
  }

  /** คืนส่วนบนของการ์ดที่เลื่อนพ้นจอไปแล้ว (0-1) เลื่อนหน้าเฉพาะตอนแทบไม่เห็นการ์ด ไม่งั้นถาดหนีนิ้วที่กำลังจะแตะอันต่อไป */
  function reveal() {
    if (beside) return 0;
    if (!WEB) {
      scroll.current?.scrollTo({ y: 0 });
      return 0;
    }
    const page = scroll.current!.getScrollableNode() as unknown as HTMLElement;
    const shown = (card.current as unknown as HTMLElement).getBoundingClientRect();
    const hidden = (page.getBoundingClientRect().top - shown.top) / shown.height;
    if (hidden < 0.65) return Math.max(0, hidden);
    page.scrollTop -= (hidden - 0.2) * shown.height;
    return 0.2;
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

  function put(kind: Fact, on: boolean) {
    const names = period ? undefined : DETAILS[kind];
    if (names) setShow((old) => ({ ...old, ...Object.fromEntries(names.map((name) => [name, on])) }));
    // สติกเกอร์ของวันเวลาอาจถูกเอาออกไปแล้ว เปิดกลับต้องเห็นบนการ์ดเลย
    if (on || !names) showFact(kind, on);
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
    if (!telling) return setTelling(true);
    const mine = (ask.current = new AbortController());
    const timer = setTimeout(() => mine.abort(), ASK_LIMIT);
    setAsking(true);
    setNote(null);
    try {
      const answer = await askTemp(run.points[0], new Date(when || start).getTime(), mine.signal);
      if (ask.current !== mine) return;
      log('ถามอากาศแล้ว');
      putTemp(answer);
      setTelling(false);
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
    kcal: !calories,
    medal: !broken.length,
  };
  const pasted = (kind: Fact) => !empty[kind] && stickers.some((s) => s.kind === kind && 'on' in s && s.on);
  const kcal = showKcal ? calories : '';
  const selectable = (kind: Fact) => decorating || kind === 'medal' || kind === 'kcal';
  const facts = KINDS.filter((kind) => (!period && DETAILS[kind]) || (!empty[kind] && selectable(kind)));
  const visible = (kind: Fact) => (selectable(kind) ? pasted(kind) : !empty[kind]);
  const records = pasted('medal') ? broken : NO_RECORDS;
  seen.current = decorating ? stickers.filter((s) => ('on' in s ? pasted(s.kind) : s.kind !== 'cutout' || has(s.cutout))) : [];
  const picked = seen.current.find((s) => s.id === selected);

  const closeTray = () => {
    setPasting(false);
    setSelected(null); // แปะเสร็จแล้ว ปุ่มใส่รูปกลับมาแทนแถบเครื่องมือ
  };
  useEffect(() => setWriting(null), [picked?.id]);
  const factChips = (
    <View style={styles.chips}>
      {facts.map((kind) => (
        // ยังไม่มีอุณหภูมิ เปิดไปก็ไม่เห็นอะไร พาไปช่องที่ต้องพิมพ์เลย
        <Chip key={kind} label={FACT_LABELS[kind]} selected={visible(kind)} onPress={() => (kind === 'temp' && !/\d/.test(temp) ? tempField.current?.focus() : put(kind, !visible(kind)))} />
      ))}
    </View>
  );
  // ถาดใช้ค่าใน ref ตอนแตะ จึงไม่ต้องวาดรูปใหม่ทุกเฟรมที่ลาก
  const onStick = useCallback(stick, [cutouts, beside, unread]);
  const narrow = (beside ? side : width) < 430; // แถบเครื่องมือห้าปุ่มกับลิงก์สองอันอยู่แถวเดียวกันได้ไม่ชนกัน
  const twoRows = narrow && picked?.kind === 'decor' && isBubble(picked.decor) && writing !== picked.id;
  const tray = (
    <StickerTray
      height={beside ? Math.max(96, available) : Math.floor(height * 0.4) - (twoRows ? 44 : 0)}
      recent={library.recentDecor}
      facts={factChips}
      cutouts={cutouts}
      onStick={onStick}
      onAdd={pickCutout}
      onPaste={CAN_PASTE ? pasteCutout : undefined}
      onRemove={dropCutout}
      onClose={closeTray}
    />
  );
  const uri = photo?.uri;
  const picker = useMemo(
    () => (
      <TemplatePicker
        items={items}
        chosen={chosen}
        library={library}
        onChoose={choose}
        onSend={() => onFeedback(ratingText(every, library))}
        tell={tell}
        total={best}
        before={before}
        run={run}
        records={records}
        when={when || start}
        show={(mine && kept.current['']?.show) || show} // แบบของแอปกลับไปใช้ค่านี้เมื่อถอดแบบของฉัน
        temp={temp}
        kcal={kcal}
        uri={uri}
        cutouts={cutouts}
      />
    ),
    [items, library, choose, chosen.key, best, before, when, temp, kcal, uri, cutouts, records],
  );
  // ทริปสั้นถึงอยุธยาแล้วยังไปต่อถึงเชียงใหม่ได้ จึงยังไม่สุดทริป
  const news = [
    broken.length > 0 && `ทำลายสถิติแล้ว${sound} ${broken.map((kind) => `${RECORD_NAMES[kind]} ${Object.values(recordValue(kind, run)).join(' ')}`).join('\n')}`,
    arrived && `วิ่งสะสมครบ ${arrived.km} กม. ขบวนรถด่วนถึง${arrived.name}แล้ว${sound} 🎉${arrived.name !== trip.to ? '' : isFirstTrip(trip) && !isUnchosen(trip) ? ' ไปต่อถึงเชียงใหม่กัน' : ' สุดทริปแล้ว ไปเลือกทริปใหม่กัน'}`,
  ].filter((line) => line !== false && line !== undefined);
  const cheer = news.length > 0 && (
    <View ref={newsBox} style={[styles.cheer, styles.column]}>
      {width >= 360 && <MoodFace face="happy" style={styles.cheerFace} />}
      <View style={styles.fill}>
        {news.map((line) => (
          <Text key={line} style={thai.label}>{line}</Text>
        ))}
      </View>
    </View>
  );
  const hint =
    (!library.dragged && (decorating ? 'ลากได้ กางสองนิ้วย่อ ขยาย หมุน' : photo && 'ลากเพื่อขยับรูป กางสองนิ้วเพื่อซูม')) ||
    (onMill && `วิ่งบนลู่ ไม่ได้เปิด GPS เลยไม่มีเส้นทางนะ${sound}`);

  function toolbar(sticker: Sticker) {
    const { id } = sticker;
    const bubble = sticker.kind === 'decor' && isBubble(sticker.decor);
    if (bubble && writing === id) {
      return (
        <BubbleField
          key={id}
          words={sticker.words ?? ''}
          onChange={(words) => change(id, (s) => {
            if (s.kind !== 'decor') return s;
            const { words: previous, ...rest } = s;
            return words ? { ...rest, words } : rest;
          })}
          done={() => setWriting(null)}
        />
      );
    }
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
        <Tool label="เล็กลง" icon="minus" onPress={() => own((s) => ({ size: resized(s.size, 1 / 1.2) }))} />
        <Tool label="ใหญ่ขึ้น" icon="plus" onPress={() => own((s) => ({ size: resized(s.size, 1.2) }))} />
        <Tool label="หมุน" icon="turn" onPress={() => own((s) => ({ turn: nextTurn(s.turn) }))} />
        {sticker.kind === 'route' && <Tool label="ลาย" icon="line" onPress={() => change(id, nextLine)} />}
        {sticker.kind === 'pet' && <Tool label="สีหน้า" icon="face" onPress={nextFace} />}
        <Tool label="บนสุด" icon="top" onPress={() => setStickers((old) => [...old.filter((s) => s.id !== id), ...old.filter((s) => s.id === id)])} />
        <Tool label="เอาออก" icon="trash" onPress={() => ('on' in sticker ? showFact(sticker.kind, false) : setStickers((old) => old.filter((s) => s.id !== id)))} />
        {bubble && (
          <View style={[styles.bubbleTools, narrow && { width: '100%' }]}>
            <Button rank="link" label="เปลี่ยนกรอบ" onPress={() => change(id, (s) => s.kind === 'decor' && isBubble(s.decor) ? { ...s, decor: nextBubble(s.decor) } : s)} />
            <Button rank="link" label="แก้คำ" onPress={() => setWriting(id)} />
          </View>
        )}
      </View>
    );
  }
  // ที่เดียวกันเสมอไม่ว่าจะเลือกชิ้นอยู่หรือเปล่า ของข้างล่างจึงไม่ขยับหนีนิ้ว
  const slot = (
    <View style={[styles.slot, styles.column]}>
      {picked ? (
        toolbar(picked)
      ) : adding ? (
        <View style={styles.pair}>
          <Button rank="secondary" label="เลือกรูป" onPress={pickPhoto} disabled={busy !== null} style={styles.half} />
          <Button rank="secondary" label="ถ่ายรูป" onPress={takePhoto} disabled={busy !== null} style={styles.half} />
        </View>
      ) : (
        <Button rank="secondary" label={photo ? 'เปลี่ยนรูป' : 'ใส่รูป'} onPress={() => setAdding(true)} disabled={busy !== null} />
      )}
      {hint && !pasting && <Text style={thai.fine}>{hint}</Text>}
    </View>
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
      // แตะข้างการ์ดคือเลิกเลือก ปุ่มใส่รูปจะได้กลับมา นิ้วที่สองลงนอกการ์ดตอนกางชิ้นริมขอบไม่นับ
      onStartShouldSetResponder={() => {
        if (!touch.current) setSelected(null);
        return false;
      }}
    >
      {!beside && cheer}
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
              kcal={kcal}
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
        {recording && <canvas ref={stage} width={1080} height={format.height} style={{ position: 'absolute', width: '100%', height: '100%' }} />}
      </View>
      {toast !== '' && (
        <View style={styles.toast}>
          <Text role="status" style={[thai.label, styles.toastText]}>{toast}</Text>
        </View>
      )}
    </View>
  );

  const more = () => (
    <View style={styles.more}>
      {/* อยู่บนสุด แบบที่แปะได้คนมาหาปุ่มนี้ก่อน */}
      {decorating && !pasting && <Button rank="secondary" label="แปะน้อง" onPress={() => setPasting(true)} disabled={busy !== null} />}

      <Field label="ชื่อบนการ์ด" value={title} onChange={setTitle} placeholder={period ? 'เช่น วิ่งครบตามที่ตั้งใจไว้' : 'เช่น วิ่งเช้าวันอาทิตย์'} />

      <View style={styles.group}>
        <Field label="สถานที่" value={place} onChange={setPlace} placeholder="เช่น สวนลุมพินี" />
        {nearby.length > 0 && (
          <View>
            <Text style={thai.fine}>ใกล้ที่วิ่ง</Text>
            <View style={styles.chips}>
              {nearby.map(({ name }) => (
                <Chip key={name} label={name} selected={name === place.trim()} onPress={() => setPlace(name === place.trim() ? '' : name)} />
              ))}
            </View>
          </View>
        )}
      </View>

      {facts.length > 0 && (
        <View style={styles.group}>
          <Text style={thai.label}>แสดงบนการ์ด</Text>
          {factChips}
        </View>
      )}

      {!period && (
        <View style={styles.group}>
          <Text style={thai.label}>วันและเวลาบนการ์ด</Text>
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
            <Text style={thai.body}>{inline(...Object.values(cardDetails(start, { ...SHOW, clock: true }, '')))}</Text>
          )}
          {when !== start && <Button rank="link" label="กลับเป็นเวลาจริง" onPress={() => setWhen(start)} style={styles.start} />}
        </View>
      )}

      {!period && (
        <View style={styles.group}>
          <Text style={thai.label}>อุณหภูมิ °C</Text>
          <View style={styles.pair}>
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
              style={[input, { width: 92 }]}
            />
            {run.points.length > 0 && <Button rank="link" label={telling ? 'ถามเลย' : 'ถามอากาศให้'} onPress={askWeather} disabled={locked} />}
          </View>
          {telling && <Text style={thai.fine}>ส่งแค่ตำแหน่งคร่าว ๆ (ราว 10 กม.) กับวันที่บนการ์ดไปถาม Open-Meteo{sound}</Text>}
        </View>
      )}

      {decorating && (
        <Arrange
          key={`จัด ${chosen.key}`} // พี่น้องกับ Rate ข้างล่าง key ต้องไม่ซ้ำกัน
          item={chosen}
          items={items}
          changed={changed}
          moved={moved}
          undoable={aside[mine] !== undefined}
          change={changeSaved}
          tell={tell}
          onAdd={addTemplate}
          onUpdate={updateTemplate}
          onRemove={removeTemplate}
          onReset={() => rearrange(original)}
          onUndo={() => rearrange(aside[mine]!)}
        />
      )}

      <Rate key={chosen.key} item={chosen} rating={library.ratings[chosen.key]} change={changeSaved} tell={tell} />

      {clearing ? (
        <View style={styles.group}>
          <Text style={thai.body}>รูปและที่แต่งไว้จะหายหมด (รอบวิ่งไม่หาย) ล้างเลยไหม{sound}</Text>
          {/* ปุ่มล้างจริงอยู่คนละฝั่งกับปุ่มแรก แตะเบิ้ลจึงไม่ล้าง */}
          <View style={styles.pair}>
            <Button rank="secondary" label="เก็บไว้" onPress={() => setClearing(false)} style={styles.half} />
            <Button rank="secondary" label="ล้างเลย" onPress={restart} disabled={locked} style={styles.half} />
          </View>
        </View>
      ) : (
        <Button rank="link" label="เริ่มแต่งใหม่" onPress={() => setClearing(true)} disabled={locked} style={styles.start} />
      )}

      {run.points.length > 0 && (
        <View>
          {nearby.length > 0 && <Credit label="ข้อมูลสถานที่ © OpenStreetMap contributors" url="https://www.openstreetmap.org/copyright" />}
          <Credit label="ข้อมูลอากาศจาก Open-Meteo.com (CC BY 4.0)" url="https://open-meteo.com/" />
        </View>
      )}
    </View>
  );

  const tools = (
    <SafeAreaView edges={beside ? ['top', 'right', 'bottom'] : undefined} style={beside ? { width: side + insets.right } : styles.fill}>
      <View style={[styles.header, styles.column]}>
        <Header onBack={onBack}>
          <View style={[styles.formats, recording && { pointerEvents: 'none' }]}>
            {FORMATS.map((f) => (
              <Chip key={f.name} label={f.name} name={`ขนาด${f.name}`} selected={f === format} onPress={() => setFormat(f)} />
            ))}
          </View>
        </Header>
      </View>
      {beside && slot}

      <ScrollView
        ref={scroll}
        onLayout={(e) => setAvailable(e.nativeEvent.layout.height)}
        style={styles.fill}
        contentContainerStyle={[styles.content, styles.column, recording && { pointerEvents: 'none' }]}
        scrollEnabled={!dragging}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        // บนเว็บคีย์บอร์ดทำให้หน้าเลื่อนเอง ถ้าตั้ง on-drag คีย์บอร์ดจะปิดทันทีที่เปิด
        keyboardDismissMode={WEB ? 'none' : 'on-drag'}
      >
        {beside ? cheer : preview}
        {!beside && slot}
        {decorating && pasting && tray}
        {picker}

        <View style={styles.rest}>
          {WEB && SEE_THROUGH.includes(template.name) && (
            <Button rank="link" label={made?.kind === 'สติกเกอร์' ? 'แชร์สติกเกอร์' : 'คัดลอกเป็นสติกเกอร์'} onPress={copySticker} disabled={locked} style={styles.start} />
          )}
          <Row label="แต่งเพิ่ม" open={library.more} onPress={() => changeSaved((old) => ({ ...old, more: !library.more })).catch(() => {})} />
          {library.more && more()}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {asking && <Loading label={`${pet.name}กำลังถามอากาศ`} />}
        {making && <Loading label={recording ? `${pet.name}กำลังทำวิดีโอ เปิดหน้านี้ค้างไว้นะ` : `${pet.name}กำลังทำ${busy}`} />}
        {note && (
          <View role="alert" style={[styles.note, styles.column, note.keep && styles.noteRow]}>
            <Text style={thai.label}>{note.text}</Text>
            {note.settings && <Button rank="link" label="เปิดตั้งค่า" onPress={() => Linking.openSettings()} style={styles.start} />}
            {note.keep && <Button rank="link" label="เก็บลงเครื่อง" onPress={note.keep} />}
          </View>
        )}
        <View style={[styles.actions, styles.column]}>
          {WEB ? (
            <>
              {canFilm && <Button rank="link" label={made?.kind === 'วิดีโอ' ? 'แชร์วิดีโอ' : 'ทำวิดีโอ'} onPress={() => saveWeb('วิดีโอ', film)} disabled={locked} />}
              <Button label="แชร์รูป" onPress={() => saveWeb('รูป', captureWeb)} disabled={locked} style={styles.fill} />
            </>
          ) : (
            <>
              <Button rank="link" label="บันทึกรูป" onPress={save} disabled={locked} />
              <Button label="แชร์รูป" onPress={share} disabled={locked} style={styles.fill} />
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
  start: { alignSelf: 'flex-start' },
  header: { paddingHorizontal: space.edge, paddingVertical: 4 },
  formats: { flexDirection: 'row', gap: space.inside },
  content: { gap: space.inside, paddingBottom: 24 },
  stage: { alignItems: 'center', gap: space.inside, paddingVertical: space.inside, backgroundColor: color.padSoft },
  preview: { borderRadius: radius.box, overflow: 'hidden' },
  frame: { borderColor: color.soot, borderRadius: 4, outlineColor: color.fur, outlineStyle: 'solid', pointerEvents: 'none' }, // สองสีคู่กัน เห็นบนรูปทั้งมืดและสว่าง
  slot: { gap: 4, paddingHorizontal: space.edge },
  pair: { flexDirection: 'row', gap: space.control },
  half: { flex: 1, paddingHorizontal: 4 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginHorizontal: -12 }, // หกปุ่มบนจอกว้าง 320 ยังกว้างปุ่มละ 44
  bubbleTools: { flexDirection: 'row', justifyContent: 'center', gap: space.inside },
  tool: { flex: 1, minWidth: 44, maxWidth: 72, height: 48, alignItems: 'center', justifyContent: 'center' },
  cheer: { flexDirection: 'row', alignItems: 'center', gap: space.inside, paddingHorizontal: space.edge },
  cheerFace: { width: 56, height: 56 },
  rest: { paddingHorizontal: space.edge },
  more: { gap: space.between, paddingTop: space.control },
  group: { gap: space.inside },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.inside },
  credit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  creditText: { borderBottomWidth: 1, borderBottomColor: color.ash },
  footer: { gap: space.inside, paddingVertical: space.inside, borderTopWidth: 1, borderColor: color.line, backgroundColor: color.fur },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: space.edge },
  note: { paddingHorizontal: space.edge },
  noteRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12 }, // จอนอนเตี้ย ปุ่มขึ้นบรรทัดใหม่แล้วบังเครื่องมือหมด
  toast: { position: 'absolute', left: space.edge, right: space.edge, bottom: space.control, alignItems: 'center', pointerEvents: 'none' }, // ลอยทับขอบล่างของการ์ด ไม่บังข่าวดีกับแถวแบบ
  toastText: { overflow: 'hidden', paddingHorizontal: space.control, paddingVertical: space.inside, borderRadius: radius.box, backgroundColor: color.soot, color: color.fur, textAlign: 'center' },
});

// ปิดหน้าตาเดิมของ Safari ไม่งั้นช่องกว้างตามใจตัวเองจนล้นขอบจอ
const DATE_INPUT = {
  ...input,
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
