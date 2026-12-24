import { useKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { memo, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { log } from './log';
import { Patch } from './Patches';
import { saveDraft, type Draft } from './store';
import { color, font } from './theme';
import {
  addFix,
  formatKm,
  formatPace,
  formatTime,
  LOST_AFTER_MS,
  pace,
  pauseTrack,
  recentPace,
  resumeTrack,
  startTrack,
  type Fix,
  type Run,
} from './track';

// resumedAt เป็น null ตอนพัก
type Session = Draft & { resumedAt: number | null };

const elapsed = (s: Session, now: number) =>
  s.activeMs + (s.resumedAt === null ? 0 : Math.max(0, now - s.resumedAt));

function keepDraft(s: Session) {
  // เก็บร่างไม่ได้ก็ยังวิ่งต่อได้ รอบถัดไปลองใหม่เอง และตอนจบยังบันทึกจากในหน้านี้
  saveDraft({ startedAt: s.startedAt, activeMs: elapsed(s, Date.now()), track: s.track }).catch(() => {});
}

export function RunScreen({
  draft,
  onFinish,
  onExit,
}: {
  draft: Draft | null;
  onFinish(run: Run): void;
  onExit(): void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [permission, askPermission] = Location.useForegroundPermissions({ request: true });
  // เพิ่มค่านี้เพื่อเปิด GPS และขอไม่ให้จอดับใหม่ทั้งคู่
  const [watchRound, setWatchRound] = useState(0);
  // Safari เลิกล็อกจอทุกครั้งที่สลับแอป และไม่ขอคืนให้ จึงเปลี่ยน tag เพื่อขอใหม่
  // การปลดล็อกจะ error ถ้าเบราว์เซอร์ไม่เคยยอม
  useKeepAwake(`run${watchRound}`, { suppressDeactivateWarnings: true });
  // Safari จำการปฏิเสธไว้จนกว่าจะโหลดหน้าใหม่ ทั้งที่ permission อาจบอกว่าอนุญาตแล้ว
  const [blocked, setBlocked] = useState(false);
  const [gps, setGps] = useState<{ accuracy: number | null; usable: boolean } | null>(null);
  const [session, setSession] = useState<Session | null>(draft && { ...draft, resumedAt: null });
  const [now, setNow] = useState(Date.now);
  const [notice, setNotice] = useState<'empty' | 'discard' | null>(null);

  const granted = permission?.status === Location.PermissionStatus.GRANTED;
  const denied = blocked || permission?.status === Location.PermissionStatus.DENIED;
  const running = session !== null && session.resumedAt !== null;

  useEffect(() => {
    if (denied) log('ไม่ได้รับอนุญาตตำแหน่ง');
  }, [denied]);

  // null คือไม่ได้กำลังวิ่ง จดเฉพาะตอนสถานะเปลี่ยน
  const silent = session && running ? now - session.track.seenAt > LOST_AFTER_MS : null;
  const wasSilent = useRef(false);
  useEffect(() => {
    if (silent === true && !wasSilent.current) log('สัญญาณ GPS หาย');
    if (silent === false && wasSilent.current) log('สัญญาณ GPS กลับมา');
    wasSilent.current = silent === true;
  }, [silent]);

  useEffect(() => {
    // ผู้ใช้อาจเพิ่งกลับมาจากการเปิดสิทธิ์ในการตั้งค่า
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      askPermission();
      setWatchRound((n) => n + 1);
    });
    return () => sub.remove();
  }, [askPermission]);

  useEffect(() => {
    if (!granted) return;
    let closed = false;
    let watch: Location.LocationSubscription | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    // iOS เลิกส่งตำแหน่งถาวรหลังแจ้ง error ถ้าไม่เปิดใหม่ ระยะจะหยุดนิ่งทั้งที่ยังวิ่งอยู่
    const reopen = () => {
      if (!closed) retry = setTimeout(() => setWatchRound((n) => n + 1), 3000);
    };
    const receive = ({ coords, timestamp }: Location.LocationObject | GeolocationPosition) => {
      const fix: Fix = {
        lat: coords.latitude,
        lng: coords.longitude,
        t: timestamp,
        accuracy: coords.accuracy,
        speed: coords.speed,
      };
      // ถาม addFix เอง คำว่าพร้อมจะได้ตรงกับเกณฑ์นับระยะจริง และตัดตำแหน่งเก่าเกิน 10 วินาทีทิ้ง
      const usable = addFix(startTrack(Date.now() - 10_000), fix).points.length > 0;
      setGps({ accuracy: fix.accuracy, usable });
      setSession((s) => (s && s.resumedAt !== null ? { ...s, track: addFix(s.track, fix) } : s));
    };
    if (Platform.OS === 'web') {
      // expo-location บนเว็บไม่ส่ง enableHighAccuracy ให้ Safari จึงได้แค่ตำแหน่งคร่าว ๆ
      const id = navigator.geolocation.watchPosition(
        receive,
        (error) => (error.code === error.PERMISSION_DENIED ? setBlocked(true) : reopen()),
        { enableHighAccuracy: true, maximumAge: 0 },
      );
      return () => {
        closed = true;
        clearTimeout(retry);
        navigator.geolocation.clearWatch(id);
      };
    }
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000 },
      receive,
      reopen,
    ).then((w) => {
      if (closed) w.remove();
      else watch = w;
    }, reopen);
    return () => {
      closed = true;
      clearTimeout(retry);
      watch?.remove();
    };
  }, [granted, watchRound]);

  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  });

  useEffect(() => {
    const keep = () => {
      if (latest.current) keepDraft(latest.current);
    };
    keep(); // running เปลี่ยนตอนเริ่ม พัก และวิ่งต่อ
    if (!running) return;
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const saver = setInterval(keep, 15_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') keep();
    });
    return () => {
      clearInterval(clock);
      clearInterval(saver);
      sub.remove();
    };
  }, [running]);

  function go() {
    const t = Date.now();
    log(session ? 'วิ่งต่อ' : 'เริ่มวิ่ง');
    setNow(t);
    setNotice(null);
    // ถ้าพักนาน iOS อาจหยุดส่งตำแหน่งไปเอง จึงเปิดใหม่ทุกครั้งที่ออกวิ่ง
    setWatchRound((n) => n + 1);
    setSession((s) =>
      s
        ? { ...s, resumedAt: t, track: resumeTrack(s.track, t) }
        : { startedAt: t, activeMs: 0, resumedAt: t, track: startTrack(t) },
    );
  }

  function pause() {
    const t = Date.now();
    log('พัก');
    setSession((s) => s && { ...s, activeMs: elapsed(s, t), resumedAt: null, track: pauseTrack(s.track, t) });
  }

  function finish() {
    if (!session) return;
    const { startedAt, activeMs, track } = session;
    if (track.distance === 0) {
      setNotice('empty');
      return;
    }
    const { distance, lostMs, points } = track;
    onFinish({ id: String(startedAt), startedAt, distance, activeMs, lostMs, points });
  }

  function discard() {
    if (session) log('ทิ้งรอบ', `${Math.round(session.track.distance)} ม.`);
    onExit();
  }

  const distance = session?.track.distance ?? 0;
  const lostMs = session?.track.lostMs ?? 0;
  const activeMs = session ? elapsed(session, now) : 0;
  const km = Math.floor(distance / 1000);
  // วัดแล้ว 99.99 กว้าง 2.25 เท่าของขนาดตัวอักษร
  const heroSize = Math.min((width - 32) / 2.25, height * 0.26);

  let status = 'รถด่วนกำลังดมหาสัญญาณ GPS 🐽';
  if (denied && Platform.OS === 'web')
    status = '🙀 แอปยังดูตำแหน่งไม่ได้ เปิดที่ ตั้งค่า > ความเป็นส่วนตัวและความปลอดภัย > บริการหาตำแหน่งที่ตั้ง > เว็บไซต์ Safari แล้วกดโหลดใหม่';
  else if (denied) status = '🙀 แอปยังดูตำแหน่งไม่ได้ เลยวัดระยะให้ไม่ได้ ช่วยอนุญาตตำแหน่งให้แอปนี้ก่อนนะเมี้ยว';
  else if (notice === 'empty') status = 'ยังไม่ได้ออกก้าวเลย 😹 จะวิ่งต่อหรือทิ้งรอบนี้ก็ได้';
  else if (running) status = silent ? '🙀 สัญญาณ GPS หาย ตอนนี้ยังไม่นับระยะ' : '';
  // เว็บไม่บอกว่าปิดตำแหน่งแบบแม่นยำไว้ แต่ค่าที่ได้จะคลาดเป็นกิโล
  else if (permission?.ios?.accuracy === 'reduced' || (gps?.accuracy ?? 0) > 1000)
    status = 'แอปเห็นแค่ตำแหน่งคร่าว ๆ จะไม่นับระยะ ช่วยเปิดตำแหน่งที่ตั้งจริงในการตั้งค่านะเมี้ยว';
  else if (gps?.usable) status = `GPS พร้อมแล้ว ±${Math.round(gps.accuracy ?? 0)} เมตร ออกตัวได้เลยเมี้ยว 😺`;
  else if (gps?.accuracy && gps.accuracy > 0)
    status = `รถด่วนกำลังดมหาสัญญาณ GPS 🐽 ตอนนี้ ±${Math.round(gps.accuracy)} เมตร ออกไปที่โล่งจะเจอไวขึ้น`;
  const unfinished =
    draft && session?.track === draft.track
      ? `😴 รอบนี้ค้างไว้ตั้งแต่ ${new Date(draft.startedAt).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} หยุดนับอยู่`
      : '';
  const lost = `สัญญาณหายไปรวม ${formatTime(lostMs)} ระยะอาจน้อยกว่าจริง`;

  return (
    <View style={[styles.page, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <ScrollView contentContainerStyle={styles.numbers} alwaysBounceVertical={false}>
        <Text style={styles.keepOn}>👀 เปิดหน้าจอค้างไว้นะเมี้ยว ล็อกจอแล้วจะไม่นับระยะ</Text>
        <Smudges km={km} band={0} />
        <View accessible>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[styles.hero, { fontSize: heroSize, lineHeight: heroSize }]}
          >
            {formatKm(distance)}
          </Text>
          <Text style={styles.heroUnit}>กิโลเมตร</Text>
        </View>
        <View style={styles.stats}>
          <Stat value={formatTime(activeMs)} label="เวลา" />
          <Stat
            value={formatPace(running ? recentPace(session.track.points, now) : null)}
            label={'ตอนนี้\nนาที/กม.'}
          />
          <Stat value={formatPace(pace(distance, activeMs))} label={'เฉลี่ย\nนาที/กม.'} />
        </View>
        <Smudges km={km} band={1} />
      </ScrollView>

      <Text style={styles.status}>{[unfinished, status, lostMs > 0 && lost].filter(Boolean).join('\n')}</Text>
      {/* ปุ่มหลักอยู่ที่เดิมทุกจังหวะ แตะเบิ้ลตอนพักจึงไม่ไปโดนปุ่มจบหรือทิ้ง */}
      <View style={styles.side}>
        {!session && <Button label="กลับหน้าแรก" emoji="🏠" kind="soft" onPress={onExit} />}
        {session && !running && notice !== 'discard' && (
          <>
            <Button
              label="ทิ้งรอบนี้"
              emoji="🗑️"
              kind="soft"
              onPress={() => (distance > 0 ? setNotice('discard') : discard())}
            />
            <Button label="จบการวิ่ง" emoji="🏁" kind="dark" onPress={finish} />
          </>
        )}
        {notice === 'discard' && (
          <>
            <Text style={styles.question}>
              🙀 ทิ้ง {formatKm(distance)} กม. เลยไหม{'\n'}เอากลับไม่ได้นะเมี้ยว
            </Text>
            <Button label="ทิ้งเลย" emoji="🗑️" kind="dark" onPress={discard} />
          </>
        )}
      </View>
      <View style={styles.bottom}>
        {running ? (
          <Button label="พัก" emoji="😽" onPress={pause} />
        ) : notice === 'discard' ? (
          <Button label="เก็บไว้" emoji="😻" onPress={() => setNotice(null)} />
        ) : denied && Platform.OS === 'web' ? (
          <Button label="โหลดใหม่" emoji="🔄" onPress={() => window.location.reload()} />
        ) : denied ? (
          <Button label="เปิดการตั้งค่า" emoji="⚙️" onPress={() => Linking.openSettings()} />
        ) : (
          <Button label={session ? 'วิ่งต่อ' : 'เริ่มวิ่ง'} emoji="🐾" onPress={go} disabled={!granted} />
        )}
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View accessible style={styles.stat}>
      <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.statValue}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Button({
  label,
  emoji,
  onPress,
  kind = 'main',
  disabled = false,
}: {
  label: string;
  emoji: string;
  onPress(): void;
  kind?: 'main' | 'dark' | 'soft';
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, styles[kind], (pressed || disabled) && styles.dim]}
    >
      <Text style={[styles.buttonText, kind === 'main' && styles.mainText, kind === 'dark' && styles.darkText]}>
        {label} {emoji}
      </Text>
    </Pressable>
  );
}

