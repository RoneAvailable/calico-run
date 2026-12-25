import { Anuphan_400Regular } from '@expo-google-fonts/anuphan/400Regular';
import { Anuphan_500Medium } from '@expo-google-fonts/anuphan/500Medium';
import { Anuphan_700Bold } from '@expo-google-fonts/anuphan/700Bold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { loadAsync } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import app from './app.json';
import { CardScreen } from './src/CardScreen';
import { loadLibrary, removeCard, tidyCards } from './src/cardStore';
import { describe, device } from './src/device';
import { askReplies, REPLIES, withReplies } from './src/feedback';
import { FeedbackScreen, NO_POST } from './src/FeedbackScreen';
import { GuideScreen } from './src/GuideScreen';
import { HomeScreen } from './src/HomeScreen';
import { FIRST_TRIP, totalOf, type Trip } from './src/journey';
import { JourneyScreen } from './src/JourneyScreen';
import { log } from './src/log';
import './src/install'; // Chrome ชวนติดตั้งครั้งเดียว อาจมาก่อนหน้าแรกขึ้น
import { keepApp, keepFile } from './src/offlineFiles';
import { pet, READY } from './src/pets';
import { PetScreen } from './src/PetScreen';
import { petSticker } from './src/petStickers';
import { ReportScreen, type Shown } from './src/ReportScreen';
import { RunScreen } from './src/RunScreen';
import { FACES } from './src/stickers';
import {
  changeFeedback,
  clearDraft,
  deleteRun,
  finishRun,
  freeRoom,
  holdRoom,
  loadBest,
  loadDraft,
  loadFeedback,
  loadFeedbackDraft,
  loadRuns,
  loadTrip,
  raiseBest,
  saveFeedbackDraft,
  saveRun,
  saveTrip,
  type Draft,
  type Feedback,
} from './src/store';
import { TabBar, type Tab } from './src/TabBar';
import { UNLOCKS } from './src/templates';
import { color } from './src/theme';
import { topSpeed, type Run } from './src/track';

type Screen =
  | { name: Tab }
  | { name: 'pets' }
  | { name: 'report'; from?: Shown }
  | { name: 'guide'; from: Tab }
  | { name: 'run'; draft: Draft | null }
  | { name: 'card'; run: Run; back: Screen };

// Alert ของ react-native-web ไม่ทำอะไรเลย
const tell = (message: string) =>
  Platform.OS === 'web' ? window.alert(message) : Alert.alert(message);

