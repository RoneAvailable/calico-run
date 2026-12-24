import { Anuphan_400Regular } from '@expo-google-fonts/anuphan/400Regular';
import { Anuphan_500Medium } from '@expo-google-fonts/anuphan/500Medium';
import { Anuphan_700Bold } from '@expo-google-fonts/anuphan/700Bold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import app from './app.json';
import { CardScreen } from './src/CardScreen';
import { FeedbackScreen } from './src/FeedbackScreen';
import { HomeScreen } from './src/HomeScreen';
import { JourneyScreen } from './src/JourneyScreen';
import { Loading } from './src/Loading';
import { log } from './src/log';
import { RunScreen } from './src/RunScreen';
import { clearDraft, deleteRun, loadDraft, loadRuns, saveRun, type Draft } from './src/store';
import { TabBar, type Tab } from './src/TabBar';
import { UNLOCKS } from './src/templates';
import { color } from './src/theme';
import type { Run } from './src/track';

type Screen =
  | { name: Tab }
  | { name: 'run'; draft: Draft | null }
  | { name: 'card'; run: Run };

// Alert ของ react-native-web ไม่ทำอะไรเลย
const tell = (message: string) =>
  Platform.OS === 'web' ? window.alert(message) : Alert.alert(message);

function logOpen() {
  if (Platform.OS !== 'web') {
    log('เปิดแอป', `${app.expo.version} · iOS ${Platform.Version}`);
    return;
  }
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  const ios = /OS (\d+(?:_\d+)*) like Mac/.exec(navigator.userAgent)?.[1].replace(/_/g, '.');
  log('เปิดแอป', `${app.expo.version} · ${standalone ? 'จากหน้าจอโฮม' : 'ในเบราว์เซอร์'} · ${ios ? `iOS ${ios}` : 'ไม่ใช่ iOS'}`);
  window.addEventListener('error', (e) => log('แอปขัดข้อง', e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => log('งานเบื้องหลังล้มเหลว', e.reason));
}
logOpen();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Anuphan_400Regular,
    Anuphan_500Medium,
    Anuphan_700Bold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold_Italic,
  });
  const [runs, setRuns] = useState<Run[]>([]);
  const [screen, setScreen] = useState<Screen | null>(null);
  // ข้อความที่ยังไม่ส่งเก็บไว้ตรงนี้ สลับแท็บแล้วจะได้ไม่หาย
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    Promise.all([loadRuns(), loadDraft()]).then(
      ([saved, draft]) => {
        if (draft) log('กู้รอบที่ค้างไว้');
        setRuns(saved);
        setScreen(draft ? { name: 'run', draft } : { name: 'home' });
      },
      (error) => {
        log('เปิดรายการวิ่งเก่าไม่ได้', error);
        tell('😿 เปิดรายการวิ่งเก่าไม่ได้ ลองปิดแอปแล้วเปิดใหม่อีกครั้งนะ');
        setScreen({ name: 'home' });
      },
    );
  }, []);

  async function finish(run: Run) {
    try {
      await saveRun(run);
    } catch (error) {
      log('บันทึกรอบไม่สำเร็จ', error);
      tell('😿 บันทึกไม่สำเร็จ รอบนี้ยังไม่หายไปไหน ลองกดจบการวิ่งอีกครั้งนะ');
      return;
    }
    const seconds = (ms: number) => Math.round(ms / 1000);
    log('จบการวิ่ง', `${Math.round(run.distance)} ม. · วิ่ง ${seconds(run.activeMs)} วิ · สัญญาณหาย ${seconds(run.lostMs)} วิ`);
    // ถ้าลบร่างไม่ได้ เปิดแอปครั้งหน้าจะเจอรอบเดิม กดจบซ้ำก็ทับ id เดิม ไม่เกิดรายการซ้ำ
    await clearDraft().catch(() => {});
    setRuns((all) => [run, ...all.filter((r) => r.id !== run.id)]);
    setScreen({ name: 'card', run });
  }

  async function exitRun() {
    await clearDraft().catch(() => {});
    setScreen({ name: 'home' });
  }

  async function remove(run: Run) {
    try {
      await deleteRun(run.id);
      setRuns((all) => all.filter((r) => r.id !== run.id));
    } catch (error) {
      log('ลบรอบไม่สำเร็จ', error);
      tell('😿 ลบไม่สำเร็จ ลองอีกครั้งนะ');
    }
  }

  if (!screen || !(fontsLoaded || fontError))
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.fur }}>
        <Loading label="รถด่วนกำลังวิ่งมา" />
      </View>
    );

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {screen.name === 'home' && (
        <HomeScreen
          runs={runs}
          onStart={() => setScreen({ name: 'run', draft: null })}
          onOpen={(run) => setScreen({ name: 'card', run })}
          onDelete={remove}
        />
      )}
      {screen.name === 'journey' && <JourneyScreen runs={runs} unlocks={UNLOCKS} />}
      {screen.name === 'feedback' && <FeedbackScreen text={feedback} onText={setFeedback} />}
      {(screen.name === 'home' || screen.name === 'journey' || screen.name === 'feedback') && (
        <TabBar tab={screen.name} onChange={(name) => setScreen({ name })} />
      )}
      {screen.name === 'run' && (
        <RunScreen draft={screen.draft} onFinish={finish} onExit={exitRun} />
      )}
      {screen.name === 'card' && (
        <CardScreen run={screen.run} runs={runs} onBack={() => setScreen({ name: 'home' })} />
      )}
    </SafeAreaProvider>
  );
}
