import { Anuphan_400Regular } from '@expo-google-fonts/anuphan/400Regular';
import { Anuphan_500Medium } from '@expo-google-fonts/anuphan/500Medium';
import { Anuphan_700Bold } from '@expo-google-fonts/anuphan/700Bold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CardScreen } from './src/CardScreen';
import { HomeScreen } from './src/HomeScreen';
import { RunScreen } from './src/RunScreen';
import { clearDraft, deleteRun, loadDraft, loadRuns, saveRun, type Draft } from './src/store';
import type { Run } from './src/track';

type Screen =
  | { name: 'home' }
  | { name: 'run'; draft: Draft | null }
  | { name: 'card'; run: Run };

// Alert ของ react-native-web ไม่ทำอะไรเลย
const tell = (message: string) =>
  Platform.OS === 'web' ? window.alert(message) : Alert.alert(message);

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

  useEffect(() => {
    Promise.all([loadRuns(), loadDraft()]).then(
      ([saved, draft]) => {
        setRuns(saved);
        setScreen(draft ? { name: 'run', draft } : { name: 'home' });
      },
      () => {
        tell('เปิดรายการวิ่งเก่าไม่ได้ ลองปิดแอปแล้วเปิดใหม่อีกครั้งนะ');
        setScreen({ name: 'home' });
      },
    );
  }, []);

  async function finish(run: Run) {
    try {
      await saveRun(run);
    } catch {
      tell('บันทึกไม่สำเร็จ รอบนี้ยังไม่หายไปไหน ลองกดจบการวิ่งอีกครั้งนะ');
      return;
    }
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
    } catch {
      tell('ลบไม่สำเร็จ ลองอีกครั้งนะ');
    }
  }

  if (!screen || !(fontsLoaded || fontError)) return null;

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
      {screen.name === 'run' && (
        <RunScreen draft={screen.draft} onFinish={finish} onExit={exitRun} />
      )}
      {screen.name === 'card' && (
        <CardScreen run={screen.run} onBack={() => setScreen({ name: 'home' })} />
      )}
    </SafeAreaProvider>
  );
}