function logOpen() {
  if (Platform.OS !== 'web') {
    log('เปิดแอป', `${app.expo.version} · iOS ${Platform.Version}`);
    return;
  }
  // รอบวิ่งมีอยู่ในเครื่องนี้ที่เดียว ขอไม่ให้เบราว์เซอร์ลบทิ้งเองตอนพื้นที่ใกล้เต็ม
  navigator.storage?.persist?.().catch(() => {});
  log('เปิดแอป', `${app.expo.version} · ${describe(device)}`);
  window.addEventListener('error', (e) => log('แอปขัดข้อง', e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => log('งานเบื้องหลังล้มเหลว', e.reason));
}
logOpen();

/** หน้าเปิดอยู่ใน public/index.html ทับแอปไว้จนพร้อม และให้เห็นอย่างน้อยราวครึ่งวินาทีกว่า ๆ */
function hideSplash() {
  const splash = document.getElementById('splash');
  if (!splash) return;
  setTimeout(() => {
    splash.classList.add('out');
    setTimeout(() => splash.remove(), 250);
  }, Math.max(0, 800 - performance.now()));
}

// ชิ้นที่ใช้ทำการ์ดโหลดไว้ตั้งแต่ตอนเปิดแอป วิ่งจบแล้วสัญญาณอาจอ่อน หรือเว็บอาจเพิ่งอัปเดตจนไฟล์เดิมหาย
function loadAhead() {
  const face = pet.face!;
  keepFile(face.uri).then((uri) => {
    face.uri = uri; // ทุกหน้าอ่านจากตัวเดียวกันนี้
  });
  // หน้าปกติอยู่บนการ์ดใบใหม่ทุกใบ หน้าอื่นโผล่ตอนวิ่ง ซึ่งอาจไม่มีเน็ตแล้ว
  for (const face of FACES) petSticker(pet.id, face).catch(() => {});
  loadLibrary(READY.map((p) => p.id))
    .then(({ mine }) => Promise.all(mine.flatMap(({ stickers }) => stickers.map((s) => s.kind === 'pet' && petSticker(s.pet, s.face)))))
    .catch(() => {}); // หน้าการ์ดบอกเองเมื่อน้องมาไม่ครบ
  Promise.all([import('html2canvas-pro'), import('./src/cardVideo'), import('./src/places.json')])
    .catch((error) => log('โหลดของทำการ์ดล่วงหน้าไม่ได้', error))
    .then(keepApp);
}

const FONTS = {
  Anuphan_400Regular,
  Anuphan_500Medium,
  Anuphan_700Bold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold_Italic,
};

async function loadFonts() {
  if (Platform.OS !== 'web') return loadAsync(FONTS);
  const files = Object.entries(FONTS) as unknown as [string, string][]; // บนเว็บเป็นที่อยู่ไฟล์ ไม่ใช่เลข
  return loadAsync(Object.fromEntries(await Promise.all(files.map(async ([name, uri]) => [name, await keepFile(uri)]))));
}

export default function App() {
  const [fontsReady, setFontsReady] = useState(false);
  const [runs, setRuns] = useState<Run[]>([]);
  // เมตรที่เคยวิ่งมาทั้งหมด ใช้ปลดล็อกแบบการ์ดเท่านั้น ลบรอบแล้วไม่ลด แบบที่ได้แล้วจึงไม่กลับไปล็อก
  const [best, setBest] = useState(0);
  if (totalOf(runs) > best) setBest(totalOf(runs));
  const [trip, setTrip] = useState(FIRST_TRIP);
  const [screen, setScreen] = useState<Screen | null>(null);
  const [taps, setTaps] = useState(0); // แตะแท็บเดิมซ้ำ หน้าย่อยในแท็บต้องปิดกลับมาหน้าแรกของแท็บ
  // ข้อความที่ยังไม่ส่งเก็บไว้ตรงนี้ สลับแท็บแล้วจะได้ไม่หาย
  const [feedback, setFeedback] = useState('');
  const [post, setPost] = useState(NO_POST);
  const ready = screen !== null && fontsReady;

  useEffect(() => {
    // เน็ตช้ามากก็เปิดแอปด้วยฟอนต์ของเครื่องไปก่อน โหลดเสร็จแล้วเปลี่ยนให้เอง
    const giveUp = setTimeout(() => setFontsReady(true), 12_000);
    loadFonts()
      .catch((error) => log('โหลดฟอนต์ไม่ได้', error))
      .finally(() => {
        clearTimeout(giveUp);
        setFontsReady(true);
      });
  }, []);

  useEffect(() => {
    Promise.all([loadRuns(), loadDraft(), loadBest().catch(() => 0)]).then(
      ([saved, draft, best]) => {
        if (draft) log('กู้รอบที่ค้างไว้');
        setRuns(saved);
        setBest(best);
        setScreen(draft ? { name: 'run', draft } : { name: 'home' });
      },
      (error) => {
        log('เปิดรายการวิ่งเก่าไม่ได้', error);
        tell('เปิดรายการวิ่งเก่าไม่ได้ ลองปิดแอปแล้วเปิดใหม่อีกครั้งนะ');
        setScreen({ name: 'home' });
      },
    );
  }, []);

  useEffect(() => {
    // ผูกกับ runs ด้วย ที่เต็มจนเขียนไม่ได้ ลบรอบแล้วมีที่ว่างก็ได้เขียนใหม่
    if (best) raiseBest(best).catch(() => {});
  }, [best, runs]);

  useEffect(() => {
    // Safari อาจโหลดหน้าใหม่เองหลังสลับแอป ข้อความที่พิมพ์ค้างจึงเก็บลงเครื่องด้วย
    loadFeedbackDraft().then(setFeedback, () => {});
    loadFeedback()
      .then((sent) => {
        setPost((old) => ({ ...old, sent }));
        // มีใบที่รอคำตอบอยู่ ดูให้ตั้งแต่เปิดแอป จุดที่แท็บจะได้ขึ้นเอง ไม่มีเน็ตก็ไว้ถามใหม่ตอนเข้าแท็บ
        if (REPLIES && sent.some((f) => f.code && !f.reply)) return checkReplies();
      })
      .catch(() => {});
    loadTrip().then(setTrip, (error) => log('เปิดเส้นทางรถไฟที่เลือกไว้ไม่ได้', error));
  }, []);

  useEffect(() => {
    tidyCards().then(
      (count) => count && log('ล้างการ์ดที่ไม่ได้แต่งต่อ', `${count} ใบ`),
      (error) => log('ล้างการ์ดเก่าได้ไม่ครบ', error),
    );
  }, []);

  useEffect(() => {
    if (!ready || Platform.OS !== 'web') return;
    hideSplash();
    loadAhead();
  }, [ready]);

  function writeFeedback(text: string) {
    setFeedback(text);
    saveFeedbackDraft(text).catch(() => {});
  }

  /** เอาออกเฉพาะที่ส่งไป ระหว่างส่งอาจไปหน้าอื่นแล้วฝากข้อความต่อท้ายไว้ */
  function sentFeedback(message: string) {
    setFeedback((text) => {
      const left = text.replace(message, '').trim();
      saveFeedbackDraft(left).catch(() => {});
      return left;
    });
  }

  /** จอเปลี่ยนตามเสมอ ถึงที่เก็บเต็มจนเขียนลงเครื่องไม่ได้ */
  function changeLetters(change: (old: Feedback[]) => Feedback[]) {
    setPost((old) => ({ ...old, sent: change(old.sent) }));
    return changeFeedback(change);
  }

  async function checkReplies() {
    const replies = await askReplies();
    await changeLetters((old) => withReplies(old, replies)).catch((error) => log('เก็บคำตอบไม่ได้', error));
  }

  /** ฝากข้อความจากหน้าการ์ด ต่อท้ายที่พิมพ์ค้างไว้ คนส่งได้อ่านก่อนส่ง */
  function draftFeedback(text: string) {
    if (!feedback.includes(text)) writeFeedback([feedback.trim(), text].filter(Boolean).join('\n\n'));
    setScreen({ name: 'feedback' });
  }

  async function finish(run: Run) {
    try {
      run = await finishRun(run);
    } catch (error) {
      log('บันทึกรอบไม่สำเร็จ', error);
      tell('บันทึกไม่สำเร็จ รอบนี้ยังไม่หายไปไหน ลองกดจบการวิ่งอีกครั้งนะ');
      return;
    }
    const seconds = (ms: number) => Math.round(ms / 1000);
    // เร็วสุดระหว่างสองจุดบอกได้ว่า GPS กระโดดไหม โดยไม่ต้องรู้ว่าวิ่งที่ไหน
    log('จบการวิ่ง', `${run.indoor ? 'ลู่วิ่ง' : `${Math.round(run.distance)} ม. · ${run.points.length} จุด เร็วสุด ${topSpeed(run.points).toFixed(1)} ม./วิ`} · วิ่ง ${seconds(run.activeMs)} วิ · สัญญาณหาย ${seconds(run.lostMs)} วิ`);
    // ถ้าลบร่างไม่ได้ เปิดแอปครั้งหน้าจะเจอรอบเดิม กดจบซ้ำก็ทับ id เดิม ไม่เกิดรายการซ้ำ
    await clearDraft().catch(() => {});
    const again = runs.find((r) => r.id === run.id); // จบซ้ำรอบเดิม นับเฉพาะที่วิ่งเพิ่ม
    setBest(best + Math.max(0, run.distance - (again?.distance ?? 0)));
    setRuns((all) => [run, ...all.filter((r) => r.id !== run.id)]);
    // เก็บลงเครื่องแล้ว ค้างหน้าวิ่งไว้ให้เห็นน้องดีใจแวบหนึ่ง ลู่วิ่งได้เห็นไปแล้วตอนถามระยะ
    if (!run.indoor) await new Promise((done) => setTimeout(done, 1000));
    setScreen({ name: 'card', run, back: { name: 'home' } });
  }

  async function exitRun() {
    await clearDraft().catch(() => {});
    setScreen({ name: 'home' });
  }

  /** รอบไหนลบไม่ได้ก็ยังอยู่ในรายการ รอบอื่นลบต่อจนครบ */
  async function remove(picked: Run[]) {
    const gone = new Set<string>();
    let trouble: unknown; // จดครั้งเดียว พังทุกรอบแล้วบันทึกอื่นจะได้ไม่ถูกดันหาย
    for (const { id } of picked) await deleteRun(id).then(() => gone.add(id), (error) => (trouble = error));
    setRuns((all) => all.filter((r) => !gone.has(r.id)));
    if (trouble) {
      log('ลบรอบไม่สำเร็จ', trouble);
      tell(`ลบได้ ${gone.size} จาก ${picked.length} รอบ ที่เหลือยังอยู่ครบ ลองลบอีกครั้งนะ`);
    }
    trouble = undefined;
    // ทีละใบ คนที่เปิดการ์ดระหว่างนี้จะได้ไม่ต้องรอคิวทั้งชุด
    for (const id of gone) await removeCard(id).catch((error) => (trouble = error));
    if (trouble) log('ล้างที่แต่งไว้ไม่ได้', trouble);
  }

  /** เก็บรอบจากไฟล์สำรอง คืนจำนวนรอบที่ลงเครื่องได้จริง เครื่องเต็มกลางทางก็ยังได้รอบก่อนหน้า */
  async function restore(fresh: Run[]) {
    const saved: Run[] = [];
    try {
      await holdRoom();
      for (const run of fresh) {
        await saveRun(run);
        saved.push(run);
      }
    } catch (error) {
      log('กู้รอบได้ไม่ครบ', error);
    }
    await freeRoom().catch(() => {});
    setRuns((all) => [...saved, ...all].sort((a, b) => b.startedAt - a.startedAt));
    return saved.length;
  }

  async function travel(next: Trip) {
    try {
      await saveTrip(next);
    } catch (error) {
      log('เปลี่ยนเส้นทางรถไฟไม่สำเร็จ', error);
      tell('เปลี่ยนทริปไม่สำเร็จ ยังอยู่ทริปเดิมนะ ลองอีกครั้ง');
      return;
    }
    log('เริ่มเส้นทางรถไฟใหม่');
    setTrip(next);
  }

  if (!ready) return <View style={{ flex: 1, backgroundColor: color.fur }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {screen.name === 'home' && (
        <HomeScreen
          runs={runs}
          onStart={() => setScreen({ name: 'run', draft: null })}
          onPets={() => setScreen({ name: 'pets' })}
          onReport={() => setScreen({ name: 'report' })}
          onGuide={() => setScreen({ name: 'guide', from: 'home' })}
          onOpen={(run) => setScreen({ name: 'card', run, back: screen })}
          onDelete={remove}
        />
      )}
      {screen.name === 'journey' && <JourneyScreen runs={runs} best={best} trip={trip} onTrip={travel} unlocks={UNLOCKS} taps={taps} />}
      {screen.name === 'feedback' && (
        <FeedbackScreen
          text={feedback}
          onText={writeFeedback}
          post={post}
          onPost={setPost}
          onSent={sentFeedback}
          onLetters={changeLetters}
          onAsk={checkReplies}
          runs={runs}
          best={best}
          trip={trip}
          onRestore={restore}
          onBest={(meters) => setBest((old) => Math.max(old, meters))}
          onTrip={travel}
          onGuide={() => setScreen({ name: 'guide', from: 'feedback' })}
          taps={taps}
        />
      )}
      {screen.name === 'pets' && <PetScreen onBack={() => setScreen({ name: 'home' })} />}
      {screen.name === 'report' && (
        <ReportScreen
          runs={runs}
          from={screen.from}
          onBack={() => setScreen({ name: 'home' })}
          onOpen={(run, from) => setScreen({ name: 'card', run, back: { name: 'report', from } })}
        />
      )}
      {screen.name === 'guide' && <GuideScreen from={screen.from} onBack={() => setScreen({ name: screen.from })} />}
      {(screen.name === 'home' || screen.name === 'journey' || screen.name === 'feedback') && (
        <TabBar
          tab={screen.name}
          news={post.sent.some((f) => f.unread) ? 'feedback' : undefined}
          onChange={(name) => {
            setScreen({ name });
            setTaps(taps + 1);
          }}
        />
      )}
      {screen.name === 'run' && (
        <RunScreen draft={screen.draft} onFinish={finish} onExit={exitRun} />
      )}
      {screen.name === 'card' && (
        <CardScreen run={screen.run} runs={runs} best={best} trip={trip} from={screen.back.name} onBack={() => setScreen(screen.back)} onFeedback={draftFeedback} />
      )}
    </SafeAreaProvider>
  );
}