/** แถบรอยเปรอะเหนือและใต้ตัวเลข ในแถบไม่มีตัวหนังสือ รอยจึงไม่มีทางไปอยู่หลังข้อความ */
const Smudges = memo(function Smudges({ km, band }: { km: number; band: 0 | 1 }) {
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const big = Math.min(height, 170);
  const small = big * 0.55;
  const marks = Array.from({ length: km }, (_, i) => i).filter((i) => Math.floor(i / 2) % 2 === band);
  return (
    <View style={styles.band} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 &&
        marks.map((index, n) => {
          // สองรอยแรกเกาะขอบจอคนละข้าง รอยต่อไปเล็กลงและกระจายทั่วแถบโดยไม่ซ้ำที่เดิม
          const edge = n < 2;
          const left = edge
            ? (n + band) % 2
              ? width - big * 0.75
              : -big * 0.25
            : ((n * 0.618) % 1) * (width - small);
          const top = edge ? (height - big) / 2 : ((n * 0.755) % 1) * (height - small);
          return (
            <View key={index} style={[styles.smudge, { left, top }]}>
              <Patch index={index} size={edge ? big : small} />
            </View>
          );
        })}
    </View>
  );
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.fur },
  numbers: { flexGrow: 1 },
  keepOn: {
    fontFamily: font.textMed,
    fontSize: 16,
    lineHeight: 26,
    color: color.soot,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  band: { flex: 1, minHeight: 32 },
  smudge: { position: 'absolute' },
  hero: {
    fontFamily: font.numItalic,
    fontVariant: ['tabular-nums'],
    color: color.soot,
    textAlign: 'center',
  },
  heroUnit: {
    fontFamily: font.textBold,
    fontSize: 22,
    lineHeight: 34,
    color: color.soot,
    textAlign: 'center',
  },
  stats: { flexDirection: 'row', paddingHorizontal: 16, marginTop: 16, gap: 8 },
  stat: { flexGrow: 1, flexShrink: 1, alignItems: 'center' },
  statValue: {
    fontFamily: font.num,
    fontVariant: ['tabular-nums'],
    fontSize: 44,
    lineHeight: 50,
    color: color.soot,
  },
  statLabel: {
    fontFamily: font.textMed,
    fontSize: 15,
    lineHeight: 23,
    color: color.soot,
    textAlign: 'center',
  },
  status: {
    minHeight: 52,
    fontFamily: font.textMed,
    fontSize: 16,
    lineHeight: 26,
    color: color.soot,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  side: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    marginTop: 8,
    paddingHorizontal: 20,
  },
  question: { flex: 1, fontFamily: font.textMed, fontSize: 16, lineHeight: 26, color: color.soot },
  bottom: { flexDirection: 'row', height: 76, marginTop: 12, paddingHorizontal: 20 },
  button: {
    flex: 1,
    minHeight: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: { backgroundColor: color.ginger },
  dark: { backgroundColor: color.soot },
  soft: { backgroundColor: color.padSoft },
  dim: { opacity: 0.5 },
  buttonText: { fontFamily: font.textBold, fontSize: 18, lineHeight: 28, color: color.soot },
  mainText: { fontSize: 28, lineHeight: 44 },
  darkText: { color: color.fur },
});
